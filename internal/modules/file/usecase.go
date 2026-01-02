package file

import (
	"context"
	"log"
	"time"

	"github.com/xcurvnubaim/njajal-gin-golang/internal/modules/common"
	"github.com/xcurvnubaim/njajal-gin-golang/internal/pkg/e"
	"github.com/xcurvnubaim/njajal-gin-golang/internal/pkg/query"
	"github.com/xcurvnubaim/njajal-gin-golang/internal/pkg/s3Service"
)

type IUseCase interface {
	GetPresignedUploadURL(data *UploadFileRequestDTO) (*UploadFileResponseDTO, e.ApiError)
	GetPresignedDownloadURL(fileName string) (*GetFileResponseDTO, e.ApiError)
	GetAllFiles(prefix string, nextToken *string) (*common.PaginationResponseDTO[GetAllFilesResponseDTO], e.ApiError)
	DeleteFile(fileName string) e.ApiError
}

type useCase struct {
	s3Svc *s3Service.S3Service
}

func NewUseCase(s3Svc *s3Service.S3Service) *useCase {
	return &useCase{s3Svc: s3Svc}
}

func (uc *useCase) GetPresignedUploadURL(data *UploadFileRequestDTO) (*UploadFileResponseDTO, e.ApiError) {
	// Get presigned upload URL from S3
	presignedURL, err := uc.s3Svc.GetPresignedUploadURL(context.Background(), data.FileName, 15*time.Minute)
	if err != nil {
		log.Println(err)
		return nil, e.NewApiError(500, "Failed to generate presigned upload URL")
	}

	return &UploadFileResponseDTO{
		FileName: data.FileName,
		FileURL:  presignedURL,
		FileSize: data.FileSize,
		FileType: data.FileType,
	}, nil
}

func (uc *useCase) GetPresignedDownloadURL(fileName string) (*GetFileResponseDTO, e.ApiError) {
	// Check if file exists
	_, err := uc.s3Svc.HeadObject(context.Background(), fileName)
	if err != nil {
		log.Println(err)
		return nil, e.NewApiError(404, "File not found")
	}

	// Get presigned download URL
	presignedURL, err := uc.s3Svc.GetPresignedURL(context.Background(), fileName, 4*time.Hour)
	if err != nil {
		log.Println(err)
		return nil, e.NewApiError(500, "Failed to generate presigned download URL")
	}

	return &GetFileResponseDTO{
		FileName: fileName,
		FileURL:  presignedURL,
	}, nil
}

func (uc *useCase) GetAllFiles(prefix string, nextToken *string) (*common.PaginationResponseDTO[GetAllFilesResponseDTO], e.ApiError) {
	// List objects from S3
	s3data, err := uc.s3Svc.GetList(context.Background(), prefix, 100, nextToken)
	if err != nil {
		log.Println(err)
		return nil, e.NewApiError(500, "Failed to list files")
	}

	var response common.PaginationResponseDTO[GetAllFilesResponseDTO]
	data := make([]GetFileResponseDTO, 0)

	for _, obj := range s3data.Objects {
		var createdAt *string
		if obj.LastModified != nil {
			createdAtStr := obj.LastModified.Format("2006-01-02 15:04:05")
			createdAt = &createdAtStr
		}
		data = append(data, GetFileResponseDTO{
			FileName:  obj.Key,
			FileSize:  obj.Size,
			CreatedAt: createdAt,
			IsFolder:  obj.IsFolder,
		})
	}

	response.Data = &GetAllFilesResponseDTO{Files: data, NextToken: s3data.NextContinuationToken}
	response.Meta = &query.PaginationMeta{
		Page:       1,
		PageSize:   len(data),
		TotalRows:  len(data),
		TotalPages: 1,
	}

	return &response, nil
}

func (uc *useCase) DeleteFile(fileName string) e.ApiError {
	// Delete object from S3
	err := uc.s3Svc.DeleteObject(context.Background(), fileName)
	if err != nil {
		log.Println(err)
		return e.NewApiError(500, "Failed to delete file")
	}

	return nil
}
