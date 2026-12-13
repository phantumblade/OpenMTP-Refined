package mtp

import (
	"io"
	"testing"
)

type partialWriter struct{ err error }

func (w partialWriter) Write(data []byte) (int, error) { return len(data) - 1, w.err }
func TestWritePayload(t *testing.T) {
	for _, err := range []error{nil, io.ErrClosedPipe} {
		want := err
		if want == nil {
			want = io.ErrShortWrite
		}
		if got := writePayload(partialWriter{err}, []byte("data")); got != want {
			t.Fatalf("got %v, want %v", got, want)
		}
	}
}
