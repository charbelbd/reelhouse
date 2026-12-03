import { useCallback, useEffect, useRef, useState } from 'react'
import { api, errorMessage } from './api'

export function useApi(url, params) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(!!url)
  const [error, setError] = useState(null)
  const key = url + JSON.stringify(params || {})
  const activeKey = useRef(key)
  const requestId = useRef(0)
  activeKey.current = key

  const load = useCallback(async () => {
    if (!url || activeKey.current !== key) return
    const id = ++requestId.current
    setLoading(true)
    setError(null)
    try {
      const res = await api.get(url, { params })
      if (id === requestId.current && activeKey.current === key) setData(res.data)
    } catch (e) {
      if (id === requestId.current && activeKey.current === key) setError(errorMessage(e))
    } finally {
      if (id === requestId.current && activeKey.current === key) setLoading(false)
    }
  }, [key])

  useEffect(() => {
    load()
    return () => { requestId.current += 1 }
  }, [load])

  return { data, setData, loading, error, reload: load }
}

export function useDimmed(on = true) {
  useEffect(() => {
    if (!on) return
    document.documentElement.setAttribute('data-room', 'screen')
    return () => document.documentElement.removeAttribute('data-room')
  }, [on])
}

export function useTick(ms = 1000) {
  const [, setN] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setN((n) => n + 1), ms)
    return () => clearInterval(id)
  }, [ms])
}

export function useTitle(title) {
  useEffect(() => { document.title = title ? `${title} – Reelhouse` : 'Reelhouse' }, [title])
}

export function useLocation() {
  const [pos, setPos] = useState(null)
  const [error, setError] = useState(null)
  const asked = useRef(false)

  const ask = useCallback(() => {
    if (asked.current) return
    asked.current = true
    if (!navigator.geolocation) { setError('Your browser does not support location.'); return }
    navigator.geolocation.getCurrentPosition(
      (p) => setPos({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => {
        setError('Location blocked, showing Beirut instead.')
        setPos({ lat: 33.8938, lon: 35.5018, fallback: true })
      },
      { timeout: 8000 }
    )
  }, [])

  return { pos, error, ask }
}
