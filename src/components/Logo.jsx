import { Link } from 'react-router-dom'

export default function Logo({ to = '/', tone = 'dark' }) {
  const wordmark = tone === 'light' ? 'text-white' : 'text-ink-900'
  const sub = tone === 'light' ? 'text-brand-200' : 'text-ink-500'
  return (
    <Link to={to} className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-sm font-bold tracking-tight text-white">
        K
      </span>
      <span className="leading-none">
        <span className={`block text-base font-semibold tracking-tight ${wordmark}`}>KRAG</span>
        <span className={`block text-[10px] font-medium uppercase tracking-[0.18em] ${sub}`}>
          Knowledge platform
        </span>
      </span>
    </Link>
  )
}
