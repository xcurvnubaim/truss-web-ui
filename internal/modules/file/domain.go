package file

import (
	"github.com/xcurvnubaim/njajal-gin-golang/internal/modules/common"
)

type FileModel struct {
	common.BaseModels
	FileName    string `gorm:"column:file_name;not null"`
	FileURL     string `gorm:"column:file_url;not null"`
	FileSize    int64  `gorm:"column:file_size;not null"`
	FileType    string `gorm:"column:file_type;not null"`
	Description string `gorm:"column:description"`
}

func (FileModel) TableName() string {
	return "files"
}

func NewFile(fileName, fileURL, fileType string, fileSize int64, description string) *FileModel {
	return &FileModel{
		BaseModels:  common.NewBaseModels(),
		FileName:    fileName,
		FileURL:     fileURL,
		FileSize:    fileSize,
		FileType:    fileType,
		Description: description,
	}
}
