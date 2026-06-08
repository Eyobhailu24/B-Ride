import 'dotenv/config'
import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { createServer } from 'http'
import { Server as SocketServer } from 'socket.io'

const app = new Hono()

app.get('/health', (c) => c.json({ status: 'ok' }))

const httpServer = createServer(serve({ fetch: app.fetch }))
const io = new SocketServer(httpServer, {
  cors: { origin: '*' },
  transports: ['websocket', 'polling'],
})

io.on('connection', () => {
  // Socket handlers will be added later
})

const port = Number(process.env.PORT ?? 3000)
httpServer.listen(port, () => {
  console.log(`[backend] listening on http://localhost:${port}`)
})
