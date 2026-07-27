import { Link } from 'react-router-dom'
import Logo from './Logo.jsx'
import { KeyIcon, SearchIcon, ShieldIcon } from './Icons.jsx'

const POINTS = [
  { Icon: ShieldIcon, text: 'Isolated workspace per company, enforced on every request.' },
  { Icon: SearchIcon, text: 'Hybrid retrieval across your documents with cited sources.' },
  { Icon: KeyIcon, text: 'Role-based access for administrators and employees.' },
]

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2">
      <aside className="hidden bg-brand-800 p-12 lg:flex lg:flex-col lg:justify-between">
        <Logo tone="light" />
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-200">
            Enterprise knowledge retrieval
          </p>
          <h2 className="mt-4 max-w-md text-3xl font-semibold leading-snug text-white">
            Answers your team can trust, grounded in your own documents.
          </h2>
          <ul className="mt-10 space-y-5">
            {POINTS.map(({ Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm text-brand-100">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand-300" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-brand-300">
          &copy; {new Date().getFullYear()} KRAG. All rights reserved.
        </p>
      </aside>

      <div className="flex min-h-screen flex-col bg-white">
        <div className="border-b border-line px-6 py-5 lg:hidden">
          <Logo />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="w-full max-w-sm">
            <h1 className="text-2xl font-semibold tracking-tight text-ink-900">{title}</h1>
            {subtitle ? <p className="mt-2 text-sm text-ink-500">{subtitle}</p> : null}
            <div className="mt-8">{children}</div>
            {footer ? <div className="mt-8 text-sm text-ink-500">{footer}</div> : null}
          </div>
        </div>
      </div>
    </div>
  )
}

export function AuthLink({ to, children }) {
  return (
    <Link to={to} className="font-semibold text-brand-600 hover:text-brand-700 hover:underline">
      {children}
    </Link>
  )
}
