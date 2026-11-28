package main

import "sync/atomic"

// "Cancel" on a running copy (see CancelTransfer): the copy checks this
// before each file and stops there, so no file is left half sent.

var transferCancelRequested int32

func requestTransferCancel() {
	atomic.StoreInt32(&transferCancelRequested, 1)
}

func resetTransferCancel() {
	atomic.StoreInt32(&transferCancelRequested, 0)
}

func transferCancelled() bool {
	return atomic.LoadInt32(&transferCancelRequested) == 1
}
