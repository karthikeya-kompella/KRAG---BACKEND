import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { ActiveBadge, RoleBadge } from '../components/Badge.jsx'
import Alert from '../components/Alert.jsx'
import Spinner from '../components/Spinner.jsx'
import Field from '../components/Field.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { asList } from '../lib/list.js'

export default function Users() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [inviting, setInviting] = useState(false)
  const [pendingId, setPendingId] = useState(null)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('employee')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const load = useCallback(async () => {
    try {
      const data = await api.listUsers()
      setUsers(asList(data, 'users'))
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

  async function handleInvite(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setInviting(true)
    try {
      await api.inviteUser(email, role)
      setSuccess(`Invited ${email} as ${role}. Temporary password: temp1234`)
      setEmail('')
      setRole('employee')
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setInviting(false)
    }
  }

  async function handleDeactivate(user) {
    setError('')
    setSuccess('')
    setPendingId(user.id)
    try {
      await api.deactivateUser(user.id)
      setSuccess(`${user.email} has been deactivated.`)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setPendingId(null)
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Users" description="Invite team members and manage workspace access." />

      <form onSubmit={handleInvite} className="card p-6">
        <h2 className="text-base font-semibold text-ink-900">Invite a team member</h2>
        <p className="mt-1 text-sm text-ink-500">
          The invitee receives the temporary password <span className="font-medium">temp1234</span>.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_200px_auto] sm:items-end">
          <Field
            label="Email"
            type="email"
            required
            placeholder="teammate@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <label className="block">
            <span className="label">Role</span>
            <select value={role} onChange={(e) => setRole(e.target.value)} className="input">
              <option value="employee">Employee</option>
              <option value="admin">Administrator</option>
            </select>
          </label>
          <button type="submit" disabled={inviting} className="btn-primary">
            {inviting ? <Spinner className="h-4 w-4" /> : null}
            {inviting ? 'Inviting' : 'Send invite'}
          </button>
        </div>
      </form>

      <Alert>{error}</Alert>
      <Alert kind="success">{success}</Alert>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="text-base font-semibold text-ink-900">Workspace members</h2>
          <span className="text-xs text-ink-500">{users.length} total</span>
        </div>
        {loading ? (
          <div className="flex items-center gap-3 px-6 py-10 text-sm text-ink-500">
            <Spinner /> Loading users
          </div>
        ) : users.length === 0 ? (
          <p className="px-6 py-10 text-sm text-ink-500">No users found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="table-head">
                <tr>
                  <th className="px-6 py-3">Email</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((user) => (
                  <tr key={user.id ?? user.email} className="transition hover:bg-canvas">
                    <td className="px-6 py-4 font-medium text-ink-900">{user.email}</td>
                    <td className="px-6 py-4">
                      <RoleBadge role={user.role} />
                    </td>
                    <td className="px-6 py-4">
                      <ActiveBadge active={user.is_active !== false} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeactivate(user)}
                        disabled={user.is_active === false || pendingId === user.id}
                        className="btn-danger"
                      >
                        {pendingId === user.id ? 'Deactivating' : 'Deactivate'}
                      </button>
                    </td>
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
