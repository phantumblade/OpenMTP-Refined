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
		parent, full := uploadDestination(c.local, c.source, c.destination)

		if parent != c.parent || full != c.full {
			t.Errorf("uploadDestination(%q, %q, %q) = %q, %q; want %q, %q",
				c.local, c.source, c.destination, parent, full, c.parent, c.full)
		}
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
