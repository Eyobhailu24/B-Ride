import { and, eq } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../db/index.js'
import { payments, trips, users } from '../db/schema.js'
import { mapTripRow } from '../lib/trip-mapper.js'
import { authMiddleware, type AuthVariables } from '../middleware/auth.js'
import { requireRole } from '../middleware/role.js'
import { parseJsonBody } from '../middleware/validate.js'
import {
  generateTxRef,
  initializePayment,
  verifyWebhookSignature,
  type ChapaWebhookPayload,
} from '../services/chapa.js'

const initPaymentSchema = z.object({
  tripId: z.string().uuid(),
})

export const paymentRoutes = new Hono<{ Variables: AuthVariables }>()

paymentRoutes.post('/init', authMiddleware, requireRole('rider'), async (c) => {
  try {
    const parsed = await parseJsonBody(c, initPaymentSchema)

    if ('error' in parsed) {
      return parsed.error
    }

    const riderId = c.get('userId')
    const { tripId } = parsed.data

    const [trip] = await db
      .select()
      .from(trips)
      .where(and(eq(trips.id, tripId), eq(trips.riderId, riderId)))
      .limit(1)

    if (!trip) {
      return c.json({ message: 'Trip not found' }, 404)
    }

    if (trip.paymentStatus === 'paid') {
      return c.json({ message: 'Trip is already paid' }, 400)
    }

    if (trip.paymentMethod === 'cash') {
      return c.json({ message: 'Cash trips do not require online payment' }, 400)
    }

    if (!trip.fare) {
      return c.json({ message: 'Trip fare is not available' }, 400)
    }

    const [rider] = await db
      .select({ phone: users.phone })
      .from(users)
      .where(eq(users.id, riderId))
      .limit(1)

    if (!rider) {
      return c.json({ message: 'Rider not found' }, 404)
    }

    const txRef = generateTxRef(tripId)
    const amount = Number(trip.fare)

    await db.insert(payments).values({
      tripId,
      amount: amount.toFixed(2),
      currency: 'ETB',
      provider: 'chapa',
      txRef,
      status: 'pending',
    })

    await db
      .update(trips)
      .set({ chapaRef: txRef })
      .where(eq(trips.id, tripId))

    const checkoutUrl = await initializePayment({
      amount,
      txRef,
      phone: rider.phone,
      tripId,
    })

    return c.json({ checkoutUrl, txRef })
  } catch (error) {
    console.error('[routes:payments:init]', error)

    if (error instanceof Error && error.message.includes('CHAPA_SECRET_KEY')) {
      return c.json({ message: 'Payment provider is not configured' }, 503)
    }

    return c.json({ message: 'Failed to initialize payment' }, 500)
  }
})

paymentRoutes.post('/webhook', async (c) => {
  try {
    const rawBody = await c.req.text()
    const signature = c.req.header('Chapa-Signature')
      ?? c.req.header('x-chapa-signature')

    if (!verifyWebhookSignature(rawBody, signature)) {
      return c.json({ message: 'Invalid signature' }, 401)
    }

    const payload = JSON.parse(rawBody) as ChapaWebhookPayload

    if (!payload.tx_ref) {
      return c.json({ message: 'Missing tx_ref' }, 400)
    }

    const [payment] = await db
      .select()
      .from(payments)
      .where(eq(payments.txRef, payload.tx_ref))
      .limit(1)

    if (!payment) {
      return c.json({ message: 'Payment not found' }, 404)
    }

    const isSuccess = payload.status === 'success'
      || payload.event === 'charge.success'

    if (!isSuccess) {
      await db
        .update(payments)
        .set({ status: 'failed' })
        .where(eq(payments.id, payment.id))

      return c.json({ received: true })
    }

    await db
      .update(payments)
      .set({ status: 'success' })
      .where(eq(payments.id, payment.id))

    const [updatedTrip] = await db
      .update(trips)
      .set({ paymentStatus: 'paid' })
      .where(eq(trips.id, payment.tripId))
      .returning()

    if (updatedTrip) {
      console.log('[routes:payments:webhook] Trip paid:', mapTripRow(updatedTrip).id)
    }

    return c.json({ received: true })
  } catch (error) {
    console.error('[routes:payments:webhook]', error)
    return c.json({ message: 'Webhook processing failed' }, 500)
  }
})
