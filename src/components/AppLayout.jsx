import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Logo from './Logo.jsx'
import { useAuth } from '../context/useAuth.js'
import {
  ChatIcon,
  DashboardIcon,
  DocumentIcon,
  LogoutIcon,
  SettingsIcon,
  UsersIcon,
} from './Icons.jsx'

const NAV_SECTIONS = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Dashboard', Icon: DashboardIcon },
      { to: '/chat', label: 'Chat', Icon: ChatIcon },
    ],
  },
  {
    label: 'Administration',
    items: [
      { to: '/documents', label: 'Documents', Icon: DocumentIcon },
      { to: '/users', label: 'Users', Icon: UsersIcon },
      { to: '/settings', label: 'Settings', Icon: SettingsIcon },
    ],
  },
]

const TITLES = {
  '/dashboard': 'Dashboard',
  '/documents': 'Documents',
  '/users': 'Users',
  '/chat': 'Chat',
  '/settings': 'Settings',
}

function navClass({ isActive }) {
  return `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-brand-50 text-brand-700'
      : 'text-ink-500 hover:bg-slate-50 hover:text-ink-900'
  }`
}

function initials(email) {
  if (!email) return 'U'
  return email.slice(0, 2).toUpperCase()
}

export default function AppLayout() {
  const [open, setOpen] = useState(false)
  const { email, role, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen lg:flex">
      <aside
        className={`${open ? 'block' : 'hidden'} border-b border-line bg-white p-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:border-b-0 lg:border-r`}
      >
        <div>
          <div className="px-1 py-1">
            <Logo to="/dashboard" />
          </div>
          <nav className="mt-8 space-y-6" onClick={() => setOpen(false)}>
            {NAV_SECTIONS.map((section) => (
              <div key={section.label}>
                <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-300">
                  {section.label}
                </p>
                <div className="mt-2 space-y-1">
                  {section.items.map(({ to, label, Icon }) => (
                    <NavLink key={to} to={to} className={navClass}>
                      <Icon className="h-4 w-4" />
                      {label}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-8 rounded-lg border border-line bg-canvas p-3">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
              {initials(email)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink-900">{email ?? 'Signed in'}</p>
              {role ? <p className="text-xs capitalize text-ink-500">{role}</p> : null}
            </div>
          </div>
          <button type="button" onClick={handleLogout} className="btn-secondary mt-3 w-full">
            <LogoutIcon className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white/90 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="btn-secondary px-3 py-1.5 lg:hidden"
            >
              Menu
            </button>
            <p className="text-sm text-ink-500">
              KRAG <span className="px-1 text-ink-300">/</span>
              <span className="font-medium text-ink-900">
                {TITLES[location.pathname] ?? 'Workspace'}
              </span>
            </p>
          </div>
          <span className="hidden text-xs text-ink-500 sm:block">{email}</span>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
