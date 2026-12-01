import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, MoreHorizontal, Trash2, X } from 'lucide-react'
import { Button } from './Button'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function useFocusTrap(ref, onClose) {
  useEffect(() => {
    const previous = document.activeElement
    const node = ref.current
    const first = node?.querySelector('[autofocus]') || node?.querySelector(FOCUSABLE)
    first?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose?.() }
      if (e.key !== 'Tab' || !node) return
      const items = [...node.querySelectorAll(FOCUSABLE)]
      if (!items.length) return
      const a = items[0], z = items[items.length - 1]
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus?.()
    }
  }, [])
}

export function Modal({ title, description, size = 'md', onClose, footer, children, icon }) {
  const ref = useRef(null)
  const id = useId()
  useFocusTrap(ref, onClose)
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div ref={ref} className={`modal modal--${size}`} role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} aria-describedby={description ? `${id}-d` : undefined}>
        <div className="modal__header">
          <div>
            {icon}
            <h2 className="modal__title" id={`${id}-t`}>{title}</h2>
            {description && <p className="modal__desc" id={`${id}-d`}>{description}</p>}
          </div>
          {onClose && <Button variant="ghost" icon={X} aria-label="Close" onClick={onClose} />}
        </div>
        {children && <div className="modal__body">{children}</div>}
        {footer && <div className="modal__footer">{footer}</div>}
      </div>
    </div>,
    document.body
  )
}

export function Drawer({ open, onClose, label, className = '', children }) {
  const ref = useRef(null)
  if (!open) return null
  return createPortal(<DrawerInner ref_={ref} onClose={onClose} label={label} className={className}>{children}</DrawerInner>, document.body)
}
function DrawerInner({ ref_, onClose, label, className, children }) {
  useFocusTrap(ref_, onClose)
  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <nav ref={ref_} className={`drawer ${className}`} aria-label={label}>{children}</nav>
    </>
  )
}

const ConfirmContext = createContext(async () => false)

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null)
  const confirm = useCallback((opts) => new Promise((resolve) => setState({ ...opts, resolve })), [])
  const close = (answer) => { state?.resolve(answer); setState(null) }
  const danger = state?.tone === 'danger'
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <Modal
          size="sm"
          title={state.title}
          description={state.message}
          onClose={() => close(false)}
          icon={<span className={`confirm__icon ${danger ? 'confirm__icon--danger' : ''}`}>{danger ? <Trash2 size={20} /> : <AlertTriangle size={20} />}</span>}
          footer={<>
            <Button variant="outline" onClick={() => close(false)} autoFocus>{state.cancelLabel || 'Cancel'}</Button>
            <Button variant={danger ? 'danger' : 'primary'} onClick={() => close(true)}>{state.confirmLabel || 'Confirm'}</Button>
          </>}
        />
      )}
    </ConfirmContext.Provider>
  )
}
export const useConfirm = () => useContext(ConfirmContext)

export function Menu({ items, label = 'More actions', trigger, align = 'right', header, up }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef(null)
  const id = useId()
  const navigate = useNavigate()
  useEffect(() => {
    if (!open) return
    const onDown = (e) => !wrap.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => {
      const list = [...(wrap.current?.querySelectorAll('[role="menuitem"],[role="menuitemradio"]') || [])]
      const i = list.indexOf(document.activeElement)
      if (e.key === 'Escape') { setOpen(false); wrap.current?.querySelector('[aria-haspopup]')?.focus() }
      if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length]?.focus() }
      if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length]?.focus() }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    setTimeout(() => wrap.current?.querySelector('[role^="menuitem"]')?.focus(), 0)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const triggerEl = trigger
    ? { ...trigger, props: { ...trigger.props, onClick: () => setOpen((o) => !o), 'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-controls': id } }
    : <Button variant="ghost" icon={MoreHorizontal} aria-label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} size="sm" />

  return (
    <div className="menu-wrap" ref={wrap}>
      {triggerEl}
      {open && (
        <div className={`menu ${align === 'left' ? 'menu--left' : ''} ${up ? 'menu--up' : ''}`} role="menu" id={id} aria-label={label}>
          {header && <div className="menu__head">{header}</div>}
          {items.filter(Boolean).map((it, i) => {
            if (it === 'sep') return <div key={i} className="menu__sep" role="separator" />
            if (it.heading) return <div key={i} className="menu__label">{it.heading}</div>
            const Icon = it.icon
            const cls = `menu__item ${it.danger ? 'menu__item--danger' : ''}`
            const content = <>{Icon && <Icon size={16} aria-hidden />}{it.label}</>
            const role = it.checked !== undefined ? 'menuitemradio' : 'menuitem'
            const done = () => setOpen(false)
            if (it.to) return <a key={i} href={it.to} role={role} className={cls} tabIndex={-1} onClick={(e) => { e.preventDefault(); done(); navigate(it.to) }}>{content}</a>
            return <button key={i} type="button" role={role} aria-checked={it.checked} className={cls} tabIndex={-1} disabled={it.disabled} onClick={() => { done(); it.onClick?.() }}>{content}</button>
          })}
        </div>
      )}
    </div>
  )
}
