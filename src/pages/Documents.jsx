import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api.js'
import { StatusBadge } from '../components/Badge.jsx'
import Alert from '../components/Alert.jsx'
import Spinner from '../components/Spinner.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { DocumentIcon, UploadIcon } from '../components/Icons.jsx'
import { asList } from '../lib/list.js'
import { formatDate } from '../lib/format.js'

export default function Documents() {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const inputRef = useRef(null)

  const load = useCallback(async () => {
    try {
      const data = await api.listDocuments()
      setDocuments(asList(data, 'documents'))
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleUpload(event) {
    event.preventDefault()
    if (!file) return
    setError('')
    setSuccess('')
    setUploading(true)
    try {
      await api.uploadDocument(file)
      setSuccess(`${file.name} uploaded. Indexing continues in the background.`)
      setFile(null)
      if (inputRef.current) inputRef.current.value = ''
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Documents"
        description="Upload source files and monitor indexing status."
        actions={
          <button type="button" onClick={load} className="btn-secondary">
            Refresh
          </button>
        }
      />

      <form onSubmit={handleUpload} className="card p-6">
        <div className="flex items-start gap-4">
          <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-lg border border-brand-100 bg-brand-50 text-brand-600 sm:grid">
            <UploadIcon className="h-5 w-5" />
          </span>
          <div className="w-full">
            <h2 className="text-base font-semibold text-ink-900">Upload a document</h2>
            <p className="mt-1 text-sm text-ink-500">
              PDF files only. Processing starts automatically after upload.
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="w-full cursor-pointer rounded-lg border border-line bg-white text-sm text-ink-500 file:mr-3 file:cursor-pointer file:rounded-l-lg file:border-0 file:border-r file:border-line file:bg-slate-50 file:px-4 file:py-2.5 file:text-sm file:font-medium file:text-ink-700 hover:file:bg-slate-100"
              />
              <button type="submit" disabled={!file || uploading} className="btn-primary shrink-0">
                {uploading ? <Spinner className="h-4 w-4" /> : null}
                {uploading ? 'Uploading' : 'Upload'}
              </button>
            </div>
          </div>
        </div>
      </form>

      <Alert>{error}</Alert>
      <Alert kind="success">{success}</Alert>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="text-base font-semibold text-ink-900">All documents</h2>
          <span className="text-xs text-ink-500">{documents.length} total</span>
        </div>
        {loading ? (
          <div className="flex items-center gap-3 px-6 py-10 text-sm text-ink-500">
            <Spinner /> Loading documents
          </div>
        ) : documents.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-line bg-canvas text-ink-300">
              <DocumentIcon className="h-6 w-6" />
            </span>
            <p className="mt-4 text-sm font-medium text-ink-900">No documents uploaded yet</p>
            <p className="mt-1 text-sm text-ink-500">
              Upload a PDF above to make it searchable for your team.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="table-head">
                <tr>
                  <th className="px-6 py-3">Filename</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Chunks</th>
                  <th className="px-6 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {documents.map((doc) => (
                  <tr key={doc.id ?? doc.filename} className="transition hover:bg-canvas">
                    <td className="px-6 py-4 font-medium text-ink-900">{doc.filename}</td>
                    <td className="px-6 py-4">
                      <StatusBadge status={doc.status} />
                    </td>
                    <td className="px-6 py-4 tabular-nums text-ink-500">{doc.chunk_count ?? 0}</td>
                    <td className="px-6 py-4 text-ink-500">{formatDate(doc.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
