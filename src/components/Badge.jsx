const STATUS_STYLES = {
  pending: 'border-amber-200 bg-amber-50 text-amber-700',
  processing: 'border-blue-200 bg-blue-50 text-blue-700',
  ready: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  failed: 'border-red-200 bg-red-50 text-red-700',
}

const DEFAULT_STYLE = 'border-line bg-slate-50 text-ink-500'

const DOT = {
  pending: 'bg-amber-500',
  processing: 'bg-blue-500',
  ready: 'bg-emerald-500',
  failed: 'bg-red-500',
}

export function StatusBadge({ status }) {
  const key = String(status ?? '').toLowerCase()
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${
        STATUS_STYLES[key] ?? DEFAULT_STYLE
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT[key] ?? 'bg-ink-300'}`} />
      {status ?? 'unknown'}
    </span>
  )
}

export function RoleBadge({ role }) {
  const isAdmin = String(role ?? '').toLowerCase() === 'admin'
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium capitalize ${
        isAdmin ? 'border-brand-200 bg-brand-50 text-brand-700' : DEFAULT_STYLE
      }`}
    >
      {role ?? 'unknown'}
    </span>
  )
}

export function ActiveBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
        active
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-line bg-slate-50 text-ink-500'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-ink-300'}`} />
      {active ? 'Active' : 'Inactive'}
    </span>
  )
}
