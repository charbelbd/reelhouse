import axios from 'axios'

export const TOKEN_KEY = 'reelhouse_token'

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
}
export function setToken(token) {
  try { token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY) } catch {  }
}

function withToken(instance) {
  instance.interceptors.request.use((config) => {
    const token = getToken()
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  })
  return instance
}

export const api = withToken(axios.create({ baseURL: '/api', headers: { Accept: 'application/json' } }))
export const chatApi = withToken(axios.create({ baseURL: '/chat-api', headers: { Accept: 'application/json' } }))

export function errorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const status = error?.response?.status
  const data = error?.response?.data
  if (!error?.response) {
    if (error?.code === 'ECONNABORTED') return 'That took too long. Check your connection and try again.'
    return 'We can\'t reach Reelhouse right now. Check your connection and try again.'
  }
  if (status >= 500) return 'Something went wrong on our side. Please try again in a moment.'
  if (status === 401) return 'Your session has ended. Please log in again.'
  if (status === 403) return data?.message && data.message.length < 140 && !/exception|sql/i.test(data.message) ? data.message : 'You don\'t have permission to do that.'
  if (status === 404) return 'We couldn\'t find that. It may have been removed.'
  if (status === 413) return 'That file is too large.'
  if (status === 429) return 'Too many attempts. Please wait a minute and try again.'
  if (data?.errors) return Object.values(data.errors).flat()[0]
  if (data?.message && data.message.length < 160 && !/exception|sqlstate|stack/i.test(data.message)) return data.message
  return fallback
}

export function fieldErrors(error) {
  const errors = error?.response?.data?.errors || {}
  return Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, v[0]]))
}

export async function download(url, filename) {
  const res = await api.get(url, { responseType: 'blob' })
  const href = URL.createObjectURL(res.data)
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(href), 1000)
}
