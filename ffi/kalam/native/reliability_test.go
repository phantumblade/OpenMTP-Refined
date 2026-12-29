package main

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/ganeshrvel/go-mtpfs/mtp"
	"github.com/ganeshrvel/go-mtpx"
)

func TestTransferReleaseDoesNotUnlockNextOperation(t *testing.T) {
	if err := lockMtp(); err != nil {
		t.Fatal(err)
	}
	release := transferRelease()
	release()
	if err := lockMtp(); err != nil {
		t.Fatal(err)
	}
	defer unlockMtp()
	release()
	if !container.operation.IsActive() {
		t.Fatal("released the next operation")
	}
}

func TestIncrementalPhoneIndex(t *testing.T) {
	cache := newPhoneFolderCache(nil, 1)
	folder := &phoneFolder{remaining: make([]uint32, 10000), byName: make(map[string]*mtpx.FileInfo)}
	for i := range folder.remaining {
		folder.remaining[i] = uint32(i + 1)
	}
	cache.folders[mtpx.ParentObjectId] = folder
	reads := 0
	cache.readInfo = func(_ *mtp.Device, id uint32, _ string) (*mtpx.FileInfo, error) {
		reads++
		return &mtpx.FileInfo{Name: fmt.Sprintf("IMG%d.jpg", id), ObjectId: id}, nil
	}
	for _, tc := range []struct{ id, want int }{{3, 3}, {1, 3}, {267, 267}, {3, 267}} {
		fi, err := cache.resolve(fmt.Sprintf("/img%d.jpg", tc.id))
		if err != nil || fi.ObjectId != uint32(tc.id) || reads != tc.want {
			t.Fatalf("id %d: %v, reads=%d err=%v", tc.id, fi, reads, err)
		}
	}
	requestTransferCancel()
	defer resetTransferCancel()
	if _, err := cache.scan(folder, "/", ""); err == nil || reads != 267 {
		t.Fatal("scan ignored cancel")
	}
	resetTransferCancel()
	visited := 0
	err := cache.walk(&mtpx.FileInfo{IsDir: true, ObjectId: mtpx.ParentObjectId, FullPath: "/"}, func(fi *mtpx.FileInfo) error {
		if !fi.IsDir {
			visited++
			if int(fi.ObjectId) != visited {
				t.Fatal("wrong order")
			}
		}
		return nil
	})
	if err != nil || visited != 10000 || reads != 10000 {
		t.Fatalf("walk: visited=%d, reads=%d, err=%v", visited, reads, err)
	}
}

func TestSaveDownload(t *testing.T) {
	for _, tc := range []struct {
		name, payload       string
		size                int64
		disconnect, success bool
	}{
		{"disconnect", "ab", 3, true, false},
		{"short", "ab", 3, false, false},
		{"extra", "abcd", 3, false, false},
		{"empty", "", 0, false, true},
		{"complete", "abc", 3, false, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			dir := t.TempDir()
			dest := filepath.Join(dir, "photo.dng")
			if err := os.WriteFile(dest, []byte("original"), 0600); err != nil {
				t.Fatal(err)
			}
			modified := time.Unix(1700000000, 0)
			unplug := errors.New("USB disconnected")
			err := saveDownload(dest, tc.size, modified, func(f *os.File) error {
				if _, err := f.WriteString(tc.payload); err != nil {
					return err
				}
				if tc.disconnect {
					return unplug
				}
				return nil
			})
			if (err == nil) != tc.success || (tc.disconnect && err != unplug) {
				t.Fatalf("save: %v", err)
			}
			want := "original"
			if tc.success {
				want = tc.payload
				info, err := os.Stat(dest)
				if err != nil || !info.ModTime().Equal(modified) {
					t.Fatalf("timestamp: %v %v", info, err)
				}
			}
			data, err := os.ReadFile(dest)
			if err != nil || string(data) != want {
				t.Fatalf("got %q, want %q (%v)", data, want, err)
			}
			entries, err := os.ReadDir(dir)
			if err != nil || len(entries) != 1 {
				t.Fatalf("temporary file left: %v %v", entries, err)
			}
		})
	}
}

