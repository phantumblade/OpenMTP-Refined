package main

import (
	"sync"
	"time"

	"github.com/ganeshrvel/go-mtpx"
)

// Completion can immediately start a directory refresh or the next backup.
// The deferred cleanup must not release that next operation's lock.
func transferRelease() func() {
	var once sync.Once
	return func() { once.Do(unlockMtp) }
}

// Keep only the newest event. Never hand the callback the mutable counters
// used by the USB loop, or allocate a snapshot on every 16 KiB upload chunk.
type progressRelay struct {
	mu            sync.Mutex
	preparing     interface{}
	pending       bool
	info          mtpx.ProgressInfo
	active, bulk  mtpx.TransferSizeInfo
	done, stopped chan struct{}
	once          sync.Once
}

func newProgressRelay(send func(interface{})) *progressRelay {
	r := &progressRelay{done: make(chan struct{}), stopped: make(chan struct{})}
	go func() {
		defer close(r.stopped)
		ticker := time.NewTicker(250 * time.Millisecond)
		defer ticker.Stop()
		for {
			select {
			case <-r.done:
				// The final counters go out before onDone or onError: a short
				// transfer has no others, and a cancelled one would report
				// fewer files than it copied.
				if p, ok := r.take().(*mtpx.ProgressInfo); ok {
					send(p)
				}
				return
			case <-ticker.C:
				if event := r.take(); event != nil {
					send(event)
				}
			}
		}
	}()
	return r
}

func (r *progressRelay) prepare(event interface{}) {
	r.mu.Lock()
	r.preparing = event
	r.mu.Unlock()
}

func (r *progressRelay) progress(p *mtpx.ProgressInfo, err error) error {
	if err != nil {
		return err
	}
	r.mu.Lock()
	r.preparing = nil
	// FileInfo is replaced, never mutated, after each file begins sending.
	r.info, r.active, r.bulk = *p, *p.ActiveFileSize, *p.BulkFileSize
	r.pending = true
	r.mu.Unlock()
	return nil
}

func (r *progressRelay) take() interface{} {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.pending {
		r.pending = false
		p, active, bulk := r.info, r.active, r.bulk
		p.ActiveFileSize, p.BulkFileSize = &active, &bulk
		return &p
	}
	event := r.preparing
	r.preparing = nil
	return event
}

func (r *progressRelay) stop() {
	r.once.Do(func() {
		close(r.done)
		<-r.stopped
	})
}
