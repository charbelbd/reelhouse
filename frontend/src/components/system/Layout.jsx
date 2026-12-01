import { Fragment, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useTitle } from '../../lib/hooks'

export function Breadcrumbs({ items }) {
  if (!items?.length) return null
  return (
    <nav aria-label="Breadcrumb">
      <ol className="breadcrumbs">
        {items.map((it, i) => (
          <li key={i}>{it.to && i < items.length - 1 ? <Link to={it.to}>{it.label}</Link> : <span aria-current={i === items.length - 1 ? 'page' : undefined}>{it.label}</span>}</li>
        ))}
      </ol>
    </nav>
  )
}

export function PageHeader({ title, description, actions, breadcrumbs, docTitle }) {
  useTitle(docTitle ?? (typeof title === 'string' ? title : undefined))
  return (
    <header className="page-header">
      <div className="page-header__text">
        <Breadcrumbs items={breadcrumbs} />
        <h1 className="page-header__title">{title}</h1>
        {description && <p className="page-header__desc">{description}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  )
}

export function Card({ title, subtitle, actions, footer, flush, className = '', children, as: Tag = 'section', ...rest }) {
  return (
    <Tag className={`card ${className}`} {...rest}>
      {(title || actions) && (
        <div className="card__header">
          <div>{title && <h2 className="card__title">{title}</h2>}{subtitle && <p className="card__sub">{subtitle}</p>}</div>
          {actions}
        </div>
      )}
      <div className={flush ? 'card__body card__body--flush' : 'card__body'}>{children}</div>
      {footer && <div className="card__footer">{footer}</div>}
    </Tag>
  )
}

export function Tabs({ items, value, onChange, label = 'Sections' }) {
  const onKey = (e, i) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    const next = items[(i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length]
    onChange(next.value)
    setTimeout(() => document.getElementById(`tab-${next.value}`)?.focus(), 0)
  }
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {items.map((t, i) => {
        const Icon = t.icon
        const selected = t.value === value
        return (
          <button key={t.value} id={`tab-${t.value}`} type="button" role="tab" className="tab" aria-selected={selected} tabIndex={selected ? 0 : -1} onClick={() => onChange(t.value)} onKeyDown={(e) => onKey(e, i)}>
            {Icon && <Icon size={16} aria-hidden />}{t.label}{t.count != null && <span className="count">{t.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

export function Pagination({ data, onPage, center }) {
  if (!data || data.last_page <= 1) return null
  const cur = data.current_page, last = data.last_page
  const pages = [...new Set([1, cur - 1, cur, cur + 1, last].filter((p) => p >= 1 && p <= last))].sort((a, b) => a - b)
  return (
    <nav className={`pagination ${center ? 'pagination--center' : ''}`} aria-label="Pagination">
      <button className="btn btn--ghost btn--sm" disabled={cur <= 1} onClick={() => onPage(cur - 1)}><ChevronLeft size={14} aria-hidden />Previous</button>
      <div className="pagination__pages">
        {pages.map((p, i) => (
          <Fragment key={p}>
            {i > 0 && p - pages[i - 1] > 1 && <span className="subtle" aria-hidden>…</span>}
            <button className="page-btn" aria-current={p === cur ? 'page' : undefined} aria-label={`Page ${p}`} onClick={() => onPage(p)}>{p}</button>
          </Fragment>
        ))}
      </div>
      <button className="btn btn--ghost btn--sm" disabled={cur >= last} onClick={() => onPage(cur + 1)}>Next<ChevronRight size={14} aria-hidden /></button>
    </nav>
  )
}

export function Accordion({ items, defaultOpen = 0 }) {
  const [open, setOpen] = useState(defaultOpen)
  const base = useId()
  return (
    <div className="accordion">
      {items.map((it, i) => (
        <div key={i} className="accordion__item">
          <h3><button type="button" className="accordion__trigger" id={`${base}-t${i}`} aria-expanded={open === i} aria-controls={`${base}-p${i}`} onClick={() => setOpen(open === i ? -1 : i)}>{it.title}<ChevronDown size={18} aria-hidden /></button></h3>
          {open === i && <div className="accordion__panel" role="region" id={`${base}-p${i}`} aria-labelledby={`${base}-t${i}`}>{it.content}</div>}
        </div>
      ))}
    </div>
  )
}
