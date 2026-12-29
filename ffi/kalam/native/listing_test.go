package main

import (
	"errors"
	"fmt"
	"path"
	"sync"
	"testing"
	"time"

	"github.com/ganeshrvel/go-mtpfs/mtp"
	"github.com/ganeshrvel/go-mtpx"

	"kalam/send_to_js"
)

const (
	testRoot   = uint32(mtpx.ParentObjectId)
	testDcim   = uint32(1)
	testCamera = uint32(2)
	testPhotos = uint32(1000)
)

// a phone with /DCIM/Camera/IMG_0.jpg.. and a clock that goes on 10 ms per
// request
type listedPhone struct {
	children map[uint32][]uint32
	names    map[uint32]string
	sizes    map[uint32]int64
	broken   map[uint32]error
	asked    int
	clock    time.Time
}

func newListedPhone(photos int) (*listedPhone, *phoneBrowser) {
	p := &listedPhone{
		children: map[uint32][]uint32{testRoot: {testDcim}, testDcim: {testCamera}},
		names:    map[uint32]string{testDcim: "DCIM", testCamera: "Camera"},
		sizes:    map[uint32]int64{},
		broken:   map[uint32]error{},
		clock:    time.Unix(1000, 0),
	}
	for i := 0; i < photos; i++ {
		p.put(testPhotos+uint32(i), fmt.Sprintf("IMG_%d.jpg", i))
	}

	b := newPhoneBrowser(nil, 1)
	b.now = func() time.Time { return p.clock }
	b.readHandles = func(id uint32) ([]uint32, error) {
		p.tick()

		return append([]uint32(nil), p.children[id]...), p.broken[id]
	}
	b.readObject = func(id uint32, parentPath string) (*mtpx.FileInfo, error) {
		p.tick()
		if err := p.broken[id]; err != nil {
			return nil, err
		}
		name, ok := p.names[id]
		if !ok {
			return nil, mtp.RCError(mtp.RC_InvalidObjectHandle)
		}

		return &mtpx.FileInfo{
			ObjectId: id, Name: name, Size: p.sizes[id], IsDir: id < testPhotos,
			FullPath: path.Join(parentPath, name), ParentPath: parentPath,
		}, nil
	}

	return p, b
}

func (p *listedPhone) tick() {
	p.asked++
	p.clock = p.clock.Add(10 * time.Millisecond)
}

func (p *listedPhone) put(id uint32, name string) {
	p.children[testCamera] = append(p.children[testCamera], id)
	p.names[id] = name
	p.sizes[id] = 1
}

func (p *listedPhone) drop(id uint32) {
	var kept []uint32
	for _, c := range p.children[testCamera] {
		if c != id {
			kept = append(kept, c)
		}
	}
	p.children[testCamera] = kept
	delete(p.names, id)
}

// what the app shows after the updates it gets
type shownFolder struct {
	files   map[string]*mtpx.FileInfo
	updates []folderUpdate
}

func (s *shownFolder) receive(u folderUpdate) {
	if u.reset {
		s.files = map[string]*mtpx.FileInfo{}
	}
	for _, fi := range u.files {
		if s.files[fi.FullPath] != nil {
			panic("sent twice: " + fi.FullPath)
		}
		s.files[fi.FullPath] = fi
	}
	s.updates = append(s.updates, u)
}

func never() bool { return false }

func open(t *testing.T, b *phoneBrowser, verify bool) *shownFolder {
	t.Helper()
	s := &shownFolder{}
	if err := b.list("/DCIM/Camera", true, verify, never, s.receive); err != nil {
		t.Fatal(err)
	}

	return s
}

func TestListingComesInGroups(t *testing.T) {
	p, b := newListedPhone(1000)
	p.put(5000, ".hidden")
	s := open(t, b, false)

	if len(s.files) != 1000 || s.files["/DCIM/Camera/IMG_999.jpg"] == nil {
		t.Fatalf("%d files", len(s.files))
	}
	first, second := s.updates[0], s.updates[1]
	if !first.reset || len(first.files) != 0 || first.total != 1001 {
		t.Fatalf("the folder and its size come first: %+v", first)
	}
	if second.reset || len(second.files) == 0 || len(second.files) > 30 {
		t.Fatalf("then a small first group: %d", len(second.files))
	}
	if n := len(s.updates); n < 5 || n > 20 {
		t.Fatalf("%d updates", n)
	}
	if last := s.updates[len(s.updates)-1]; last.read != 1001 || last.total != 1001 {
		t.Fatalf("last update: %d of %d", last.read, last.total)
	}
}

func TestListingAgainIsImmediate(t *testing.T) {
	p, b := newListedPhone(500)
	open(t, b, false)

	p.asked = 0
	s := open(t, b, false)
	if len(s.files) != 500 || !s.updates[0].reset || len(s.updates[0].files) != 500 {
		t.Fatalf("the kept files come first: %d updates", len(s.updates))
	}
	// the two folders on the way and the list of the objects
	if p.asked != 3 {
		t.Fatalf("asked the phone %d times", p.asked)
	}

	// one photo more, one less: only the new one is read
	p.put(7000, "NEW.jpg")
	p.drop(testPhotos)
	p.asked = 0
	s = open(t, b, false)
	if len(s.files) != 500 || s.files["/DCIM/Camera/NEW.jpg"] == nil || s.files["/DCIM/Camera/IMG_0.jpg"] != nil {
		t.Fatalf("%d files", len(s.files))
	}
	if p.asked != 4 {
		t.Fatalf("asked the phone %d times", p.asked)
	}
}

