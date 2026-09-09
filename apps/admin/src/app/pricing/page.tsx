'use client'

import { useEffect, useState } from 'react'
import { AppShell } from '../../components/AppShell'
import { Button, Card, ErrorNotice, Input, Skeleton } from '../../components/ui'
import { loadFareConfig, saveFareConfig } from '../../lib/auth'
import type { FareConfig } from '../../types/admin'

/** Form values are strings so a field can be cleared while editing. */
type FormState = {
  baseFare: string
  perKm: string
  minFare: string
  surgeMultiplier: string
  basic: string
  economy: string
  premium: string
}

function toForm(config: FareConfig): FormState {
  return {
    baseFare: String(config.baseFare),
    perKm: String(config.perKm),
    minFare: String(config.minFare),
    surgeMultiplier: String(config.surgeMultiplier),
    basic: String(config.tierMultipliers.basic),
    economy: String(config.tierMultipliers.economy),
    premium: String(config.tierMultipliers.premium),
  }
}

export default function PricingPage(): React.JSX.Element {
  const [form, setForm] = useState<FormState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false

    void (async (): Promise<void> => {
      try {
        const config = await loadFareConfig()

        if (cancelled) {
          return
        }

        setForm(toForm(config))
        setError(null)
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load pricing')
        }
      }
    })()

    return () => { cancelled = true }
  }, [])

  const update = (key: keyof FormState) => (value: string): void => {
    setForm((current) => (current ? { ...current, [key]: value } : current))
  }

  const handleSave = async (): Promise<void> => {
    if (!form) {
      return
    }

    setError(null)
    setNotice(null)

    const numbers = {
      baseFare: Number(form.baseFare),
      perKm: Number(form.perKm),
      minFare: Number(form.minFare),
      surgeMultiplier: Number(form.surgeMultiplier),
      basic: Number(form.basic),
      economy: Number(form.economy),
      premium: Number(form.premium),
    }

    // The API requires every value to be positive; catching it here gives a
    // clearer message than the 400 would.
    const invalid = Object.entries(numbers).find(
      ([, value]) => !Number.isFinite(value) || value <= 0,
    )

    if (invalid) {
      setError(`${invalid[0]} must be a positive number`)
      return
    }

    setSaving(true)

    try {
      const saved = await saveFareConfig({
        baseFare: numbers.baseFare,
        perKm: numbers.perKm,
        minFare: numbers.minFare,
        surgeMultiplier: numbers.surgeMultiplier,
        tierMultipliers: {
          basic: numbers.basic,
          economy: numbers.economy,
          premium: numbers.premium,
        },
      })

      setForm(toForm(saved))
      setNotice('Pricing updated')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Failed to save pricing')
    } finally {
      setSaving(false)
    }
  }

  const sampleFare = form
    ? Math.max(
      Number(form.minFare) || 0,
      Math.round(
        ((Number(form.baseFare) || 0) + 5 * (Number(form.perKm) || 0))
        * (Number(form.surgeMultiplier) || 1)
        * (Number(form.economy) || 1),
      ),
    )
    : 0

  return (
    <AppShell title="Pricing" description="Fare configuration applied to every new quote">
      <ErrorNotice message={error} />

      {notice ? (
        <div className="mb-4 rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand">
          {notice}
        </div>
      ) : null}

      {!form ? (
        <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : (
        <div className="grid max-w-4xl gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="flex flex-col gap-6">
            <Card>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
                Base rates
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Base fare (ETB)" value={form.baseFare} onChange={update('baseFare')} inputMode="decimal" />
                <Input label="Per km (ETB)" value={form.perKm} onChange={update('perKm')} inputMode="decimal" />
                <Input label="Minimum fare (ETB)" value={form.minFare} onChange={update('minFare')} inputMode="decimal" />
                <Input label="Surge multiplier" value={form.surgeMultiplier} onChange={update('surgeMultiplier')} inputMode="decimal" />
              </div>
            </Card>

            <Card>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">
                Tier multipliers
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <Input label="Basic" value={form.basic} onChange={update('basic')} inputMode="decimal" />
                <Input label="Economy" value={form.economy} onChange={update('economy')} inputMode="decimal" />
                <Input label="Premium" value={form.premium} onChange={update('premium')} inputMode="decimal" />
              </div>
            </Card>

            <div>
              <Button label="Save pricing" loading={saving} onClick={() => { void handleSave() }} />
            </div>
          </div>

          <Card className="h-fit">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
              Preview
            </h2>
            <p className="mt-3 text-sm text-muted">A 5 km Economy trip</p>
            <p className="mt-1 text-3xl font-black">{sampleFare} ETB</p>
            <p className="mt-3 text-xs text-muted">
              max(min fare, round((base + km × per km) × surge × tier))
            </p>
          </Card>
        </div>
      )}
    </AppShell>
  )
}
