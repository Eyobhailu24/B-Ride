import { createHmac, timingSafeEqual } from 'crypto'

type ChapaInitResponse = {
  message: string
  status: string
  data: {
    checkout_url: string
  }
}

type ChapaInitInput = {
  amount: number
  txRef: string
  phone: string
  tripId: string
}

function getChapaSecretKey(): string {
  const key = process.env.CHAPA_SECRET_KEY

  if (!key) {
    throw new Error('[chapa] CHAPA_SECRET_KEY is not set')
  }

  return key
}

export function generateTxRef(tripId: string): string {
  return `trip-${tripId}-${Date.now()}`
}

export async function initializePayment(input: ChapaInitInput): Promise<string> {
  const callbackUrl = process.env.CHAPA_CALLBACK_URL ?? 'http://localhost:3000/payments/webhook'
  const returnUrl = process.env.CHAPA_RETURN_URL ?? 'http://localhost:3001/dashboard'

  const res = await fetch('https://api.chapa.co/v1/transaction/initialize', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${getChapaSecretKey()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: input.amount.toFixed(2),
      currency: 'ETB',
      email: `${input.phone.replace('+', '')}@bishoftu.ride`,
      first_name: 'Bishoftu',
      last_name: 'Rider',
      phone_number: input.phone,
      tx_ref: input.txRef,
      callback_url: callbackUrl,
      return_url: returnUrl,
      customization: {
        title: 'Bishoftu Ride',
        description: `Trip payment ${input.tripId}`,
      },
    }),
  })

  if (!res.ok) {
    throw new Error(`[chapa:initializePayment] Chapa error: ${res.status}`)
  }

  const data = (await res.json()) as ChapaInitResponse

  if (data.status !== 'success' || !data.data.checkout_url) {
    throw new Error('[chapa:initializePayment] Invalid Chapa response')
  }

  return data.data.checkout_url
}

export function verifyWebhookSignature(rawBody: string, signature: string | undefined): boolean {
  const secret = process.env.CHAPA_WEBHOOK_SECRET

  if (!secret || !signature) {
    return false
  }

  const expected = createHmac('sha256', secret).update(rawBody).digest('hex')

  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  } catch {
    return expected === signature
  }
}

export type ChapaWebhookPayload = {
  event?: string
  tx_ref: string
  status: string
  amount?: string
  currency?: string
}