func TestListingNoticesChangesInPlace(t *testing.T) {
	p, b := newListedPhone(20)
	open(t, b, false)
	photo := "/DCIM/Camera/IMG_3.jpg"

	// a refresh sees them at once
	p.sizes[testPhotos+3] = 50
	if s := open(t, b, true); s.files[photo].Size != 50 {
		t.Fatal("refresh missed a new size")
	}

	// opening the folder again does after a while
	p.sizes[testPhotos+3] = 70
	if s := open(t, b, false); s.files[photo].Size != 50 {
		t.Fatal("checked again too soon")
	}
	p.clock = p.clock.Add(2 * time.Minute)
	if s := open(t, b, false); s.files[photo].Size != 70 || len(s.files) != 20 {
		t.Fatal("missed a new size")
	}

	// renamed by the app
	b.forget(photo)
	p.names[testPhotos+3] = "renamed.jpg"
	if s := open(t, b, false); s.files[photo] != nil || s.files["/DCIM/Camera/renamed.jpg"] == nil || len(s.files) != 20 {
		t.Fatal("missed a new name")
	}
}

func TestListingStopsAndGoesOn(t *testing.T) {
	p, b := newListedPhone(300)
	s := &shownFolder{}
	err := b.list("/DCIM/Camera", true, false, func() bool { return p.asked >= 200 }, s.receive)
	if _, ok := err.(send_to_js.ListingStoppedError); !ok || p.asked != 200 {
		t.Fatalf("asked=%d err=%v", p.asked, err)
	}

	read := len(b.folders[testCamera].ids)
	p.asked = 0
	s = open(t, b, false)
	if len(s.files) != 300 || len(s.updates[0].files) != read {
		t.Fatalf("%d files, first %d, read before %d", len(s.files), len(s.updates[0].files), read)
	}
	if p.asked != 3+300-read {
		t.Fatalf("asked the phone %d times", p.asked)
	}
}

func TestListingErrors(t *testing.T) {
	p, b := newListedPhone(5)
	// one object the phone refuses is left out, like before
	p.broken[testPhotos+1] = mtp.RCError(mtp.RC_AccessDenied)
	if s := open(t, b, false); len(s.files) != 4 {
		t.Fatalf("%d files", len(s.files))
	}

	if err := b.list("/DCIM/Nope", true, false, never, (&shownFolder{}).receive); err == nil {
		t.Fatal("a missing folder is an error")
	}

	// a phone that stops answering is never an empty or shorter folder
	p, b = newListedPhone(5)
	p.broken[testPhotos+1] = errors.New("LIBUSB_ERROR_IO")
	if err := b.list("/DCIM/Camera", true, false, never, (&shownFolder{}).receive); err == nil {
		t.Fatal("a broken connection is an error")
	}
	if b.folders[testCamera].complete {
		t.Fatal("kept as complete")
	}
}

func TestKnownFileForACopy(t *testing.T) {
	p, b := newListedPhone(500)
	photo := "/DCIM/Camera/IMG_400.jpg"
	if b.known(photo, map[uint32]bool{}) != nil {
		t.Fatal("not listed yet")
	}
	open(t, b, false)

	// always the size it has now
	p.sizes[testPhotos+400] = 99
	p.asked = 0
	checked := map[uint32]bool{}
	fi := b.known(photo, checked)
	if fi == nil || fi.Size != 99 || fi.FullPath != photo || p.asked != 3 {
		t.Fatalf("fi=%+v asked=%d", fi, p.asked)
	}
	if b.known("/DCIM/Camera/IMG_401.jpg", checked); p.asked != 4 {
		t.Fatalf("folders checked again: %d", p.asked)
	}

	// replaced by another file meanwhile: the copy looks for it again
	p.names[testPhotos+400] = "other.jpg"
	if b.known(photo, checked) != nil {
		t.Fatal("took another file")
	}
}

func TestListingGivesThePhoneUp(t *testing.T) {
	op := &container.operation
	if !op.TryAcquireYielding() {
		t.Fatal("busy")
	}

	var ended sync.WaitGroup
	ended.Add(1)
	go func() {
		defer ended.Done()
		for !op.MustYield() {
			time.Sleep(time.Millisecond)
		}
		op.Release()
	}()
	if err := lockMtp(); err != nil {
		t.Fatal(err)
	}
	ended.Wait()

	// a copy is never interrupted, and nobody waits for it
	start := time.Now()
	if err := acquireMtp(op.TryAcquireYielding, never); err == nil || time.Since(start) > time.Second {
		t.Fatalf("err=%v after %v", err, time.Since(start))
	}
	unlockMtp()

	// only the newest listing matters
	first := newListing()
	second := newListing()
	if !first() || second() {
		t.Fatal("the older listing is the outdated one")
	}
}
