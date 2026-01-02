package main

import (
	"context"
	"fmt"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/xcurvnubaim/njajal-gin-golang/internal/configs"
	"github.com/xcurvnubaim/njajal-gin-golang/internal/middleware"
	"github.com/xcurvnubaim/njajal-gin-golang/internal/modules/file"
	"github.com/xcurvnubaim/njajal-gin-golang/internal/pkg/s3Service"
)

func main() {
	// Setup configuration
	configs.Setup(".env")

	// Setup for production
	if configs.Config.ENV_MODE == "production" {
		gin.SetMode(gin.ReleaseMode)
		fmt.Println("Production mode")
	}

	// Start the server
	r := gin.Default()

	// Setup S3 Service
	s3Svc, err := s3Service.NewS3Service(context.Background())
	if err != nil {
		log.Printf("Warning: Failed to initialize S3 service: %v", err)
	} else {
		var fileService file.IUseCase = file.NewUseCase(s3Svc)
		file.NewHandler(r, fileService, "/api/v1/files")
	}

	r.GET("/ping", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"message": "pong",
		})
	})

	srv := &http.Server{
		Addr:    ":" + configs.Config.APP_PORT,
		Handler: middleware.CORSMiddleware(r),
	}

	if err := srv.ListenAndServe(); err != nil {
		log.Fatal("Could not start server: ", err)
	}
}
