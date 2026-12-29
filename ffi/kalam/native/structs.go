package main

import (
	"github.com/ganeshrvel/go-mtpfs/mtp"
	"github.com/ganeshrvel/go-mtpx"
	"kalam/internal/mtpcoord"
	"os"
)

type verifyMtpSessionMode struct {
	skipDeviceChangeCheck bool
}

type deviceContainer struct {
	dev        *mtp.Device
	deviceInfo *mtp.DeviceInfo
	operation  mtpcoord.Coordinator
	// the folders read so far, while this phone stays connected
	browser *phoneBrowser
}

type MakeDirectoryInput struct {
	StorageId uint32 `json:"storageId"`
	FullPath  string `json:"fullPath"`
}

type FileExistsInput struct {
	StorageId uint32   `json:"storageId"`
	Files     []string `json:"Files"`
}

type DeleteFileInput struct {
	StorageId uint32   `json:"storageId"`
	Files     []string `json:"Files"`
}

type RenameFileInput struct {
	StorageId   uint32 `json:"storageId"`
	FullPath    string `json:"fullPath"`
	NewFileName string `json:"newFileName"`
}

type WalkInput struct {
	StorageId           uint32 `json:"storageId"`
	FullPath            string `json:"fullPath"`
	Recursive           bool   `json:"recursive"`
	SkipDisallowedFiles bool   `json:"skipDisallowedFiles"`
	SkipHiddenFiles     bool   `json:"skipHiddenFiles"`
}

type ListFolderInput struct {
	StorageId       uint32 `json:"storageId"`
	FullPath        string `json:"fullPath"`
	SkipHiddenFiles bool   `json:"skipHiddenFiles"`
	// read again everything already known (the user asked to refresh)
	Verify bool `json:"verify"`
}

type UploadFilesInput struct {
	StorageId       uint32   `json:"storageId"`
	Sources         []string `json:"sources"`
	Destination     string   `json:"destination"`
	PreprocessFiles bool     `json:"preprocessFiles"`
	// a selected item copied under another name ("Keep both"): source -> name
	Renames map[string]string `json:"renames"`
}

type DownloadFilesInput struct {
	StorageId       uint32   `json:"storageId"`
	Sources         []string `json:"sources"`
	Destination     string   `json:"destination"`
	PreprocessFiles bool     `json:"preprocessFiles"`
	// a selected item copied under another name ("Keep both"): source -> name
	Renames map[string]string `json:"renames"`
}

type UploadPreprocessContainer struct {
	fi       *os.FileInfo
	fullPath string
}

type DownloadPreprocessContainer struct {
	fi *mtpx.FileInfo
}
