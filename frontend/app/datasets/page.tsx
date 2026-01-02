'use client'

import { Suspense } from "react"
import { FileBrowser } from "@/components/file-browser-client"

function DatasetsContent() {
  return <FileBrowser />
}

export default function DatasetsPage() {
  return (
    <main className="min-h-screen bg-background pt-20">
      <Suspense fallback={<div className="flex justify-center items-center py-16"><p>Loading...</p></div>}>
        <DatasetsContent />
      </Suspense>
    </main>
  )
}
