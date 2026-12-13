package send_to_js

import (
	"github.com/ganeshrvel/go-mtpfs/mtp"
	"testing"
)

func TestPhoneErrorCodes(t *testing.T) {
	for code, want := range map[mtp.RCError]ErrorType{
		mtp.RC_InvalidObjectHandle: ErrorFileNotFound,
		mtp.RC_StoreFull:           ErrorStorageFull,
		mtp.RC_StoreNotAvailable:   ErrorNoStorage,
		mtp.RC_GeneralError:        ErrorGeneral,
	} {
		got, msg := processError(code)
		if got != want || msg != code.Error() {
			t.Errorf("%v: got %q %q, want %q", code, got, msg, want)
		}
	}
}
