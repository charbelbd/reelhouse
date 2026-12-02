import { useState } from 'react'
import { Star } from 'lucide-react'

export function Stars({ value = 0, big }) {
  return (
    <span className={`stars ${big ? 'stars--lg' : ''}`} role="img" aria-label={`${Number(value).toFixed(1).replace('.0', '')} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={n <= Math.round(value) ? '' : 'off'} fill="currentColor" strokeWidth={0} aria-hidden />)}
    </span>
  )
}

export function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0)
  return (
    <span className="star-input" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          type="button"
          key={n}
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          className={n <= (hover || value) ? 'on' : ''}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(n)}
        ><Star fill="currentColor" strokeWidth={0} aria-hidden /></button>
      ))}
    </span>
  )
}
