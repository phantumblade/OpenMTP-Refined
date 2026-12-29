package send_to_js

type MtpDetectFailedError struct {
	error
}

type MtpChangedError struct {
	error
}

// Errors of kalam's own phone -> Mac copy (download.go). go-mtpx's error
// types can't be built outside it, so these carry the same meaning and are
// reported to the app with the same error types.

// the phone couldn't list or read an object (like mtpx.FileObjectError)
type FileObjectReadError struct {
	Err error
}

func (e FileObjectReadError) Error() string { return e.Err.Error() }

// a file or folder couldn't be written on the Mac
type LocalFileWriteError struct {
	Err        error
	Permission bool
}

func (e LocalFileWriteError) Error() string { return e.Err.Error() }

// The user cancelled the copy. It stops between two files, never in the
// middle of one: an MTP transfer cut halfway leaves the USB session in a
// state the phone doesn't recover from.
type TransferCancelledError struct{}

func (TransferCancelledError) Error() string { return "transfer cancelled" }

// Errors of kalam's own Mac -> phone copy (upload.go), with the same meaning
// and error types as go-mtpx's.

// a file couldn't be created on the phone (like mtpx.SendObjectError)
type SendObjectFailedError struct {
	Err error
}

func (e SendObjectFailedError) Error() string { return e.Err.Error() }

// a file or folder of the Mac couldn't be read
type LocalFileReadError struct {
	Err        error
	Permission bool
	NotFound   bool
}

func (e LocalFileReadError) Error() string { return e.Err.Error() }

// Listing a folder stepped aside for another operation, or for a newer
// listing. The app asks again when the phone is free, if it still needs it.
type ListingStoppedError struct{}

func (ListingStoppedError) Error() string { return "listing stopped" }
