import { forwardRef } from 'react'
import { Link } from 'react-router-dom'

export const Button = forwardRef(function Button(
  { variant = 'outline', size = 'md', loading = false, icon: Icon, iconRight: IconRight, block, to, href, className = '', children, disabled, type = 'button', ...rest },
  ref
) {
  const cls = ['btn', `btn--${variant}`, size !== 'md' && `btn--${size}`, block && 'btn--block', !children && 'btn--icon', className].filter(Boolean).join(' ')
  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 18 : 16
  const inner = <>{Icon && <Icon size={iconSize} aria-hidden />}{children}{IconRight && <IconRight size={iconSize} aria-hidden />}</>
  if (to) return <Link ref={ref} to={to} className={cls} {...rest}>{inner}</Link>
  if (href) return <a ref={ref} href={href} className={cls} {...rest}>{inner}</a>
  return (
    <button ref={ref} type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {inner}
    </button>
  )
})

export const IconButton = forwardRef(function IconButton({ label, icon, variant = 'ghost', size = 'md', tip = true, ...rest }, ref) {
  return <Button ref={ref} variant={variant} size={size} icon={icon} aria-label={label} data-tip={tip ? label : undefined} {...rest} />
})
