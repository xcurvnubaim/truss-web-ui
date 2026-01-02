// API client configuration
const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api/v1'

export interface FileItem {
  file_name: string
  file_url: string
  file_size: number
  created_at: string
  is_folder: boolean
}

export interface ShortLink {
  id: string
  original_url: string
  shortener_url: string
  created_at: string
}

export interface ApiResponse<T> {
  status: boolean
  message: string
  data?: T
  error?: string
}

export interface ListResponse {
  status: boolean
  message: string
  meta: {
    page: number
    page_size: number
    total_rows: number
    total_pages: number
  }
  data: {
    files: FileItem[]
    next_token: string | null
  }
}

// File API
export const fileApi = {
  async getFiles(prefix: string = '', nextToken: string | null = null) {
    const params = new URLSearchParams()
    if (prefix) params.append('prefix', prefix)
    if (nextToken) params.append('next', nextToken)

    const response = await fetch(`${API_BASE}/files?${params.toString()}`)
    if (!response.ok) throw new Error('Failed to fetch files')
    return response.json() as Promise<ListResponse>
  },

  async getPresignedUploadUrl(fileName: string, fileSize: number, fileType: string) {
    const response = await fetch(`${API_BASE}/files/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        file_name: fileName,
        file_size: fileSize,
        file_type: fileType,
      }),
    })
    if (!response.ok) throw new Error('Failed to get upload URL')
    return response.json() as Promise<ApiResponse<{ file_url: string; file_name: string }>>
  },

  async getPresignedDownloadUrl(fileName: string) {
    const response = await fetch(`${API_BASE}/files/download?file_name=${encodeURIComponent(fileName)}`)
    if (!response.ok) throw new Error('Failed to get download URL')
    return response.json() as Promise<ApiResponse<{ file_url: string; file_name: string }>>
  },

  async deleteFile(fileName: string) {
    const response = await fetch(`${API_BASE}/files/${encodeURIComponent(fileName)}`, {
      method: 'DELETE',
    })
    if (!response.ok) throw new Error('Failed to delete file')
    return response.json() as Promise<ApiResponse<null>>
  },
}

// Shortener API
export const shortenerApi = {
  async getLinks(page: number = 1, pageSize: number = 10) {
    const params = new URLSearchParams()
    params.append('page', page.toString())
    params.append('page_size', pageSize.toString())

    const response = await fetch(`${API_BASE}/shortener-link?${params.toString()}`)
    if (!response.ok) throw new Error('Failed to fetch links')
    return response.json() as Promise<ApiResponse<{ shortener_links: ShortLink[] }>>
  },

  async createLink(originalUrl: string, shortenerUrl?: string) {
    const response = await fetch(`${API_BASE}/shortener-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        original_url: originalUrl,
        shortener_url: shortenerUrl || '',
      }),
    })
    if (!response.ok) throw new Error('Failed to create link')
    return response.json() as Promise<ApiResponse<ShortLink>>
  },
}
