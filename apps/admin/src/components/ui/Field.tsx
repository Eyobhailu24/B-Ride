'use client'

import { useId } from 'react'
import { cn } from '../../lib/cn'

type InputProps = {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  type?: 'text' | 'tel' | 'number'
  inputMode?: 'text' | 'numeric' | 'tel' | 'decimal'
  maxLength?: number
  autoFocus?: boolean
  prefix?: string
  className?: string
  step?: string
}

export function Input({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  inputMode,
  maxLength,
  autoFocus = false,
  prefix,
  className,
  step,
}: InputProps): React.JSX.Element {
  const id = useId()

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-muted">
        {label}
      </label>

      <div
        className={cn(
          'flex items-center rounded-xl border border-line bg-surface',
          'focus-within:border-ink',
        )}
      >
        {prefix ? (
          <span className="border-r border-line px-3 py-2.5 text-sm font-semibold">
            {prefix}
          </span>
        ) : null}
        <input
          id={id}
          type={type}
          inputMode={inputMode}
          value={value}
          step={step}
          maxLength={maxLength}
          autoFocus={autoFocus}
          placeholder={placeholder}
          onChange={(event) => { onChange(event.target.value) }}
          className={cn('w-full bg-transparent px-3 py-2.5 text-sm outline-none', className)}
        />
      </div>
    </div>
  )
}

type SelectProps<T extends string> = {
  label?: string
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
}

export function Select<T extends string>({
  label,
  value,
  onChange,
  options,
}: SelectProps<T>): React.JSX.Element {
  const id = useId()

  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label htmlFor={id} className="text-sm font-medium text-muted">
          {label}
        </label>
      ) : null}
      <select
        id={id}
        value={value}
        onChange={(event) => { onChange(event.target.value as T) }}
        className="rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none focus:border-ink"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
