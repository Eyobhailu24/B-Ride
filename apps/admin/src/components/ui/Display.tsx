import { cn } from '../../lib/cn'

export function Card({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}): React.JSX.Element {
  return (
    <div className={cn('rounded-2xl border border-line bg-surface p-5', className)}>
      {children}
    </div>
  )
}

type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

const byTone: Record<BadgeTone, string> = {
  neutral: 'bg-surface-muted text-muted',
  success: 'bg-brand-soft text-brand',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
}

export function Badge({
  label,
  tone = 'neutral',
}: {
  label: string
  tone?: BadgeTone
}): React.JSX.Element {
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize',
        byTone[tone],
      )}
    >
      {label}
    </span>
  )
}

export function Skeleton({ className }: { className?: string }): React.JSX.Element {
  return <div className={cn('animate-pulse rounded-lg bg-surface-muted', className)} />
}

export function EmptyState({
  title,
  description,
}: {
  title: string
  description?: string
}): React.JSX.Element {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
      <p className="text-base font-semibold">{title}</p>
      {description ? <p className="text-sm text-muted">{description}</p> : null}
    </div>
  )
}

export function ErrorNotice({ message }: { message: string | null }): React.JSX.Element | null {
  if (!message) {
    return null
  }

  return (
    <div
      role="alert"
      className="mb-4 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger"
    >
      {message}
    </div>
  )
}

export function Table({
  headers,
  children,
}: {
  headers: string[]
  children: React.ReactNode
}): React.JSX.Element {
  return (
    /* Wide tables scroll inside their own container so the page never
       scrolls horizontally. */
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-line">
            {headers.map((header) => (
              <th
                key={header}
                scope="col"
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
