package mtpcoord

import "sync/atomic"

// Coordinator guarantees that only one operation can use the shared MTP
// device handle at a time. MTP/libusb device handles are not concurrency-safe.
type Coordinator struct {
	active uint32
	yield  uint32
}

const (
	idle uint32 = iota
	exclusive
	// a folder being listed: it steps aside when something else needs the
	// device (see RequestYield)
	yielding
)

// TryAcquire reserves the device handle for one operation without blocking a
// native callback thread. The caller must call Release after a successful
// acquisition.
func (c *Coordinator) TryAcquire() bool {
	return atomic.CompareAndSwapUint32(&c.active, idle, exclusive)
}

// Release makes the device handle available to the next operation.
func (c *Coordinator) Release() {
	atomic.StoreUint32(&c.active, idle)
}

// IsActive reports whether an operation currently owns the device handle.
func (c *Coordinator) IsActive() bool {
	return atomic.LoadUint32(&c.active) != idle
}

// TryAcquireYielding is TryAcquire for an operation that checks MustYield
// between two requests and gives the device up when it is true.
func (c *Coordinator) TryAcquireYielding() bool {
	if !atomic.CompareAndSwapUint32(&c.active, idle, yielding) {
		return false
	}

	// A request made just before this line is lost: whoever waits for the
	// device repeats it until the device is free.
	atomic.StoreUint32(&c.yield, 0)

	return true
}

// RequestYield asks the current owner to give the device up. It returns
// false when the owner is not one that does.
func (c *Coordinator) RequestYield() bool {
	if atomic.LoadUint32(&c.active) != yielding {
		return false
	}

	atomic.StoreUint32(&c.yield, 1)

	return true
}

// MustYield is for the operation that acquired with TryAcquireYielding.
func (c *Coordinator) MustYield() bool {
	return atomic.LoadUint32(&c.yield) == 1
}
