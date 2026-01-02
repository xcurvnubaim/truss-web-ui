package file

type (
	UploadFileRequestDTO struct {
		FileName    string `json:"file_name" binding:"required"`
		FileSize    int64  `json:"file_size" binding:"required"`
		FileType    string `json:"file_type" binding:"required"`
		Description string `json:"description"`
	}

	UploadFileResponseDTO struct {
		FileName string `json:"file_name"`
		FileURL  string `json:"file_url"`
		FileSize int64  `json:"file_size"`
		FileType string `json:"file_type"`
	}

	GetPresignedDownloadURLRequestDTO struct {
		FileName string `json:"file_name" binding:"required"`
	}

	GetFileResponseDTO struct {
		FileName    string  `json:"file_name"`
		FileURL     string  `json:"file_url"`
		FileSize    int64   `json:"file_size,omitempty"`
		FileType    string  `json:"file_type,omitempty"`
		Description string  `json:"description,omitempty"`
		CreatedAt   *string `json:"created_at,omitempty"`
		IsFolder    bool    `json:"is_folder"`
	}

	GetAllFilesResponseDTO struct {
		Files     []GetFileResponseDTO `json:"files"`
		NextToken *string              `json:"next_token"`
	}
)
