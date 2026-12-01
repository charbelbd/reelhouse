import { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

const ToastContext = createContext(() => {})
const ICONS = { ok: CheckCircle2, success: CheckCircle2, error: AlertCircle, info: Info }

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const toast = useCallback((text, type = 'ok') => {
    const id = Math.random()
    setToasts((t) => [...t.slice(-3), { id, text, type }])
    setTimeout(() => dismiss(id), type === 'error' ? 6000 : 3600)
  }, [dismiss])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toasts.map((t) => {
          const Icon = ICONS[t.type] || CheckCircle2
          return (
            <div key={t.id} className={`toast toast--${t.type === 'ok' ? 'success' : t.type}`}>
              <Icon size={18} className="toast__icon" aria-hidden />
              <span className="toast__text">{t.text}</span>
              <button className="btn btn--ghost btn--icon btn--sm" onClick={() => dismiss(t.id)} aria-label="Dismiss"><X size={16} /></button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
