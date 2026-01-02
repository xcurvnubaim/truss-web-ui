package file

import (
	"github.com/gin-gonic/gin"
	"github.com/xcurvnubaim/njajal-gin-golang/internal/pkg/app"
)

type Handler struct {
	useCase IUseCase
	app     *gin.Engine
}

func NewHandler(app *gin.Engine, useCase IUseCase, prefixApi string) {
	handler := &Handler{
		app:     app,
		useCase: useCase,
	}

	handler.Routes(prefixApi)
}

func (h *Handler) Routes(prefix string) {
	routes := h.app.Group(prefix)
	{
		// routes.POST("/upload", h.GetPresignedUploadURL)
		routes.GET("/download", h.GetPresignedDownloadURL)
		routes.GET("/", h.GetAllFiles)
		// routes.DELETE("/:fileName", h.DeleteFile)
	}
}

func (h *Handler) GetPresignedUploadURL(c *gin.Context) {
	var data UploadFileRequestDTO
	if err := c.ShouldBindJSON(&data); err != nil {
		c.JSON(400, gin.H{"error": err.Error()})
		return
	}

	res, err := h.useCase.GetPresignedUploadURL(&data)
	if err != nil {
		errMsg := err.Error()
		c.JSON(err.Code(), app.NewErrorResponse("Failed to generate upload URL", &errMsg))
		return
	}

	c.JSON(200, app.NewSuccessResponse("Upload URL generated successfully", res))
}

func (h *Handler) GetPresignedDownloadURL(c *gin.Context) {
	fileName := c.Query("file_name")

	res, err := h.useCase.GetPresignedDownloadURL(fileName)
	if err != nil {
		errMsg := err.Error()
		c.JSON(err.Code(), app.NewErrorResponse("Failed to get download URL", &errMsg))
		return
	}

	// Return the URL as JSON instead of redirecting
    c.JSON(200, app.NewSuccessResponse("Presigned download URL generated successfully", res))
}

func (h *Handler) GetAllFiles(c *gin.Context) {
	prefix := c.DefaultQuery("prefix", "")
	next := c.DefaultQuery("next", "none")
	var nextToken *string
	if next != "none" {
		nextToken = &next
	} else {
		nextToken = nil
	}

	res, errApi := h.useCase.GetAllFiles(prefix, nextToken)
	if errApi != nil {
		errMsg := errApi.Error()
		c.JSON(errApi.Code(), app.NewErrorResponse("Failed to get all files", &errMsg))
		return
	}

	c.JSON(200, app.NewPaginationResponse("All files retrieved successfully", res.Meta, res.Data))
}

func (h *Handler) DeleteFile(c *gin.Context) {
	fileName := c.Param("fileName")

	err := h.useCase.DeleteFile(fileName)
	if err != nil {
		errMsg := err.Error()
		c.JSON(err.Code(), app.NewErrorResponse("Failed to delete file", &errMsg))
		return
	}

	c.JSON(200, app.NewSuccessResponse[any]("File deleted successfully", nil))
}
