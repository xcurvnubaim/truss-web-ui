package s3Service

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"net/url"
	"strings"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/feature/s3/manager"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/xcurvnubaim/njajal-gin-golang/internal/configs"
)

type S3Service struct {
	Client   *s3.Client
	Uploader *manager.Uploader
	Bucket   string
	Region   string
}

type ListObjectsOutput struct {
	Key          string
	Size         int64
	LastModified *time.Time
	ETag         *string
	IsFolder     bool // true if this is a folder/prefix, false if it's a file
}

type GetListOutput struct {
	Objects               []ListObjectsOutput
	NextContinuationToken *string
}

// NewS3Service initializes a new S3 service
func NewS3Service(ctx context.Context) (*S3Service, error) {
	bucket := configs.Config.AWS_BUCKET
	region := configs.Config.AWS_REGION
	endpoint := configs.Config.S3_ENDPOINT
	if region == "" {
		region = "us-east-1"
	}

	// Load AWS configuration
	cfgOpts := []func(*config.LoadOptions) error{
		config.WithRegion(region),
	}

	// Add custom endpoint if provided (for Wasabi or other S3-compatible services)
	if endpoint != "" {
		cfgOpts = append(cfgOpts, config.WithEndpointResolverWithOptions(
			aws.EndpointResolverWithOptionsFunc(func(service, region string, options ...interface{}) (aws.Endpoint, error) {
				return aws.Endpoint{
					URL: endpoint,
				}, nil
			}),
		))
	}

	cfg, err := config.LoadDefaultConfig(ctx, cfgOpts...)
	if err != nil {
		return nil, fmt.Errorf("unable to load SDK config: %w", err)
	}

	client := s3.NewFromConfig(cfg)
	uploader := manager.NewUploader(client)

	return &S3Service{
		Client:   client,
		Uploader: uploader,
		Bucket:   bucket,
		Region:   region,
	}, nil
}

// GetList retrieves a list of objects from the S3 bucket
func (s *S3Service) GetList(
	ctx context.Context,
	prefix string,
	maxKeys int32,
	continuationToken *string,
) (*GetListOutput, error) {

	if maxKeys == 0 {
		maxKeys = 100
	}

	input := &s3.ListObjectsV2Input{
		Bucket:            aws.String(s.Bucket),
		Prefix:            aws.String(prefix),
		MaxKeys:           maxKeys,
		Delimiter:         aws.String("/"),
		ContinuationToken: continuationToken,
	}

	resp, err := s.Client.ListObjectsV2(ctx, input)
	if err != nil {
		return nil, fmt.Errorf("failed to list objects: %w", err)
	}

	objects := make([]ListObjectsOutput, 0)

	// ---- FILES ----
	for _, obj := range resp.Contents {
		if obj.Key == nil {
			continue
		}

		key, _ := url.QueryUnescape(*obj.Key)

		// 🚫 Skip folder marker objects (ending with "/" and size 0)
		if strings.HasSuffix(key, "/") && obj.Size == 0 {
			continue
		}

		objects = append(objects, ListObjectsOutput{
			Key:          key,
			Size:         obj.Size,
			LastModified: obj.LastModified,
			ETag:         obj.ETag,
			IsFolder:     false,
		})
	}

	// ---- FOLDERS (virtual) ----
	for _, cp := range resp.CommonPrefixes {
		if cp.Prefix == nil {
			continue
		}

		key, _ := url.QueryUnescape(*cp.Prefix)

		objects = append(objects, ListObjectsOutput{
			Key:      key,
			Size:     0,
			IsFolder: true,
		})
	}

	return &GetListOutput{
		Objects:               objects,
		NextContinuationToken: resp.NextContinuationToken,
	}, nil
}

// GetPresignedURL generates a presigned URL for downloading an object
func (s *S3Service) GetPresignedURL(ctx context.Context, key string, expiresIn time.Duration) (string, error) {
	if expiresIn == 0 {
		expiresIn = 15 * time.Minute
	}

	var filename string
	for i := len(key) - 1; i >= 0; i-- {
		if key[i] == '/' {
			filename = key[i+1:]
			break
		}
	}

	presignClient := s3.NewPresignClient(s.Client)
	presignResult, err := presignClient.PresignGetObject(ctx,
		&s3.GetObjectInput{
			Bucket:                     aws.String(s.Bucket),
			Key:                        aws.String(key),
			ResponseContentType:        aws.String("application/octet-stream"),
			ResponseContentDisposition: aws.String(fmt.Sprintf("attachment; filename=\"%s\"", filename)),
		},
		s3.WithPresignExpires(expiresIn),
	)
	if err != nil {
		return "", fmt.Errorf("failed to create presigned URL: %w", err)
	}

	return presignResult.URL, nil
}

// GetPresignedUploadURL generates a presigned URL for uploading an object
func (s *S3Service) GetPresignedUploadURL(ctx context.Context, key string, expiresIn time.Duration) (string, error) {
	if expiresIn == 0 {
		expiresIn = 15 * time.Minute
	}

	presignClient := s3.NewPresignClient(s.Client)
	presignResult, err := presignClient.PresignPutObject(ctx,
		&s3.PutObjectInput{
			Bucket: aws.String(s.Bucket),
			Key:    aws.String(key),
		},
		s3.WithPresignExpires(expiresIn),
	)
	if err != nil {
		return "", fmt.Errorf("failed to create presigned upload URL: %w", err)
	}

	return presignResult.URL, nil
}

// DeleteObject deletes an object from the S3 bucket
func (s *S3Service) DeleteObject(ctx context.Context, key string) error {
	_, err := s.Client.DeleteObject(ctx, &s3.DeleteObjectInput{
		Bucket: aws.String(s.Bucket),
		Key:    aws.String(key),
	})
	if err != nil {
		return fmt.Errorf("failed to delete object: %w", err)
	}

	return nil
}

// GetObject retrieves an object from the S3 bucket
func (s *S3Service) GetObject(ctx context.Context, key string) ([]byte, error) {
	result, err := s.Client.GetObject(ctx, &s3.GetObjectInput{
		Bucket: aws.String(s.Bucket),
		Key:    aws.String(key),
	})
	if err != nil {
		return nil, fmt.Errorf("failed to get object: %w", err)
	}
	defer result.Body.Close()

	buf := make([]byte, 0, result.ContentLength)
	_, err = result.Body.Read(buf)
	if err != nil {
		return nil, fmt.Errorf("failed to read object: %w", err)
	}

	return buf, nil
}

// HeadObject retrieves metadata about an object without retrieving the object itself
func (s *S3Service) HeadObject(ctx context.Context, key string) (*s3.HeadObjectOutput, error) {
	result, err := s.Client.HeadObject(ctx, &s3.HeadObjectInput{
		Bucket: aws.String(s.Bucket),
		Key:    aws.String(key),
	})
	if err != nil {
		return nil, fmt.Errorf("failed to head object: %w", err)
	}

	return result, nil
}

// PutObject uploads an object to the S3 bucket
func (s *S3Service) PutObject(ctx context.Context, key string, body []byte, contentType string) error {
	_, err := s.Client.PutObject(ctx, &s3.PutObjectInput{
		Bucket:      aws.String(s.Bucket),
		Key:         aws.String(key),
		Body:        io.NopCloser(bytes.NewReader(body)),
		ContentType: aws.String(contentType),
	})
	if err != nil {
		return fmt.Errorf("failed to put object: %w", err)
	}

	return nil
}