func TestDownloadRenameFailure(t *testing.T) {
	dir := t.TempDir()
	dest := filepath.Join(dir, "existing-folder")
	if err := os.Mkdir(dest, 0700); err != nil {
		t.Fatal(err)
	}
	if err := saveDownload(dest, 0, time.Time{}, func(*os.File) error { return nil }); err == nil {
		t.Fatal("overwrote a directory")
	}
	entries, err := os.ReadDir(dir)
	if err != nil || len(entries) != 1 || !entries[0].IsDir() {
		t.Fatal("directory lost or partial file left")
	}
}

func TestProgressRelay(t *testing.T) {
	var final []*mtpx.ProgressInfo
	r := newProgressRelay(func(e interface{}) {
		if p, ok := e.(*mtpx.ProgressInfo); ok && p.Status == mtpx.Completed {
			final = append(final, p)
		}
	})
	defer r.stop()
	p := &mtpx.ProgressInfo{ActiveFileSize: &mtpx.TransferSizeInfo{}, BulkFileSize: &mtpx.TransferSizeInfo{}, Status: mtpx.InProgress}
	for i := int64(1); i <= 10000; i++ {
		p.ActiveFileSize.Sent = i
		p.BulkFileSize.Sent = i * 2
		if err := r.progress(p, nil); err != nil {
			t.Fatal(err)
		}
	}
	p.Status = mtpx.Completed
	if err := r.progress(p, nil); err != nil {
		t.Fatal(err)
	}
	p.ActiveFileSize.Sent = 0
	p.BulkFileSize.Sent = 0
	r.stop()
	if len(final) != 1 || final[0].ActiveFileSize.Sent != 10000 || final[0].BulkFileSize.Sent != 20000 {
		t.Fatalf("missing, duplicate or mutable final snapshot: %v", final)
	}
}

func TestRelayKeepsIndependentCounters(t *testing.T) {
	var r progressRelay
	p := &mtpx.ProgressInfo{ActiveFileSize: &mtpx.TransferSizeInfo{Sent: 9}, BulkFileSize: &mtpx.TransferSizeInfo{Sent: 17}}
	r.prepare("preparing")
	r.progress(p, nil)
	first := r.take().(*mtpx.ProgressInfo)
	p.ActiveFileSize.Sent = 19
	p.BulkFileSize.Sent = 27
	r.progress(p, nil)
	if first.ActiveFileSize.Sent != 9 || first.BulkFileSize.Sent != 17 || r.take().(*mtpx.ProgressInfo).ActiveFileSize.Sent != 19 || r.take() != nil {
		t.Fatal("stale or shared event")
	}
}

func TestUploadResponseCodes(t *testing.T) {
	for _, code := range []mtp.RCError{mtp.RC_InvalidObjectHandle, mtp.RC_StoreFull} {
		if sendObjectError(code) != code {
			t.Fatalf("lost response %v", code)
		}
	}
}

func BenchmarkProgressUpdate(b *testing.B) {
	var r progressRelay
	p := &mtpx.ProgressInfo{ActiveFileSize: &mtpx.TransferSizeInfo{}, BulkFileSize: &mtpx.TransferSizeInfo{}}
	b.ReportAllocs()
	for i := 0; i < b.N; i++ {
		p.ActiveFileSize.Sent = int64(i)
		r.progress(p, nil)
	}
}

// Cancel right after a file: the count of the files copied still goes out
func TestRelaySendsLastCountWhenStopped(t *testing.T) {
	var sent []int64
	r := newProgressRelay(func(e interface{}) { sent = append(sent, e.(*mtpx.ProgressInfo).FilesSent) })
	p := &mtpx.ProgressInfo{ActiveFileSize: &mtpx.TransferSizeInfo{}, BulkFileSize: &mtpx.TransferSizeInfo{}, Status: mtpx.InProgress}
	for i := int64(1); i <= 10; i++ {
		p.FilesSent = i
		r.progress(p, nil)
	}
	r.stop()
	if len(sent) != 1 || sent[0] != 10 {
		t.Fatalf("counts sent: %v", sent)
	}
}
