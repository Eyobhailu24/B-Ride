'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Button, Card, ErrorNotice, Input } from '../../components/ui'
import { ApiError, getAccessToken, saveAuth } from '../../lib/api'
import { requestAdminOtp, verifyAdminOtp } from '../../lib/auth'

const RESEND_SECONDS = 30

export default function LoginPage(): React.JSX.Element {
  const router = useRouter()
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [phoneDigits, setPhoneDigits] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(0)

  const phone = `+251${phoneDigits}`

  // Already signed in: skip the form entirely. The old page had no such
  // guard, so an authenticated admin could land back on the login screen.
  useEffect(() => {
    if (getAccessToken()) {
      router.replace('/dashboard')
    }
  }, [router])

  useEffect(() => {
    if (secondsLeft <= 0) {
      return
    }

    const timer = setTimeout(() => { setSecondsLeft((value) => value - 1) }, 1000)
    return () => { clearTimeout(timer) }
  }, [secondsLeft])

  const sendOtp = async (): Promise<void> => {
    setError(null)

    if (!/^[0-9]{9}$/.test(phoneDigits)) {
      setError('Enter a valid 9-digit phone number')
      return
    }

    try {
      setLoading(true)
      await requestAdminOtp(phone)
      setStep('otp')
      setSecondsLeft(RESEND_SECONDS)
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 404) {
        setError('No account found for this number')
        return
      }

      if (requestError instanceof ApiError && requestError.status === 429) {
        setError('Too many code requests. Try again later.')
        return
      }

      setError(requestError instanceof Error ? requestError.message : 'Failed to send OTP')
    } finally {
      setLoading(false)
    }
  }

  const verifyOtp = async (): Promise<void> => {
    setError(null)

    if (!/^[0-9]{6}$/.test(code)) {
      setError('Enter the 6-digit code')
      return
    }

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
      <Card className="w-full max-w-md p-8">
        <div className="mb-6 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink text-sm font-black text-surface">
            B
          </span>
          <div>
            <h1 className="text-lg font-bold">Admin</h1>
            <p className="text-sm text-muted">Sign in with an admin phone number</p>
          </div>
        </div>

        <ErrorNotice message={error} />

        {/* A real form element so Enter submits, which the previous version
            did not support. */}
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void (step === 'phone' ? sendOtp() : verifyOtp())
          }}
          className="flex flex-col gap-4"
        >
          {step === 'phone' ? (
            <Input
              label="Phone number"
              prefix="+251"
              value={phoneDigits}
              onChange={(value) => { setPhoneDigits(value.replace(/[^0-9]/g, '')) }}
              placeholder="911234567"
              inputMode="numeric"
              maxLength={9}
              autoFocus
            />
          ) : (
            <Input
              label="Verification code"
              value={code}
              onChange={(value) => { setCode(value.replace(/[^0-9]/g, '')) }}
              placeholder="123456"
              inputMode="numeric"
              maxLength={6}
              className="text-center text-xl tracking-[0.4em]"
              autoFocus
            />
          )}

          <Button
            type="submit"
            label={step === 'phone' ? 'Send code' : 'Verify'}
            loading={loading}
            fullWidth
          />
        </form>

        {step === 'otp' ? (
          <div className="mt-4 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => { setStep('phone'); setCode(''); setError(null) }}
              className="font-medium text-muted underline"
            >
              Change number
            </button>

            {secondsLeft > 0 ? (
              <span className="text-muted">Resend in {secondsLeft}s</span>
            ) : (
              <button
                type="button"
                onClick={() => { void sendOtp() }}
                className="font-medium underline"
              >
                Resend code
              </button>
            )}
          </div>
        ) : null}
      </Card>
    </div>
  )
}
