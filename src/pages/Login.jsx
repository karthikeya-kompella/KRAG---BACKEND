import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AuthShell, { AuthLink } from '../components/AuthShell.jsx'
import Field from '../components/Field.jsx'
import Alert from '../components/Alert.jsx'
import Spinner from '../components/Spinner.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../context/useAuth.js'

export default function Login() {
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
      const data = await api.login(email, password)
      if (!data?.access_token) throw new Error('No access token returned by the server.')
      login(data.access_token)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Sign in to your workspace"
      subtitle="Use the credentials issued by your administrator."
      footer={
        <>
          No account yet? <AuthLink to="/register">Register your company</AuthLink>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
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
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Alert>{error}</Alert>
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? <Spinner className="h-4 w-4" /> : null}
          {loading ? 'Signing in' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  )
}
