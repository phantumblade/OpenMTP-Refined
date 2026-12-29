package main

import (
	"errors"
	"path"
	"strings"
	"sync/atomic"
	"time"

	"github.com/ganeshrvel/go-mtpfs/mtp"
	"github.com/ganeshrvel/go-mtpx"

	"kalam/send_to_js"
)

// Listing the folders of the phone, for browsing.
//
// MTP describes one object per request, so a camera folder with thousands of
// photos takes many seconds, and go-mtpx's Walk answers only at the end.
// Here the files go to the app in groups while they are read. What was read
// is kept while the phone stays connected: a folder opened again shows at
// once, then is compared with the phone, and only new objects are read.
//
// A listing gives the phone up between two requests as soon as anything else
// needs it (see acquireMtp). What it read so far is kept, so it goes on from
// there when the app asks again.

const (
	// a folder checked this recently isn't read again just to look for files
	// that changed in place (new and removed ones are always noticed)
	recheckAfter = time.Minute
	// objects kept, over all folders
	maxKeptObjects = 200000
)

var latestListing uint64

// the returned function tells whether a newer listing was asked meanwhile
func newListing() func() bool {
	ticket := atomic.AddUint64(&latestListing, 1)

	return func() bool { return atomic.LoadUint64(&latestListing) != ticket }
}

type folderUpdate struct {
	files       []*mtpx.FileInfo
	reset       bool
	read, total int
}

// a folder as last read: its objects, in the phone's order
type listedFolder struct {
	ids       []uint32
	objects   map[uint32]*mtpx.FileInfo
	complete  bool
	checkedAt time.Time
	// lower-case name -> first object with it; nil until the next search
	byName map[string]uint32
}

func (f *listedFolder) find(name string) *mtpx.FileInfo {
	if f.byName == nil {
		f.byName = make(map[string]uint32, len(f.ids))
		for _, id := range f.ids {
			key := strings.ToLower(f.objects[id].Name)
			if _, ok := f.byName[key]; !ok {
				f.byName[key] = id
			}
		}
	}

	if id, ok := f.byName[strings.ToLower(name)]; ok {
		return f.objects[id]
	}

	return nil
}

func (f *listedFolder) add(fi *mtpx.FileInfo) {
	kept, ok := f.objects[fi.ObjectId]
	if !ok {
		f.ids = append(f.ids, fi.ObjectId)
	}
	if !ok || kept.Name != fi.Name {
		f.byName = nil
	}
	f.objects[fi.ObjectId] = fi
}

func (f *listedFolder) remove(objectId uint32) {
	if _, ok := f.objects[objectId]; !ok {
		return
	}

	delete(f.objects, objectId)
	f.byName = nil
	kept := make([]uint32, 0, len(f.ids))
	for _, id := range f.ids {
		if id != objectId {
			kept = append(kept, id)
		}
	}
	f.ids = kept
}

// Keeps what is still in [handles]; returns the objects to read, and whether
// some of the known ones are gone.
func (f *listedFolder) update(handles []uint32) (missing []uint32, removed bool) {
	present := make(map[uint32]bool, len(handles))
	for _, id := range handles {
		present[id] = true
		if _, ok := f.objects[id]; !ok {
			missing = append(missing, id)
		}
	}

	kept := make([]uint32, 0, len(handles))
	for _, id := range f.ids {
		if present[id] {
			kept = append(kept, id)
		} else {
			delete(f.objects, id)
			removed = true
		}
	}
	f.ids = kept
	if removed {
		f.byName = nil
	}

	return missing, removed
}

type phoneBrowser struct {
	dev       *mtp.Device
	storageId uint32
	folders   map[uint32]*listedFolder

	readHandles func(parentId uint32) ([]uint32, error)
	readObject  func(objectId uint32, parentPath string) (*mtpx.FileInfo, error)
	now         func() time.Time
}

func newPhoneBrowser(dev *mtp.Device, storageId uint32) *phoneBrowser {
	return &phoneBrowser{
		dev:       dev,
		storageId: storageId,
		folders:   map[uint32]*listedFolder{},
		now:       time.Now,
		readHandles: func(parentId uint32) ([]uint32, error) {
			handles := mtp.Uint32Array{}
			err := dev.GetObjectHandles(storageId, mtp.GOH_ALL_ASSOCS, parentId, &handles)

			return handles.Values, err
		},
		readObject: func(objectId uint32, parentPath string) (*mtpx.FileInfo, error) {
			fi, err := mtpx.GetObjectFromObjectId(dev, objectId, parentPath)
			if err == nil {
				return fi, nil
			}

			// go-mtpx hides the phone's answer: ask again to know whether it
			// refused this object only, or doesn't answer any more
			if err := dev.GetObjectInfo(objectId, &mtp.ObjectInfo{}); err != nil {
				return nil, err
			}

			return nil, mtp.RCError(mtp.RC_GeneralError)
		},
	}
}

