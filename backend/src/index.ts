import 'dotenv/config'
import { getRequestListener } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { createServer } from 'http'
import { Server as SocketServer } from 'socket.io'
import { adminRoutes } from './routes/admin.js'
import { authRoutes } from './routes/auth.js'
import { driverRoutes } from './routes/drivers.js'
import { paymentRoutes } from './routes/payments.js'
import { tripRoutes } from './routes/trips.js'
import { userRoutes } from './routes/users.js'
import { setIo } from './lib/io.js'
import { registerSocketHandlers } from './sockets/handlers.js'
import { seedFareConfigIfMissing } from './services/fare-config.js'

const app = new Hono()

app.use('*', cors())

app.get('/health', (c) => c.json({ status: 'ok' }))

app.route('/auth', authRoutes)
app.route('/trips', tripRoutes)
app.route('/users', userRoutes)
app.route('/drivers', driverRoutes)
app.route('/payments', paymentRoutes)
app.route('/admin', adminRoutes)

const httpServer = createServer(getRequestListener(app.fetch))
const io = new SocketServer(httpServer, {
  cors: { origin: '*' },
  transports: ['websocket', 'polling'],
})

setIo(io)
registerSocketHandlers(io)

void seedFareConfigIfMissing().catch((error: unknown) => {
  console.error('[backend:seedFareConfig]', error)
})

const port = Number(process.env.PORT ?? 3000)
httpServer.listen(port, () => {
  console.log(`[backend] listening on http://localhost:${port}`)
})
