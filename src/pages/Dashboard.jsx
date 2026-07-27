import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api.js'
import { StatusBadge } from '../components/Badge.jsx'
import Alert from '../components/Alert.jsx'
import Spinner from '../components/Spinner.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { DocumentIcon, UsersIcon } from '../components/Icons.jsx'
import { asList } from '../lib/list.js'
import { formatDate } from '../lib/format.js'

function StatCard({ label, value, caption, Icon }) {
  return (
    <div className="card p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-ink-500">{label}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-ink-900">{value}</p>
        </div>
        <span className="grid h-10 w-10 place-items-center rounded-lg border border-brand-100 bg-brand-50 text-brand-600">
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-4 border-t border-line pt-3 text-xs text-ink-500">{caption}</p>
    </div>
  )
}

export default function Dashboard() {
  const [documents, setDocuments] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      const [docsResult, usersResult] = await Promise.allSettled([
        api.listDocuments(),
        api.listUsers(),
      ])
      if (!active) return
      if (docsResult.status === 'fulfilled') setDocuments(asList(docsResult.value, 'documents'))
      if (usersResult.status === 'fulfilled') setUsers(asList(usersResult.value, 'users'))
      const failure = [docsResult, usersResult].find((r) => r.status === 'rejected')
      if (failure) setError(failure.reason?.message ?? 'Failed to load dashboard data.')
      setLoading(false)
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const recent = [...documents]
    .sort((a, b) => new Date(b.created_at ?? 0) - new Date(a.created_at ?? 0))
    .slice(0, 5)
  const ready = documents.filter((d) => String(d.status).toLowerCase() === 'ready').length
  const activeUsers = users.filter((u) => u.is_active !== false).length

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="An overview of your workspace activity."
        actions={
          <Link to="/documents" className="btn-secondary">
            Manage documents
          </Link>
        }
      />

      <Alert>{error}</Alert>

      {loading ? (
        <div className="flex items-center gap-3 text-sm text-ink-500">
          <Spinner /> Loading workspace
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2">
            <StatCard
              label="Total documents"
              value={documents.length}
              caption={`${ready} indexed and ready for retrieval`}
              Icon={DocumentIcon}
            />
            <StatCard
              label="Total users"
              value={users.length}
              caption={`${activeUsers} active in this workspace`}
              Icon={UsersIcon}
            />
          </div>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-ink-900">Recent documents</h2>
                <p className="text-xs text-ink-500">The five most recently added files.</p>
              </div>
              <Link
                to="/documents"
                className="text-sm font-semibold text-brand-600 hover:text-brand-700"
              >
                View all
              </Link>
            </div>
            {recent.length === 0 ? (
              <p className="px-6 py-10 text-sm text-ink-500">
                No documents yet.{' '}
                <Link to="/documents" className="font-semibold text-brand-600 hover:underline">
                  Upload your first PDF
                </Link>
                .
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {recent.map((doc) => (
                  <li
                    key={doc.id ?? doc.filename}
                    className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 transition hover:bg-canvas"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-900">{doc.filename}</p>
                      <p className="text-xs text-ink-500">{formatDate(doc.created_at)}</p>
                    </div>
                    <StatusBadge status={doc.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
