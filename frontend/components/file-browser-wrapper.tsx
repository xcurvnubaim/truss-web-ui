'use client'

import dynamic from 'next/dynamic'

const FileBrowserClient = dynamic(() => import('./file-browser-client').then(mod => ({ default: mod.FileBrowser })), {
  ssr: false,
  loading: () => <div className="flex justify-center items-center py-16"><p>Loading...</p></div>
})

export function FileBrowserWrapper() {
  return <FileBrowserClient />
}
