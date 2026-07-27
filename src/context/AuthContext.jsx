import { useCallback, useMemo, useState } from 'react'
import { clearToken, getToken, setToken } from '../lib/api.js'
import { decodeJwt, isExpired } from '../lib/jwt.js'
import { AuthContext } from './auth-context.js'

function readSession() {
  const token = getToken()
  if (!token) return null
  const claims = decodeJwt(token)
  if (isExpired(claims)) {
    clearToken()
    return null
  }
  return { token, claims }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession)

  const login = useCallback((token) => {
    setToken(token)
    setSession({ token, claims: decodeJwt(token) })
  }, [])

  const logout = useCallback(() => {
    clearToken()
    setSession(null)
  }, [])

  const value = useMemo(() => {
    const claims = session?.claims ?? null
    return {
      token: session?.token ?? null,
      claims,
      isAuthenticated: Boolean(session),
      email: claims?.email ?? claims?.sub ?? null,
      role: claims?.role ?? null,
      isAdmin: (claims?.role ?? 'admin') === 'admin',
      login,
      logout,
    }
  }, [session, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