// The folders kept for the connected phone. Only used while holding the MTP
// lock; dropped with the session (see invalidateMtpSession and _dispose).
func phoneBrowserFor(dev *mtp.Device, storageId uint32) *phoneBrowser {
	b := container.browser
	if b == nil || b.dev != dev || b.storageId != storageId {
		b = newPhoneBrowser(dev, storageId)
		container.browser = b
	}

	return b
}

// the phone answered, and refused: only this object can't be read
func isRefused(err error) bool {
	var rc mtp.RCError

	return errors.As(err, &rc)
}

func pathParts(fullPath string) []string {
	cleanPath := path.Clean("/" + fullPath)
	if cleanPath == "/" {
		return nil
	}

	return strings.Split(strings.TrimPrefix(cleanPath, "/"), "/")
}

// The object of [parentId] called [name] if its folder was listed, read
// again from the phone so it is known to be still that one.
func (b *phoneBrowser) knownChild(parentId uint32, parentPath, name string) (*mtpx.FileInfo, error) {
	f, ok := b.folders[parentId]
	if !ok {
		return nil, nil
	}

	kept := f.find(name)
	if kept == nil {
		return nil, nil
	}

	fi, err := b.readObject(kept.ObjectId, parentPath)
	if err != nil && !isRefused(err) {
		return nil, err
	}
	if err != nil || !strings.EqualFold(fi.Name, name) {
		f.remove(kept.ObjectId)

		return nil, nil
	}
	f.add(fi)

	return fi, nil
}

// The object at [fullPath], if every folder on the way was listed: nil
// otherwise, and the caller looks for it on the phone. [checked] holds the
// folders already verified in this copy.
func (b *phoneBrowser) known(fullPath string, checked map[uint32]bool) *mtpx.FileInfo {
	parts := pathParts(fullPath)
	parentId := uint32(mtpx.ParentObjectId)
	parentPath := "/"

	var fi *mtpx.FileInfo
	for i, name := range parts {
		isFolder := i < len(parts)-1

		fi = nil
		if f, ok := b.folders[parentId]; ok && isFolder {
			if kept := f.find(name); kept != nil && checked[kept.ObjectId] {
				fi = kept
			}
		}
		if fi == nil {
			var err error
			if fi, err = b.knownChild(parentId, parentPath, name); err != nil || fi == nil {
				return nil
			}
		}
		if isFolder {
			if !fi.IsDir {
				return nil
			}
			checked[fi.ObjectId] = true
		}

		parentId = fi.ObjectId
		parentPath = path.Join(parentPath, fi.Name)
	}
	if fi == nil {
		return nil
	}

	found := *fi
	found.FullPath = path.Clean("/" + fullPath)

	return &found
}

// what is kept for [fullPath] is no longer right
func (b *phoneBrowser) forget(fullPath string) {
	parentId := uint32(mtpx.ParentObjectId)
	parts := pathParts(fullPath)

	for i, name := range parts {
		f, ok := b.folders[parentId]
		if !ok {
			return
		}
		fi := f.find(name)
		if fi == nil {
			return
		}
		if i == len(parts)-1 {
			f.remove(fi.ObjectId)
			f.complete = false
		}
		parentId = fi.ObjectId
	}
}

func (b *phoneBrowser) folder(objectId uint32) *listedFolder {
	f, ok := b.folders[objectId]
	if !ok {
		f = &listedFolder{objects: map[uint32]*mtpx.FileInfo{}}
		b.folders[objectId] = f
	}

	return f
}

// The folder at [fullPath]. What isn't known yet is searched level by level,
// and what is read on the way is kept.
func (b *phoneBrowser) folderId(fullPath string, stopped func() bool) (uint32, error) {
	parentId := uint32(mtpx.ParentObjectId)
	parentPath := "/"
	notFound := send_to_js.LocalFileReadError{Err: errors.New("path not found: " + fullPath), NotFound: true}

	for _, name := range pathParts(fullPath) {
		if stopped() {
			return 0, send_to_js.ListingStoppedError{}
		}

		fi, err := b.knownChild(parentId, parentPath, name)
		if err != nil {
			return 0, err
		}

		if fi == nil {
			handles, err := b.readHandles(parentId)
			if err != nil {
				return 0, err
			}

			f := b.folder(parentId)
			missing, _ := f.update(handles)
			for _, id := range missing {
				if stopped() {
					return 0, send_to_js.ListingStoppedError{}
				}

				entry, err := b.readObject(id, parentPath)
				if err != nil {
					if isRefused(err) {
						continue
					}

					return 0, err
				}

				f.add(entry)
				if strings.EqualFold(entry.Name, name) {
					fi = entry

					break
				}
			}
		}

		if fi == nil || !fi.IsDir {
			return 0, notFound
		}

		parentId = fi.ObjectId
		parentPath = path.Join(parentPath, fi.Name)
	}

	return parentId, nil
}

