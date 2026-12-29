package main

import (
	"errors"
	"fmt"
	"testing"

	"github.com/ganeshrvel/go-mtpfs/mtp"
)

func TestUploadDestination(t *testing.T) {
	cases := []struct {
		local, source, destination, parent, full string
	}{
		// a selected file goes straight into the destination
		{"/Users/a/Foto/IMG_1.jpg", "/Users/a/Foto/IMG_1.jpg", "/DCIM/Camera", "/DCIM/Camera", "/DCIM/Camera/IMG_1.jpg"},
		// a selected folder keeps its name and its inside
		{"/Users/a/Foto", "/Users/a/Foto", "/Download", "/Download", "/Download/Foto"},
		{"/Users/a/Foto/2026/IMG_2.jpg", "/Users/a/Foto", "/Download", "/Download/Foto/2026", "/Download/Foto/2026/IMG_2.jpg"},
		// the phone's root
		{"/Users/a/note.txt", "/Users/a/note.txt", "/", "/", "/note.txt"},
	}

	for _, c := range cases {
		parent, full := uploadDestination(c.local, c.source, c.destination, "")

		if parent != c.parent || full != c.full {
			t.Errorf("uploadDestination(%q, %q, %q) = %q, %q; want %q, %q",
				c.local, c.source, c.destination, parent, full, c.parent, c.full)
		}
	}
}

func TestRenamedDestinations(t *testing.T) {
	// "Keep both": the selected file or folder takes the new name
	if _, full := uploadDestination("/Users/a/IMG_1.jpg", "/Users/a/IMG_1.jpg", "/DCIM", "IMG_1 (1).jpg"); full != "/DCIM/IMG_1 (1).jpg" {
		t.Errorf("renamed file: %q", full)
	}

	if parent, full := uploadDestination("/Users/a/Foto/2026/x.jpg", "/Users/a/Foto", "/Download", "Foto (1)"); parent != "/Download/Foto (1)/2026" || full != "/Download/Foto (1)/2026/x.jpg" {
		t.Errorf("renamed folder: %q %q", parent, full)
	}

	if got := downloadDestination("/DCIM/Camera/VID_1.mp4", "/DCIM/Camera/VID_1.mp4", "/Users/a/Video", "VID_1 (1).mp4"); got != "/Users/a/Video/VID_1 (1).mp4" {
		t.Errorf("renamed download: %q", got)
	}

	if got := downloadDestination("/DCIM/Camera/a/b.jpg", "/DCIM/Camera", "/Users/a", "Camera (2)"); got != "/Users/a/Camera (2)/a/b.jpg" {
		t.Errorf("renamed folder download: %q", got)
	}

	if got := downloadDestination("/DCIM/Camera/a/b.jpg", "/DCIM/Camera", "/Users/a", ""); got != "/Users/a/Camera/a/b.jpg" {
		t.Errorf("plain download: %q", got)
	}
}

func TestTransferCancelFlag(t *testing.T) {
	resetTransferCancel()

	if transferCancelled() {
		t.Fatal("a new copy starts not cancelled")
	}

	requestTransferCancel()

	if !transferCancelled() {
		t.Fatal("cancel is seen by the copy")
	}

	resetTransferCancel()
}

func TestReplacingReadsTheFolderOnce(t *testing.T) {
	resetTransferCancel()
	x, asked := fakeNames(300)
	const camera = uint32(3)
	var removed []uint32
	remove := func(id uint32) error { removed = append(removed, id); return nil }

	// 200 new photos into a folder of 300: its names are read once
	for i := 0; i < 200; i++ {
		name := fmt.Sprintf("new%d.jpg", i)
		if err := removeExistingPhoneFile(x, camera, name, remove); err != nil {
			t.Fatal(err)
		}
		x.add(camera, name, uint32(9000+i))
	}
	if *asked != 301 || len(removed) != 0 {
		t.Fatalf("asked the phone %d times, removed %v", *asked, removed)
	}

	// one that is there is replaced, once, whatever the case of its name
	for i := 0; i < 2; i++ {
		if err := removeExistingPhoneFile(x, camera, "img7.JPG", remove); err != nil {
			t.Fatal(err)
		}
	}
	if len(removed) != 1 || removed[0] != 107 {
		t.Fatalf("removed %v", removed)
	}
}

func TestReplacingChecksBeforeDeleting(t *testing.T) {
	resetTransferCancel()
	const camera = uint32(3)
	entry := func(name string, dir bool, err error) func(uint32) (string, bool, error) {
		return func(uint32) (string, bool, error) { return name, dir, err }
	}
	cases := []struct {
		label string
		read  func(uint32) (string, bool, error)
		fails bool
	}{
		{"renamed meanwhile", entry("other.jpg", false, nil), false},
		{"deleted meanwhile", entry("", false, mtp.RCError(mtp.RC_InvalidObjectHandle)), false},
		{"a folder", entry("IMG1.jpg", true, nil), true},
		{"unreadable", entry("", false, errors.New("usb")), true},
	}
	for _, c := range cases {
		x, _ := fakeNames(3)
		x.readEntry = c.read
		err := removeExistingPhoneFile(x, camera, "IMG1.jpg", func(uint32) error {
			t.Errorf("%s: deleted", c.label)
			return nil
		})
		if (err != nil) != c.fails {
			t.Errorf("%s: err=%v", c.label, err)
		}
	}
}
