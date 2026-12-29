package main

import (
	"errors"
	"fmt"
	"testing"

	"github.com/ganeshrvel/go-mtpfs/mtp"
	"github.com/ganeshrvel/go-mtpx"

	"kalam/send_to_js"
)

// a phone with /DCIM/Camera/img0..imgN-1.jpg and /note.txt, that counts how
// many times it is asked something
func fakeNames(photos int) (*phoneNameIndex, *int) {
	const root, dcim, note, camera, first = uint32(mtpx.ParentObjectId), 1, 2, 3, 100
	children := map[uint32][]uint32{root: {note, dcim}, dcim: {camera}}
	names := map[uint32]string{dcim: "DCIM", note: "note.txt", camera: "Camera"}

	for i := 0; i < photos; i++ {
		id := uint32(first + i)
		children[camera] = append(children[camera], id)
		names[id] = fmt.Sprintf("IMG%d.jpg", i)
	}

	asked := 0
	x := newPhoneNameIndex(nil, 1)
	x.readHandles = func(id uint32) ([]uint32, error) { asked++; return children[id], nil }
	x.readName = func(id uint32) (string, error) { asked++; return names[id], nil }
	x.readEntry = func(id uint32) (string, bool, error) { asked++; return names[id], id == dcim || id == camera, nil }

	return x, &asked
}

func photoPaths(from, to int) (files []mtpx.FileProp) {
	for i := from; i < to; i++ {
		files = append(files, mtpx.FileProp{FullPath: fmt.Sprintf("/DCIM/Camera/img%d.jpg", i)})
	}

	return files
}

func TestExistingReadsEachFolderOnce(t *testing.T) {
	resetTransferCancel()
	x, asked := fakeNames(500)
	answers, err := x.existing(photoPaths(400, 600))
	if err != nil || len(answers) != 200 {
		t.Fatalf("answers=%d err=%v", len(answers), err)
	}
	for i, a := range answers {
		if a.Exists != (i < 100) {
			t.Fatalf("answer %d: %v", i, a.Exists)
		}
	}
	// 3 folder lists, 2 + 1 + 500 names, 2 folder checks
	if *asked != 508 {
		t.Fatalf("asked the phone %d times", *asked)
	}
}

func TestExistingPaths(t *testing.T) {
	resetTransferCancel()
	for p, want := range map[string]bool{
		"/": true, "/dcim": true, "/DCIM/Camera/": true, "/note.txt": true,
		"/nope": false, "/note.txt/a.jpg": false, "/nope/a.jpg": false, "/DCIM/img0.jpg": false,
	} {
		x, _ := fakeNames(1)
		if got, err := x.exists(p); err != nil || got != want {
			t.Errorf("%s: %v %v", p, got, err)
		}
	}
}

func TestExistingStopsOnCancel(t *testing.T) {
	resetTransferCancel()
	defer resetTransferCancel()
	x, asked := fakeNames(500)
	read := x.readName
	x.readName = func(id uint32) (string, error) {
		if id == 110 {
			requestTransferCancel()
		}

		return read(id)
	}
	_, err := x.existing(photoPaths(600, 800))
	var cancelled send_to_js.TransferCancelledError
	if !errors.As(err, &cancelled) || *asked > 20 {
		t.Fatalf("err=%v asked=%d", err, *asked)
	}
}

func TestExistingReadErrors(t *testing.T) {
	resetTransferCancel()
	fail := func(id uint32, failure error) *phoneNameIndex {
		x, _ := fakeNames(5)
		read := x.readName
		x.readName = func(object uint32) (string, error) {
			if object == id {
				return "", failure
			}

			return read(object)
		}

		return x
	}

	// deleted meanwhile: skipped, the rest is still found
	answers, err := fail(101, mtp.RCError(mtp.RC_InvalidObjectHandle)).existing(photoPaths(0, 3))
	if err != nil || !answers[0].Exists || answers[1].Exists || !answers[2].Exists {
		t.Fatalf("gone: %v %v", answers, err)
	}

	// anything else is reported, never taken for "not there"
	if _, err := fail(101, errors.New("LIBUSB_ERROR_NO_DEVICE")).existing(photoPaths(0, 3)); err == nil {
		t.Fatal("read error hidden")
	}
}
