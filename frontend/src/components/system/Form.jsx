import { Children, cloneElement, isValidElement, useId, useState } from 'react'
import { AlertCircle, Search, X } from 'lucide-react'

function messageFor(el, label) {
  const v = el.validity
  const name = (label || 'This field').replace(/\s*\*$/, '')
  if (v.valueMissing) return el.type === 'file' ? 'Please choose a file.' : `${name} is required.`
  if (v.typeMismatch && el.type === 'email') return 'Enter an email address like name@example.com.'
  if (v.typeMismatch && el.type === 'url') return 'Enter a full web address starting with https://'
  if (v.tooShort) return `Use at least ${el.minLength} characters (you have ${el.value.length}).`
  if (v.tooLong) return `Keep it under ${el.maxLength} characters.`
  if (v.rangeUnderflow) return `The smallest allowed value is ${el.min}.`
  if (v.rangeOverflow) return `The largest allowed value is ${el.max}.`
  if (v.patternMismatch) return el.title || 'Check the format.'
  if (v.badInput) return 'Enter a valid value.'
  return el.validationMessage
}

export function Field({ label, error, hint, required, optional, className = '', children }) {
  const id = useId()
  const [local, setLocal] = useState('')
  const shown = error || local
  const child = Children.only(children)
  const describedBy = [hint && `${id}-hint`, shown && `${id}-err`].filter(Boolean).join(' ') || undefined
  const control = isValidElement(child)
    ? cloneElement(child, {
        id: child.props.id || id,
        required: required || child.props.required,
        'aria-invalid': shown ? true : undefined,
        'aria-describedby': describedBy,
        onBlur: (e) => { child.props.onBlur?.(e); if (e.target.willValidate && e.target.value !== '') setLocal(e.target.checkValidity() ? '' : messageFor(e.target, label)) },
        onInput: (e) => { child.props.onInput?.(e); if (local && e.target.checkValidity()) setLocal('') },
        onInvalid: (e) => { child.props.onInvalid?.(e); e.preventDefault(); setLocal(messageFor(e.target, label)) },
      })
    : child
  return (
    <div className={`field ${className}`}>
      {label && (
        <label className="label" htmlFor={child.props.id || id}>
          {label}{required && <span className="req" aria-hidden>*</span>}{optional && <span className="opt">(optional)</span>}
        </label>
      )}
      {control}
      {hint && !shown && <span className="help" id={`${id}-hint`}>{hint}</span>}
      {shown && <span className="field-error" id={`${id}-err`} role="alert"><AlertCircle size={14} aria-hidden />{shown}</span>}
    </div>
  )
}

export const Input = (props) => <input className="input" {...props} />
export const Textarea = (props) => <textarea className="textarea" {...props} />
export function Select({ children, className = '', ...props }) {
  return <select className={`select ${className}`} {...props}>{children}</select>
}

export function Checkbox({ label, description, ...props }) {
  return (
    <label className="check">
      <input type="checkbox" {...props} />
      <span className="check__text">{label}{description && <small>{description}</small>}</span>
    </label>
  )
}

export function Radio({ label, description, ...props }) {
  return (
    <label className="check">
      <input type="radio" {...props} />
      <span className="check__text">{label}{description && <small>{description}</small>}</span>
    </label>
  )
}

export function Switch({ label, description, ...props }) {
  return (
    <label className="switch">
      <span className="check__text"><strong>{label}</strong>{description && <small>{description}</small>}</span>
      <input type="checkbox" role="switch" {...props} />
    </label>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search', label, className = '', ...rest }) {
  return (
    <div className={`input-group ${className}`} role="search">
      <Search size={16} aria-hidden />
      <input className="input" type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label || placeholder} {...rest} />
      {value && (
        <span className="input-group__end">
          <button type="button" className="btn btn--ghost btn--icon btn--sm" onClick={() => onChange('')} aria-label="Clear search"><X size={14} /></button>
        </span>
      )}
    </div>
  )
}
