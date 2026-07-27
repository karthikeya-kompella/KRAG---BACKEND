import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AuthShell, { AuthLink } from '../components/AuthShell.jsx'
import Field from '../components/Field.jsx'
import Alert from '../components/Alert.jsx'
import Spinner from '../components/Spinner.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../context/useAuth.js'

export default function Register() {
  const [companyName, setCompanyName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard', { replace: true })
  }, [isAuthenticated, navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await api.register(companyName, email, password)
      const token = data?.access_token
      if (token) {
        login(token)
        navigate('/dashboard', { replace: true })
        return
      }
      const loginData = await api.login(email, password)
      if (!loginData?.access_token) throw new Error('No access token returned by the server.')
      login(loginData.access_token)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Register your company"
      subtitle="Create the workspace and its first administrator account."
      footer={
        <>
          Already registered? <AuthLink to="/login">Sign in</AuthLink>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field
          label="Company name"
          required
          placeholder="Acme Corporation"
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
        />
        <Field
          label="Work email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="Password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Create a password"
          hint="Minimum 8 characters."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Alert>{error}</Alert>
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? <Spinner className="h-4 w-4" /> : null}
          {loading ? 'Creating workspace' : 'Create workspace'}
        </button>
      </form>
    </AuthShell>
  )
}
