export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

export const TOKEN_KEY = 'krag_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function onUnauthorized() {
  clearToken()
  if (window.location.pathname !== '/login') {
    window.location.replace('/login')
  }
}

async function parseBody(response) {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

function errorMessage(body, fallback) {
  if (!body) return fallback
  if (typeof body === 'string') return body
  const detail = body.detail ?? body.message ?? body.error
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    const first = detail[0]
    if (first && typeof first.msg === 'string') return first.msg
  }
  return fallback
}

export async function request(path, { method = 'GET', body, auth = true, isForm = false } = {}) {
  const headers = {}
  if (auth) {
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }
  if (!isForm && body !== undefined) headers['Content-Type'] = 'application/json'

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (response.status === 401) {
    onUnauthorized()
    throw new ApiError('Session expired. Please sign in again.', 401)
  }

  const payload = await parseBody(response)
  if (!response.ok) {
    throw new ApiError(errorMessage(payload, `Request failed (${response.status})`), response.status)
  }
  return payload
}

export const api = {
  register: (companyName, email, password) =>
    request('/auth/register', {
      method: 'POST',
      auth: false,
      body: {
        tenant_data: { name: companyName },
        user_data: { email, password, role: 'admin' },
      },
    }),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', auth: false, body: { email, password } }),
  listDocuments: () => request('/documents/'),
  uploadDocument: (file) => {
    const form = new FormData()
    form.append('file', file)
    return request('/documents/upload', { method: 'POST', body: form, isForm: true })
  },
  listUsers: () => request('/users/'),
  inviteUser: (email, role) =>
    request('/users/invite', { method: 'POST', body: { email, password: 'temp1234', role } }),
  deactivateUser: (userId) => request(`/users/${userId}/deactivate`, { method: 'PATCH' }),
  chatQuery: (query) => request('/chat/query', { method: 'POST', body: { query } }),
}
