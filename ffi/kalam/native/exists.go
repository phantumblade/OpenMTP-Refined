package main

import (
	"errors"
	"path"
	"strings"

	"github.com/ganeshrvel/go-mtpfs/mtp"
	"github.com/ganeshrvel/go-mtpx"

	"kalam/send_to_js"
)

// Which of these paths are already on the phone?
//
// go-mtpx's FileExists looks every path up from the root, asking the phone
// for the name of each entry on the way: 200 photos going into one folder
// read the same folders 200 times, and kept the phone busy for close to a
// minute even with an empty destination. Here each folder is read at most
// once, names only, and "Cancel" stops it between two requests, so the phone
// is free again right away.

// one folder of the phone: the names read so far
type phoneNames struct {
	remaining []uint32
	// lower-case name -> first object with it (like go-mtpx, names are
	// matched case-insensitively)
	byName map[string]uint32
}

type phoneNameIndex struct {
	folders map[uint32]*phoneNames
	dirs    map[uint32]bool

	readHandles func(parentId uint32) ([]uint32, error)
	readName    func(objectId uint32) (string, error)
	readEntry   func(objectId uint32) (name string, isDir bool, err error)
}

func newPhoneNameIndex(dev *mtp.Device, storageId uint32) *phoneNameIndex {
	return &phoneNameIndex{
		folders: map[uint32]*phoneNames{},
		dirs:    map[uint32]bool{},
		readHandles: func(parentId uint32) ([]uint32, error) {
			handles := mtp.Uint32Array{}
			err := dev.GetObjectHandles(storageId, mtp.GOH_ALL_ASSOCS, parentId, &handles)

			return handles.Values, err
		},
		readName: func(objectId uint32) (string, error) {
			var val mtp.StringValue
			err := dev.GetObjectPropValue(objectId, mtp.OPC_ObjectFileName, &val)

			return val.Value, err
		},
		readEntry: func(objectId uint32) (string, bool, error) {
			obj := mtp.ObjectInfo{}
			err := dev.GetObjectInfo(objectId, &obj)

			return obj.Filename, obj.ObjectFormat == mtp.OFC_Association, err
		},
	}
}

// the object went away meanwhile (deleted on the phone): it isn't there
func isGone(err error) bool {
	var rc mtp.RCError

	return errors.As(err, &rc) && rc == mtp.RC_InvalidObjectHandle
}

// the entry of [parentId] called [name]; it stops reading at the match and
// the next search goes on from there
func (x *phoneNameIndex) find(parentId uint32, name string) (objectId uint32, found bool, err error) {
	if transferCancelled() {
		return 0, false, send_to_js.TransferCancelledError{}
	}

	f, ok := x.folders[parentId]
	if !ok {
		handles, err := x.readHandles(parentId)
		if err != nil {
			if isGone(err) {
				return 0, false, nil
			}

			return 0, false, send_to_js.FileObjectReadError{Err: err}
		}

		f = &phoneNames{remaining: handles, byName: make(map[string]uint32, len(handles))}
		x.folders[parentId] = f
	}

	target := strings.ToLower(name)
	if id, ok := f.byName[target]; ok {
		return id, true, nil
	}

	for len(f.remaining) > 0 {
		if transferCancelled() {
			return 0, false, send_to_js.TransferCancelledError{}
		}

		id := f.remaining[0]
		entry, err := x.readName(id)
		if err != nil && !isGone(err) {
			return 0, false, send_to_js.FileObjectReadError{Err: err}
		}

		f.remaining = f.remaining[1:]
		if err != nil {
			continue
		}

		key := strings.ToLower(entry)
		if _, exists := f.byName[key]; !exists {
			f.byName[key] = id
		}
		if key == target {
			return f.byName[key], true, nil
		}
	}

	return 0, false, nil
}

// a file just sent to the phone: folders are not read again to know it
func (x *phoneNameIndex) add(parentId uint32, name string, objectId uint32) {
	if f, ok := x.folders[parentId]; ok {
		f.byName[strings.ToLower(name)] = objectId
	}
}

func (x *phoneNameIndex) forget(parentId uint32, name string) {
	if f, ok := x.folders[parentId]; ok {
		delete(f.byName, strings.ToLower(name))
	}
}

func (x *phoneNameIndex) isDir(objectId uint32) (bool, error) {
	if dir, ok := x.dirs[objectId]; ok {
		return dir, nil
	}

	_, dir, err := x.readEntry(objectId)
	if err != nil {
		if isGone(err) {
			return false, nil
		}

		return false, send_to_js.FileObjectReadError{Err: err}
	}

	x.dirs[objectId] = dir

	return dir, nil
}

func (x *phoneNameIndex) exists(fullPath string) (bool, error) {
	cleanPath := path.Clean("/" + fullPath)
	if cleanPath == "/" {
		return true, nil
	}

	parts := strings.Split(strings.TrimPrefix(cleanPath, "/"), "/")
	parentId := uint32(mtpx.ParentObjectId)

	for i, name := range parts {
		id, found, err := x.find(parentId, name)
		if err != nil || !found {
			return false, err
		}

		if i < len(parts)-1 {
			dir, err := x.isDir(id)
			if err != nil || !dir {
				return false, err
			}
		}

		parentId = id
	}

	return true, nil
}

// one answer per path, in the same order. A phone that can't be read is an
// error, never "not there": the copy would replace files without asking.
func (x *phoneNameIndex) existing(files []mtpx.FileProp) ([]mtpx.FileExistsContainer, error) {
	answers := make([]mtpx.FileExistsContainer, 0, len(files))

	for _, file := range files {
		exists, err := x.exists(file.FullPath)
		if err != nil {
			return nil, err
		}

		answers = append(answers, mtpx.FileExistsContainer{Exists: exists})
	}

	return answers, nil
}
