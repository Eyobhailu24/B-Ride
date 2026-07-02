'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { apiRequest, saveAuth } from '../../lib/api'
import { verifyAdminOtp } from '../../lib/auth'

export default function LoginPage(): React.JSX.Element {
  const router = useRouter()
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [phoneDigits, setPhoneDigits] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const phone = `+251${phoneDigits}`

  const sendOtp = async (): Promise<void> => {
    setError(null)

    if (!/^[0-9]{9}$/.test(phoneDigits)) {
      setError('Enter a valid 9-digit phone number')
      return
    }

    try {
      setLoading(true)
      await apiRequest('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      })
      setStep('otp')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Failed to send OTP')
    } finally {
      setLoading(false)
    }
  }

  const verifyOtp = async (): Promise<void> => {
    setError(null)

    try {
      setLoading(true)
      const response = await verifyAdminOtp(phone, code)
      saveAuth(response.accessToken, response.refreshToken, response.user)
      router.push('/dashboard')
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : 'Failed to verify OTP')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
        <h1 className="text-2xl font-bold">Admin login</h1>
        <p className="mt-2 text-sm text-slate-400">Sign in with an admin phone number</p>

        {step === 'phone' ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-lg font-semibold">+251</span>
              <input
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"
                placeholder="911234567"
                value={phoneDigits}
                onChange={(event) => { setPhoneDigits(event.target.value) }}
              />
            </div>
            <button
              type="button"
              className="w-full rounded-xl bg-emerald-600 px-4 py-3 font-semibold hover:bg-emerald-500 disabled:opacity-50"
              disabled={loading}
              onClick={() => { void sendOtp() }}
            >
              {loading ? 'Sending...' : 'Send OTP'}
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <input
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-center text-2xl tracking-[0.5em]"
              placeholder="123456"
              value={code}
              onChange={(event) => { setCode(event.target.value) }}
            />
            <button
              type="button"
              className="w-full rounded-xl bg-emerald-600 px-4 py-3 font-semibold hover:bg-emerald-500 disabled:opacity-50"
              disabled={loading}
              onClick={() => { void verifyOtp() }}
            >
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>
          </div>
        )}

        {error ? <p className="mt-4 text-sm text-red-400">{error}</p> : null}
      </div>
    </div>
  )
}