func sameObject(a, b *mtpx.FileInfo) bool {
	return a.Name == b.Name && a.Size == b.Size && a.IsDir == b.IsDir && a.ModTime.Equal(b.ModTime)
}

// The first files show right away; then less and less often, as each update
// makes the app sort the whole folder again.
func updateInterval(sent int) time.Duration {
	interval := time.Duration(sent+1) * 150 * time.Millisecond
	if interval > 1500*time.Millisecond {
		return 1500 * time.Millisecond
	}

	return interval
}

func (b *phoneBrowser) list(fullPath string, skipHidden, verify bool, stopped func() bool, send func(folderUpdate)) error {
	folderId, err := b.folderId(fullPath, stopped)
	if err != nil {
		return err
	}

	b.makeRoom(folderId)
	f := b.folder(folderId)
	folderPath := path.Clean("/" + fullPath)

	output := func(ids []uint32) []*mtpx.FileInfo {
		files := make([]*mtpx.FileInfo, 0, len(ids))
		for _, id := range ids {
			kept, ok := f.objects[id]
			if !ok || (skipHidden && strings.HasPrefix(kept.Name, ".")) {
				continue
			}
			// a folder above it may have been renamed since it was read
			fi := *kept
			fi.ParentPath = folderPath
			fi.FullPath = path.Join(folderPath, fi.Name)
			files = append(files, &fi)
		}

		return files
	}

	shown := f.complete
	if shown {
		send(folderUpdate{files: output(f.ids), reset: true, read: len(f.ids), total: len(f.ids)})
	}

	handles, err := b.readHandles(folderId)
	if err != nil {
		if isRefused(err) {
			delete(b.folders, folderId)
		}

		return err
	}

	missing, removed := f.update(handles)
	known := append([]uint32(nil), f.ids...)
	total := len(handles)
	read := total - len(missing)
	f.complete = f.complete && len(missing) == 0
	if !shown || removed {
		send(folderUpdate{files: output(f.ids), reset: true, read: read, total: total})
	}

	if len(known) == 0 {
		// all of it is read from now on, even if in more than one go
		f.checkedAt = b.now()
	}

	sentObjects := len(f.ids)
	sentUpdates := 0
	lastUpdate := b.now()
	flush := func() {
		send(folderUpdate{files: output(f.ids[sentObjects:]), read: read, total: total})
		sentObjects = len(f.ids)
		sentUpdates++
		lastUpdate = b.now()
	}

	for _, id := range missing {
		if stopped() {
			return send_to_js.ListingStoppedError{}
		}

		fi, err := b.readObject(id, folderPath)
		if err != nil && !isRefused(err) {
			return err
		}
		if err == nil {
			f.add(fi)
		}
		read++

		if b.now().Sub(lastUpdate) >= updateInterval(sentUpdates) {
			flush()
		}
	}
	if len(missing) > 0 {
		flush()
	}
	f.complete = true

	if len(known) == 0 || (!verify && b.now().Sub(f.checkedAt) < recheckAfter) {
		return nil
	}

	// files that changed in place keep their id: look at the known ones again
	changed := false
	for _, id := range known {
		if stopped() {
			return send_to_js.ListingStoppedError{}
		}

		fi, err := b.readObject(id, folderPath)
		if err != nil {
			if !isRefused(err) {
				return err
			}
			f.remove(id)
			changed = true

			continue
		}
		if !sameObject(f.objects[id], fi) {
			changed = true
		}
		f.add(fi)
	}
	f.checkedAt = b.now()
	if changed {
		send(folderUpdate{files: output(f.ids), reset: true, read: total, total: total})
	}

	return nil
}

// forgets the other folders when there are too many objects
func (b *phoneBrowser) makeRoom(folderId uint32) {
	kept := 0
	for _, f := range b.folders {
		kept += len(f.ids)
	}
	if kept <= maxKeptObjects {
		return
	}

	current, ok := b.folders[folderId]
	b.folders = map[uint32]*listedFolder{}
	if ok {
		b.folders[folderId] = current
	}
}

func _listFolder(i ListFolderInput, stopped func() bool, send func(folderUpdate)) error {
	if err := verifyMtpSession(verifyMtpSessionMode{}); err != nil {
		return err
	}

	err := phoneBrowserFor(container.dev, i.StorageId).list(i.FullPath, i.SkipHiddenFiles, i.Verify, stopped, send)

	switch err.(type) {
	case nil:
		return nil
	case send_to_js.ListingStoppedError, send_to_js.LocalFileReadError:
		return err
	}

	invalidateMtpSessionOnFatalError(err)

	return send_to_js.FileObjectReadError{Err: err}
}
