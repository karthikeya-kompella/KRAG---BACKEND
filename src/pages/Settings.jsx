import { useNavigate } from 'react-router-dom'
import { API_BASE_URL } from '../lib/api.js'
import { useAuth } from '../context/useAuth.js'
import PageHeader from '../components/PageHeader.jsx'

function Row({ label, value }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-3.5 last:border-b-0">
      <span className="text-sm text-ink-500">{label}</span>
      <span className="text-sm font-medium text-ink-900">{value ?? '—'}</span>
    </div>
  )
}

export default function Settings() {
  const { email, role, claims, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="space-y-8">
      <PageHeader title="Settings" description="Account and workspace details." />

      <section className="card max-w-2xl p-6">
        <h2 className="text-base font-semibold text-ink-900">Account</h2>
        <div className="mt-4">
          <Row label="Email" value={email} />
          <Row label="Role" value={role} />
          <Row label="Tenant ID" value={claims?.tenant_id} />
          <Row label="API base URL" value={API_BASE_URL} />
        </div>
      </section>

      <section className="card max-w-2xl p-6">
        <h2 className="text-base font-semibold text-ink-900">Session</h2>
        <p className="mt-1 text-sm text-ink-500">
          Signing out clears the access token stored in this browser.
        </p>
        <button
          type="button"
          onClick={() => {
            logout()
            navigate('/login', { replace: true })
          }}
          className="btn-secondary mt-4"
        >
          Sign out
        </button>
      </section>
    </div>
  )
}
