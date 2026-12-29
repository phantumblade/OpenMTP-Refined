package main

import (
	"errors"
	"fmt"
	"os"
	"path"
	"path/filepath"
	"strings"
	"time"

	"github.com/ganeshrvel/go-mtpfs/mtp"
	"github.com/ganeshrvel/go-mtpx"

	"kalam/send_to_js"
)

// Mac -> phone copy.
//
// It does what go-mtpx's UploadFiles does (same folders, same names, an
// existing file is replaced, .DS_Store and links are skipped, the same
// progress), with one addition: before each file it checks whether the user
// cancelled the copy and stops there. go-mtpx can only be stopped from its
// progress callback, in the middle of a file's data, which leaves the USB
// session in a state the phone doesn't recover from.

var uploadSkippedNames = map[string]bool{
	".DS_Store":                        true,
	"[-----DS_Store.mtp.test----].txt": true,
}

func skipLocal(fi os.FileInfo) bool {
	return fi.Mode()&os.ModeSymlink != 0 || uploadSkippedNames[fi.Name()]
}

func localReadError(err error) error {
	return send_to_js.LocalFileReadError{
		Err:        err,
		Permission: errors.Is(err, os.ErrPermission),
		NotFound:   errors.Is(err, os.ErrNotExist),
	}
}

func phonePath(p string) string {
	return path.Clean("/" + filepath.ToSlash(p))
}

// Where a file of the Mac lands on the phone: the selected item
// [sourcePath] goes into [destination] (as [rename] when it is set: "Keep
// both"), and what's inside it keeps its place below.
func uploadDestination(localPath, sourcePath, destination, rename string) (parent, full string) {
	relative := strings.TrimPrefix(filepath.ToSlash(localPath), filepath.ToSlash(filepath.Dir(sourcePath)))
	full = phonePath(path.Join(destination, renameTop(relative, rename)))

	return path.Dir(full), full
}

func fileExtension(name string) string {
	return strings.TrimPrefix(strings.ToLower(filepath.Ext(name)), ".")
}

// A file of the phone with [name] in [parentId] is replaced. The names of a
// folder are read once for the whole copy: asking for all of them again
// before every file made the copy slower and slower as the folder filled up.
// What is about to be deleted is still checked on the phone first.
func removeExistingPhoneFile(names *phoneNameIndex, parentId uint32, name string, remove func(objectId uint32) error) error {
	objectId, found, err := names.find(parentId, name)
	if err != nil || !found {
		return err
	}

	current, isDir, err := names.readEntry(objectId)
	if err != nil && !isGone(err) {
		return send_to_js.FileObjectReadError{Err: err}
	}
	if err != nil || !strings.EqualFold(current, name) {
		// deleted or renamed on the phone meanwhile: nothing to replace
		names.forget(parentId, name)

		return nil
	}

	if isDir {
		return send_to_js.SendObjectFailedError{Err: fmt.Errorf("cannot replace a phone folder with a file")}
	}
	if transferCancelled() {
		return send_to_js.TransferCancelledError{}
	}
	if err := remove(objectId); err != nil && !isGone(err) {
		return err
	}
	names.forget(parentId, name)

	return nil
}

func sendObjectError(err error) error {
	// a full phone is reported as such (see send_to_js processError)
	var rc mtp.RCError
	if errors.As(err, &rc) && (rc == mtp.RC_StoreFull || rc == mtp.RC_InvalidObjectHandle) {
		return rc
	}

	return send_to_js.SendObjectFailedError{Err: err}
}

