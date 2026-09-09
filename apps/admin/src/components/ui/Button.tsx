'use client'

import { cn } from '../../lib/cn'

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md'

type ButtonProps = {
  label: string
  onClick?: () => void
  type?: 'button' | 'submit'
  variant?: ButtonVariant
  size?: ButtonSize
  disabled?: boolean
  loading?: boolean
  fullWidth?: boolean
}

const byVariant: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-surface hover:opacity-90',
  secondary: 'bg-surface-muted text-ink hover:bg-line',
  outline: 'border border-line bg-surface text-ink hover:bg-surface-muted',
  ghost: 'text-muted hover:text-ink hover:bg-surface-muted',
  danger: 'bg-danger text-white hover:opacity-90',
}

const bySize: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2.5 text-sm',
}

export function Button({
  label,
  onClick,
  type = 'button',
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
}: ButtonProps): React.JSX.Element {
  const isBlocked = disabled || loading

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isBlocked}
      aria-busy={loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition',
        byVariant[variant],
        bySize[size],
        fullWidth && 'w-full',
        isBlocked && 'cursor-not-allowed opacity-50',
      )}
    >
      {loading ? (
        <span
          aria-hidden
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : null}
      {label}
    </button>
  )
}
