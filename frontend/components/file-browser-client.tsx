"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FileIcon, FolderIcon, Download, Loader2, ChevronRight, Search, RefreshCw, Home } from "lucide-react"
import { formatBytes } from "@/lib/format-utils"
import { cn } from "@/lib/utils"
import { fileApi, type ListResponse } from "@/lib/api"

interface FileItem {
  file_name: string
  file_url: string
  file_size: number
  created_at: string
  is_folder: boolean
}

export function FileBrowser() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()
  const [searchQuery, setSearchQuery] = useState("")
  const [downloading, setDownloading] = useState<string | null>(null)
  const [allFiles, setAllFiles] = useState<FileItem[]>([])
  const [nextToken, setNextToken] = useState<string | null>(null)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  // Get prefix from URL query parameter
  const prefix = searchParams.get("prefix") || ""

  // Update URL when prefix changes
  useEffect(() => {
    if (prefix) {
      router.push(`?prefix=${encodeURIComponent(prefix)}`)
    } else {
      router.push("")
    }
  }, [prefix, router])

  // Fetch files using TanStack Query
  const { data: filesData, isLoading, refetch } = useQuery({
    queryKey: ['files', prefix],
    queryFn: () => fileApi.getFiles(prefix),
    staleTime: 30000,
  })

  // Update local state when new data arrives
  useEffect(() => {
    if (filesData?.data?.files) {
      setAllFiles(filesData.data.files)
      setNextToken(filesData.data.next_token || null)
    }
  }, [filesData])

  async function downloadFile(fileName: string) {
    setDownloading(fileName)
    try {
      const presigned = await fileApi.getPresignedDownloadUrl(fileName)
      if (presigned.data?.file_url) {
        const link = document.createElement('a')
        link.href = presigned.data.file_url
        link.download = fileName.split('/').pop() || fileName
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      }
    } catch (error) {
      console.error("Download error:", error)
      alert("Failed to download file")
    } finally {
      setDownloading(null)
    }
  }

  function handleFolderClick(folderPath: string) {
    const newPrefix = folderPath.endsWith("/") ? folderPath : folderPath + "/"
    router.push(`?prefix=${encodeURIComponent(newPrefix)}`)
  }

  function handleGoBack() {
    console.log("Going back from prefix:", prefix)
    if (!prefix) return
    const parts = prefix.split("/").filter(Boolean)
    parts.pop()
    const newPrefix = parts.length > 0 ? parts.join("/") + "/" : ""
    if (newPrefix) {
      router.push(`?prefix=${encodeURIComponent(newPrefix)}`)
    } else {
      router.push("/datasets")
    }
  }

  async function loadMoreFiles() {
    if (!nextToken) return
    setIsLoadingMore(true)
    try {
      const moreData = await fileApi.getFiles(prefix, nextToken)
      if (moreData.data?.files) {
        setAllFiles(prev => [...prev, ...moreData.data.files])
        setNextToken(moreData.data.next_token || null)
      }
    } catch (error) {
      console.error("Failed to load more files:", error)
    } finally {
      setIsLoadingMore(false)
    }
  }

  function getBreadcrumbs() {
    const crumbs = [{ name: "Root", path: "" }]

    if (prefix) {
      const parts = prefix.split("/").filter(Boolean)
      let currentPath = ""

      parts.forEach((part) => {
        currentPath += part + "/"
        crumbs.push({ name: part, path: currentPath })
      })
    }

    return crumbs
  }

  const filteredFiles = allFiles.filter((file) => file.file_name.toLowerCase().includes(searchQuery.toLowerCase()))
  const breadcrumbs = getBreadcrumbs()

  // Add ".." entry if not at root
  const filesWithBackButton: (FileItem & { isBackButton?: boolean })[] = prefix
    ? [{ file_name: "..", file_url: "", file_size: 0, created_at: "", is_folder: true, isBackButton: true }, ...filteredFiles]
    : filteredFiles

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Dataset Browser</h1>
              <p className="text-sm text-muted-foreground mt-1">Browse and manage research datasets</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => queryClient.invalidateQueries({ queryKey: ['files', prefix] })}
              className="gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>

          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-1 text-sm mb-4 overflow-x-auto pb-2">
            {breadcrumbs.map((crumb, index) => (
              <div key={crumb.path} className="flex items-center gap-1 flex-shrink-0">
                {index > 0 && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
                <button
                  onClick={() => router.push(crumb.path ? `?prefix=${encodeURIComponent(crumb.path)}` : "")}
                  className={cn(
                    "px-2 py-1 rounded transition-colors",
                    index === breadcrumbs.length - 1
                      ? "text-foreground font-medium bg-primary/10"
                      : "text-muted-foreground hover:text-primary hover:bg-primary/5",
                  )}
                >
                  {index === 0 ? <Home className="h-4 w-4" /> : crumb.name}
                </button>
              </div>
            ))}
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search files..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-background border-border"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <div className="px-6 py-4">
          {isLoading ? (
            <div className="flex justify-center items-center py-16">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Loading files...</p>
              </div>
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="flex justify-center items-center py-16">
              <div className="text-center">
                <FileIcon className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-muted-foreground">
                  {searchQuery ? "No files match your search" : "No files found in this location"}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              {/* Table Header */}
              <div className="hidden md:grid md:grid-cols-12 gap-4 px-4 py-3 text-xs font-semibold text-muted-foreground border-b border-border">
                <div className="col-span-5 flex items-center gap-3">Name</div>
                <div className="col-span-2">Modified</div>
                <div className="col-span-2 text-right">Size</div>
                <div className="col-span-3 text-right">Actions</div>
              </div>

              {/* File Items */}
              {filesWithBackButton.map((file) => (
                <div
                  key={file.file_name}
                  onClick={() => file.is_folder && (file.isBackButton ? handleGoBack() : handleFolderClick(file.file_name))}
                  className={cn(
                    "group md:grid md:grid-cols-12 gap-4 px-4 py-3 rounded-lg border border-transparent hover:border-border hover:bg-card/50 transition-all duration-200",
                    file.is_folder && "cursor-pointer"
                  )}
                >
                  <div className="col-span-5 flex items-center gap-3 min-w-0">
                    {file.is_folder ? (
                      <FolderIcon className="h-5 w-5 flex-shrink-0 text-primary/70" />
                    ) : (
                      <FileIcon className="h-5 w-5 flex-shrink-0 text-muted-foreground/50" />
                    )}
                    <div className="min-w-0 flex-1">
                      {file.is_folder ? (
                        <div className="font-medium truncate text-sm text-foreground group-hover:text-primary transition-colors">
                          {file.isBackButton ? ".." : (file.file_name.split("/").filter(Boolean).pop() || file.file_name)}
                        </div>
                      ) : (
                        <div className="font-medium truncate text-sm text-foreground">
                          {file.file_name.split("/").pop()}
                        </div>
                      )}
                      <div className="text-xs text-muted-foreground md:hidden mt-1">
                        {file.created_at ? new Date(file.created_at).toLocaleDateString() : ""} • {file.file_size ? formatBytes(file.file_size) : ""}
                      </div>
                    </div>
                  </div>

                  <div className="col-span-2 text-sm text-muted-foreground hidden md:flex items-center">
                    {file.created_at ? new Date(file.created_at).toLocaleDateString() : ""}
                  </div>

                  <div className="col-span-2 text-sm text-muted-foreground hidden md:flex items-center justify-end">
                    {file.file_size ? formatBytes(file.file_size) : ""}
                  </div>

                  <div className="col-span-3 flex justify-end" onClick={(e) => e.stopPropagation()}>
                    {!file.is_folder && (
                      <Button
                        onClick={() => downloadFile(file.file_name)}
                        disabled={downloading === file.file_name}
                        variant="ghost"
                        size="sm"
                        className="gap-2 text-xs"
                      >
                        {downloading === file.file_name ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Downloading
                          </>
                        ) : (
                          <>
                            <Download className="h-4 w-4" />
                            <span className="hidden sm:inline">Download</span>
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pagination Footer */}
      {nextToken && (
        <div className="border-t border-border bg-card/50 px-6 py-4 flex justify-center">
          <Button
            onClick={loadMoreFiles}
            disabled={isLoadingMore}
            variant="outline"
            className="gap-2"
          >
            {isLoadingMore ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading...
              </>
            ) : (
              "Load More Files"
            )}
          </Button>
        </div>
      )}

      {/* Status Bar */}
      <div className="border-t border-border bg-background/50 px-6 py-3 text-xs text-muted-foreground flex items-center justify-between">
        <span>{filteredFiles.length} items</span>
        <span className="text-muted-foreground/60">
          {filteredFiles.reduce((sum, file) => sum + file.file_size, 0)} total size
        </span>
      </div>
    </div>
  )
}