func uploadFilesCancellable(dev *mtp.Device, storageId uint32, sources []string, destination string,
	renames map[string]string, preprocessFiles bool, preprocessCb mtpx.LocalPreprocessCb, progressCb mtpx.ProgressCb) error {
	destinationRoot := phonePath(destination)

	now := time.Now()
	pInfo := mtpx.ProgressInfo{
		FileInfo:       &mtpx.FileInfo{},
		StartTime:      now,
		LatestSentTime: now,
		ActiveFileSize: &mtpx.TransferSizeInfo{},
		BulkFileSize:   &mtpx.TransferSizeInfo{},
		Status:         mtpx.InProgress,
	}

	if preprocessFiles {
		for _, source := range sources {
			err := filepath.Walk(source, func(fullPath string, fi os.FileInfo, err error) error {
				if err != nil {
					return localReadError(err)
				}

				if transferCancelled() {
					return send_to_js.TransferCancelledError{}
				}

				if skipLocal(fi) {
					if fi.IsDir() && fullPath != source {
						return filepath.SkipDir
					}

					return nil
				}

				if fi.IsDir() {
					pInfo.TotalDirectories += 1

					return nil
				}

				pInfo.TotalFiles += 1
				pInfo.BulkFileSize.Total += fi.Size()

				return preprocessCb(&fi, fullPath, nil)
			})
			if err != nil {
				return err
			}
		}
	}

	rootId, err := mtpx.MakeDirectory(dev, storageId, destinationRoot)
	if err != nil {
		return err
	}

	names := newPhoneNameIndex(dev, storageId)
	var filesSent, bytesSent int64

	for _, source := range sources {
		folders := map[string]uint32{destinationRoot: rootId}

		folderId := func(phoneFolder string) (uint32, error) {
			if id, ok := folders[phoneFolder]; ok {
				return id, nil
			}

			id, err := mtpx.MakeDirectory(dev, storageId, phoneFolder)
			if err != nil {
				return 0, err
			}

			folders[phoneFolder] = id

			return id, nil
		}

		err := filepath.Walk(source, func(localPath string, fi os.FileInfo, err error) error {
			if err != nil {
				return localReadError(err)
			}

			if skipLocal(fi) {
				if fi.IsDir() && localPath != source {
					return filepath.SkipDir
				}

				return nil
			}

			// between two files: the only safe place to stop
			if transferCancelled() {
				return send_to_js.TransferCancelledError{}
			}

			parentPath, fullPath := uploadDestination(localPath, source, destinationRoot, renames[source])
			name := path.Base(fullPath)

			if fi.IsDir() {
				_, err := folderId(fullPath)

				return err
			}

			parentId, err := folderId(parentPath)
			if err != nil {
				return err
			}

			// Don't remove a phone copy if its replacement cannot be opened.
			if !fi.Mode().IsRegular() {
				return localReadError(fmt.Errorf("not a regular file"))
			}
			f, err := os.Open(localPath)
			if err != nil {
				return localReadError(err)
			}
			defer f.Close()

			opened, err := f.Stat()
			if err != nil {
				return localReadError(err)
			}
			if !os.SameFile(fi, opened) || opened.Size() != fi.Size() {
				return localReadError(fmt.Errorf("source changed before upload"))
			}
			if err := removeExistingPhoneFile(names, parentId, name, dev.DeleteObject); err != nil {
				return err
			}

			size := fi.Size()
			compressedSize := uint32(0xFFFFFFFF)
			if size < 0xFFFFFFFF {
				compressedSize = uint32(size)
			}

			info := mtp.ObjectInfo{
				StorageID:        storageId,
				ObjectFormat:     mtp.OFC_Undefined,
				ParentObject:     parentId,
				Filename:         name,
				CompressedSize:   compressedSize,
				ModificationDate: fi.ModTime(),
			}

			filesSent += 1
			pInfo.FileInfo = &mtpx.FileInfo{
				Info:       &info,
				Size:       size,
				ModTime:    info.ModificationDate,
				Name:       info.Filename,
				FullPath:   fullPath,
				ParentPath: parentPath,
				Extension:  fileExtension(info.Filename),
				ParentId:   parentId,
			}
			pInfo.LatestSentTime = time.Now()

			_, _, objectId, err := dev.SendObjectInfo(storageId, parentId, &info)
			if err != nil {
				return sendObjectError(err)
			}

			pInfo.FileInfo.ObjectId = objectId
			names.add(parentId, name, objectId)

			var prevSent int64

			restoreTimeout := withDataTimeout(dev)
			err = dev.SendObject(f, size, func(sent int64) error {
				chunk := sent - prevSent
				prevSent = sent
				bytesSent += chunk

				pInfo.ActiveFileSize.Total = size
				pInfo.ActiveFileSize.Sent = sent
				pInfo.ActiveFileSize.Progress = mtpx.Percent(float32(sent), float32(size))
				pInfo.BulkFileSize.Sent = bytesSent
				pInfo.BulkFileSize.Progress = mtpx.Percent(float32(bytesSent), float32(pInfo.BulkFileSize.Total))
				pInfo.Speed = transferSpeed(chunk, pInfo.LatestSentTime)
				pInfo.LatestSentTime = time.Now()

				return progressCb(&pInfo, nil)
			})
			restoreTimeout()
			if err != nil {
				return sendObjectError(err)
			}

			pInfo.FilesSent = filesSent
			pInfo.FilesSentProgress = mtpx.Percent(float32(filesSent), float32(pInfo.TotalFiles))

			// this file counts too if the copy is cancelled right after it
			return progressCb(&pInfo, nil)
		})
		if err != nil {
			return err
		}
	}

	pInfo.Status = mtpx.Completed

	return progressCb(&pInfo, nil)
}
