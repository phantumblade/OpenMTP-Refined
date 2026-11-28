package main

import "testing"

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
