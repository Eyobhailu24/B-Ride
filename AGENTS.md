# AGENTS.md — Bishoftu Ride-Hailing App

This file is the single source of truth for any AI agent (Cursor, Claude, Copilot) working
on this codebase. Read it fully before writing or editing any code.

---

## Project overview

A ride-hailing mobile app for Bishoftu (Debre Zeit), Ethiopia. Think Uber but local-first:
Amharic/Oromo support, Telebirr payments via Chapa, and offline-tolerant design for 3G networks.

**Two user roles:**
- **Rider** — books trips by **service tier** (Basic / Economy / Premium), sees nearby drivers on the map, tracks live ride, pays via Telebirr/cash
- **Driver** — registers vehicle, gets **reviewed and tier-assigned by admin**, goes online, receives timed fare offers (accept/decline), navigates trip

**Service tiers (rider-facing ride classes):**
- **Basic** — lowest fare multiplier (e.g. bajaj / standard)
- **Economy** — mid tier (e.g. taxi)
- **Premium** — highest tier (e.g. car / comfort)

Drivers have a **physical vehicle type** (`bajaj` | `taxi` | `car`) and an admin-assigned **service tier** (`basic` | `economy` | `premium`) after vehicle review. Riders book by service tier; matching only offers trips to online drivers in that tier within proximity.

---

## Monorepo structure

```
/
├── apps/
│   ├── mobile/          # React Native (Expo) — rider + driver apps
│   └── admin/           # Next.js — ops dashboard (web)
├── backend/             # Hono API server (Node runtime)
└── AGENTS.md            # ← you are here
```

---

## Tech stack (authoritative — do not suggest replacements)

| Layer | Technology | Notes |
|---|---|---|
| Mobile | React Native + Expo (SDK 51+) | Android-first. iOS secondary. |
| Backend framework | Hono | Running on Node runtime |
| Database | PostgreSQL + PostGIS | Via Drizzle ORM (not Prisma) |
| Cache / real-time state | Redis (ioredis) | Driver locations, sessions, queues |
| Real-time comms | Socket.IO | Mounted on same Hono HTTP server |
| Routing & ETA | OSRM | Self-hosted Docker container |
| Maps display | react-native-maps | Uses Google Maps tiles on Android |
| Payments | Chapa API | ETB only — Telebirr, CBE Birr, cards |
| Push notifications | Firebase Cloud Messaging (FCM) | Via firebase-admin on server |
| OTP / SMS | AfroMessage (primary) | Ethiopian phone numbers (+251). Falls back to terminal log if `AFROMESSAGE_API_KEY` is unset. |
| State management | Zustand | Mobile only |
| Data fetching | React Query (TanStack Query) | Mobile only |
| Styling (mobile) | NativeWind | Tailwind classes in React Native. NativeWind 4.x requires Tailwind **v3** — `apps/mobile` pins `tailwindcss@^3.4`, while `apps/admin` stays on Tailwind v4. |
| Animation (mobile) | react-native-reanimated | UI-thread animations. v4 needs `react-native-worklets`, whose Babel plugin must be **last** in `babel.config.js`. |
| Gestures (mobile) | react-native-gesture-handler | Draggable bottom sheets. Root must be wrapped in `GestureHandlerRootView`. |
| Icons (mobile) | @expo/vector-icons | Ionicons set. Must be a **direct** dependency — pnpm's strict layout hides it when it is only nested inside `expo`. |
| Admin dashboard | Next.js 14 + Tailwind | App Router |
| Language | TypeScript (strict mode) | Everywhere, no plain JS files |
| Runtime | Node.js | Backend. Use `node` with pnpm only |
| Package manager | pnpm (everywhere) | Do not use npm or yarn |

**Never suggest or introduce:** Prisma, Express, Axios (use fetch), Moment.js (use date-fns),
class components, Redux, any non-Expo native modules without justification.

---

## Repository conventions

### TypeScript
- `strict: true` in all `tsconfig.json` files
- No `any` — use `unknown` and narrow, or define a proper type
- Types are defined separately in each app (`backend/src/types/`, `apps/mobile/types/`, `apps/admin/src/types/`)
- Prefer `type` over `interface` unless declaration merging is needed
- Always type function return values explicitly on exported functions

### Naming
- Files: `kebab-case.ts` (e.g. `trip-service.ts`, `use-location.ts`)
- Components: `PascalCase.tsx` (e.g. `RideCard.tsx`)
- Variables/functions: `camelCase`
- Constants: `SCREAMING_SNAKE_CASE`
- Database tables: `snake_case` (enforced by Drizzle schema)
- Socket event names: `noun:verb` format (e.g. `trip:accepted`, `location:update`)

### File structure rules
- One component per file
- Co-locate styles, types, and tests with the component they belong to
- No barrel `index.ts` files that re-export everything — import directly
- Keep files under 250 lines; split if longer

---

## Backend (`/backend`)

### Entry point
```
backend/
├── src/
│   ├── index.ts           # Server bootstrap, Hono + Socket.IO setup
│   ├── routes/
│   │   ├── auth.ts        # OTP request, OTP verify, refresh token
│   │   ├── users.ts       # GET/PATCH profile (all roles)
│   │   ├── trips.ts       # Request, quote, list, get, cancel
│   │   ├── drivers.ts     # Profile, online/offline, nearby, earnings
│   │   ├── payments.ts    # Chapa init, webhook verify
│   │   └── admin.ts       # Stats, driver review + tier assignment
│   ├── db/
│   │   ├── schema.ts      # All Drizzle table definitions
│   │   ├── index.ts       # Drizzle client export
│   │   └── migrations/    # Generated by drizzle-kit
│   ├── services/
│   │   ├── matching.ts    # Find nearest drivers by tier + proximity
│   │   ├── trip-offer.ts  # 60s offer TTL, auto-decline, next-driver dispatch
│   │   ├── osrm.ts        # Route, ETA, distance from OSRM
│   │   ├── chapa.ts       # Payment init and verification
│   │   ├── fcm.ts         # Send push notifications
│   │   ├── sms.ts         # AfroMessage OTP (terminal fallback when key absent)
│   │   └── fare.ts        # Fare calculation with tier multipliers
│   ├── sockets/
│   │   └── handlers.ts    # All Socket.IO event handlers
│   ├── middleware/
│   │   ├── auth.ts        # JWT verification middleware
│   │   └── validate.ts    # Zod request validation
│   └── lib/
│       ├── redis.ts       # ioredis client singleton
│       ├── jwt.ts         # Sign/verify JWT tokens
│       └── constants.ts   # Fare rates, timeouts, config keys
├── .env.example
└── package.json
```

### Server bootstrap pattern
Always set up the server exactly this way — Socket.IO requires a raw HTTP server:

```typescript
// src/index.ts
import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { createServer } from 'http'
import { Server as SocketServer } from 'socket.io'
import { registerSocketHandlers } from './sockets/handlers'

const app = new Hono()

// routes
app.route('/auth', authRoutes)
app.route('/trips', tripRoutes)
app.route('/drivers', driverRoutes)
app.route('/payments', paymentRoutes)

const httpServer = createServer(serve({ fetch: app.fetch }))
const io = new SocketServer(httpServer, {
  cors: { origin: '*' },
  transports: ['websocket', 'polling'],
})

registerSocketHandlers(io)
httpServer.listen(process.env.PORT ?? 3000)
```

### Database (Drizzle + PostgreSQL)

Always define schema in `db/schema.ts`. Never write raw SQL strings in route handlers —
use Drizzle query builder. Run migrations with `pnpm drizzle-kit migrate`.

Core tables (do not rename or restructure without updating this file):

```typescript
// users — both riders and drivers
export const users = pgTable('users', {
  id:        uuid('id').primaryKey().defaultRandom(),
  phone:     varchar('phone', { length: 20 }).notNull().unique(),
  name:      varchar('name', { length: 100 }),
  role:      text('role').notNull().default('rider'), // 'rider' | 'driver' | 'admin'
  fcmToken:  text('fcm_token'),
  createdAt: timestamp('created_at').defaultNow(),
})

// driver_profiles — extra fields for drivers only
export const driverProfiles = pgTable('driver_profiles', {
  id:           uuid('id').primaryKey().defaultRandom(),
  userId:       uuid('user_id').references(() => users.id).notNull(),
  vehicleType:  text('vehicle_type').notNull(), // physical: 'bajaj' | 'taxi' | 'car'
  plateNumber:  varchar('plate_number', { length: 20 }).notNull(),
  vehicleMake:  varchar('vehicle_make', { length: 50 }),
  vehicleModel: varchar('vehicle_model', { length: 50 }),
  vehicleColor: varchar('vehicle_color', { length: 30 }),
  serviceTier:  text('service_tier'), // rider class: 'basic' | 'economy' | 'premium' — set by admin on approval; null until reviewed
  isOnline:     boolean('is_online').default(false),
  isApproved:   boolean('is_approved').default(false),
  rating:       decimal('rating', { precision: 3, scale: 2 }).default('5.0'),
})

// trips
export const trips = pgTable('trips', {
  id:              uuid('id').primaryKey().defaultRandom(),
  riderId:         uuid('rider_id').references(() => users.id).notNull(),
  driverId:        uuid('driver_id').references(() => users.id),
  status:          text('status').notNull().default('requested'),
  // status values: requested | accepted | driver_arrived | in_progress | completed | cancelled
  serviceTier:     text('service_tier').notNull(), // 'basic' | 'economy' | 'premium' — rider-selected
  routePolyline:   text('route_polyline'), // OSRM GeoJSON LineString stored as JSON string
  pickupLat:       decimal('pickup_lat', { precision: 9, scale: 6 }).notNull(),
  pickupLng:       decimal('pickup_lng', { precision: 9, scale: 6 }).notNull(),
  pickupAddress:   text('pickup_address'),
  dropLat:         decimal('drop_lat', { precision: 9, scale: 6 }).notNull(),
  dropLng:         decimal('drop_lng', { precision: 9, scale: 6 }).notNull(),
  dropAddress:     text('drop_address'),
  distanceKm:      decimal('distance_km', { precision: 6, scale: 2 }),
  durationMin:     decimal('duration_min', { precision: 6, scale: 2 }),
  fare:            decimal('fare', { precision: 10, scale: 2 }),
  paymentMethod:   text('payment_method').default('cash'), // 'cash' | 'telebirr' | 'card'
  paymentStatus:   text('payment_status').default('pending'), // 'pending' | 'paid'
  chapaRef:        text('chapa_ref'),
  createdAt:       timestamp('created_at').defaultNow(),
  completedAt:     timestamp('completed_at'),
})

// payments
export const payments = pgTable('payments', {
  id:          uuid('id').primaryKey().defaultRandom(),
  tripId:      uuid('trip_id').references(() => trips.id).notNull(),
  amount:      decimal('amount', { precision: 10, scale: 2 }).notNull(),
  currency:    text('currency').default('ETB'),
  provider:    text('provider').notNull(), // 'chapa'
  txRef:       text('tx_ref').notNull().unique(),
  status:      text('status').default('pending'), // 'pending' | 'success' | 'failed'
  createdAt:   timestamp('created_at').defaultNow(),
})
```

### Redis key conventions

Always use these exact key patterns. Never invent new ones without documenting here.

| Key pattern | TTL | Value | Purpose |
|---|---|---|---|
| `driver:loc:{driverId}` | 30s | `{lat, lng, bearing, updatedAt}` JSON | Live driver position |
| `driver:online` | none | Redis Set of driverIds | Currently online drivers |
| `otp:{phone}` | 300s | 6-digit string | OTP verification |
| `session:{userId}` | 86400s | userId string | Active session |
| `trip:active:{driverId}` | none | tripId string | Driver's current trip |
| `trip:offer:{tripId}` | 60s | `{ driverId, expiresAt }` JSON | Active offer to a driver; TTL = offer timeout |
| `trip:rejected:{tripId}` | 600s | Redis Set of driverIds | Drivers who rejected or timed out on this trip |
| `fare:config` | 3600s | `{baseFare, perKm, surgeMultiplier, tierMultipliers}` JSON | Fare config cache |

### Fare calculation (do not change without updating tests)

```typescript
// src/services/fare.ts
const BASE_FARE_ETB = 20
const PER_KM_ETB    = 15
const MIN_FARE_ETB  = 30

const TIER_MULTIPLIERS = {
  basic: 1.0,
  economy: 1.25,
  premium: 1.6,
} as const

export function calculateFare(
  distanceKm: number,
  serviceTier: 'basic' | 'economy' | 'premium' = 'basic',
  surgeMultiplier = 1.0,
): number {
  const tierMultiplier = TIER_MULTIPLIERS[serviceTier]
  const raw = BASE_FARE_ETB + distanceKm * PER_KM_ETB
  const surged = raw * surgeMultiplier * tierMultiplier
  return Math.max(MIN_FARE_ETB, Math.round(surged))
}
```

### Driver matching and offers

- **Proximity visibility (rider map):** Riders see **online, approved** drivers within `DRIVER_VISIBILITY_RADIUS_KM` (default **5 km**) as map markers. Only drivers matching the rider's selected `serviceTier` are shown.
- **Dispatch matching:** When a trip is requested, find the nearest eligible driver (same `serviceTier`, online, approved, no active trip) within `DRIVER_MATCH_RADIUS_KM` (default **10 km**).
- **Offer timeout:** Each driver offer expires after **`DRIVER_OFFER_TIMEOUT_SECONDS` = 60**. Server stores offer in Redis `trip:offer:{tripId}` with 60s TTL.
- **Accept:** Driver slides to accept → `trip:accept` within 60s → trip assigned.
- **Decline:** Driver taps decline → `trip:reject` → try next nearest driver.
- **No response:** If 60s elapses with no accept/decline, treat as **decline** and offer to the next driver automatically.
- **Exhausted drivers:** If no drivers accept, trip stays `requested` until rider cancels or a driver becomes available (optional: notify rider).

Constants (also in `src/lib/constants.ts`):

```typescript
export const DRIVER_OFFER_TIMEOUT_SECONDS = 60
export const DRIVER_VISIBILITY_RADIUS_KM = 5
export const DRIVER_MATCH_RADIUS_KM = 10
```

### OSRM integration

OSRM runs as a Docker container at `http://osrm:5000` (internal Docker network name).
Never call Google Maps Directions API for routing — always use OSRM.

```typescript
// src/services/osrm.ts
const OSRM_URL = process.env.OSRM_URL ?? 'http://osrm:5000'

export async function getRoute(
  pickup: { lat: number; lng: number },
  dropoff: { lat: number; lng: number }
): Promise<{ distanceKm: number; durationMin: number; polyline: GeoJSON }> {
  const url = `${OSRM_URL}/route/v1/driving/` +
    `${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}` +
    `?overview=full&geometries=geojson`

  const res = await fetch(url)
  if (!res.ok) throw new Error(`OSRM error: ${res.status}`)

  const data = await res.json()
  const route = data.routes[0]
  return {
    distanceKm: route.distance / 1000,
    durationMin: route.duration / 60,
    polyline: route.geometry,
  }
}
```

### Authentication

- Phone number + OTP only. No email/password auth.
- OTP is 6 digits, sent via AfroMessage, stored in Redis with 5-minute TTL.
- On verify: issue a JWT (access token 24h, refresh token 30d) signed with `JWT_SECRET`.
- Middleware reads `Authorization: Bearer <token>` header.
- Never store tokens in the database — use Redis for session invalidation if needed.

**Login and signup are separate flows.** Both `/auth/otp/request` and
`/auth/otp/verify` take a `mode` of `login` or `signup`, defaulting to `login`:

- `login` requires the phone to already exist — an unknown number returns `404`
  and **no account is ever created**. Verifying never inserts a user.
- `signup` requires the phone to be new (`409` otherwise) and requires `name`.
  `role` is left at its `rider` default; drivers are promoted later by
  `POST /drivers/profile`.
- The `name` check runs *before* the OTP is consumed, so a rejected signup does
  not burn the one-shot code.
- `/auth/otp/request` is rate limited per phone (`OTP_REQUEST_LIMIT` per
  `OTP_REQUEST_WINDOW_SECONDS`), returning `429` once exhausted.

The default of `login` is deliberate: it means a caller that omits `mode`
cannot silently create an account. The previous behaviour created a rider row
for any valid phone, including numbers typed into the admin dashboard's login.

### OTP delivery logic

Always follow this priority order in `src/services/sms.ts`:

```typescript
// src/services/sms.ts
export async function sendOtp(phone: string, code: string): Promise<void> {
  // 1. Bypass mode — skip delivery entirely (dev/testing)
  if (process.env.OTP_BYPASS === 'true') {
    console.log(`[OTP BYPASS] code for ${phone}: ${code}`)
    return
  }

  // 2. AfroMessage (primary — strictly required in production)
  if (process.env.AFROMESSAGE_API_KEY) {
    const res = await fetch('https://api.afromessage.com/api/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.AFROMESSAGE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: phone,
        message: `Your Bishoftu Ride code is: ${code}`,
        sender: process.env.AFROMESSAGE_SENDER_ID ?? 'BishoftuRide',
      }),
    })
    if (!res.ok) throw new Error(`[sms:sendOtp] AfroMessage error: ${res.status}`)
    return
  }

  // 3. Fallback — no provider configured, log to terminal (dev only)
  console.warn(`[OTP FALLBACK] No AFROMESSAGE_API_KEY set. OTP for ${phone}: ${code}`)
}
```

**Rules:**
- In production, `AFROMESSAGE_API_KEY` must always be set — the terminal fallback is for local development only.
- `OTP_BYPASS=true` short-circuits all delivery and just logs the code; use in automated tests.
- Never use Africa's Talking — AfroMessage is the strictly required provider.

### Chapa payments

- Always generate `tx_ref` as `trip-{tripId}-{timestamp}` — must be unique per attempt.
- Always verify payment via webhook at `POST /payments/webhook` before marking trip as paid.
- Webhook must verify Chapa's signature using `CHAPA_WEBHOOK_SECRET`.
- Currency is always `ETB`. Never hardcode amounts — always read from the trips table.

### REST API

All routes return JSON. Errors use `{ "message": string }` with the appropriate HTTP status.
Validate every request body with Zod in route handlers. Protected routes require
`Authorization: Bearer <accessToken>` unless noted.

**Auth** (`/auth`)

| Method | Path | Auth | Body | Response |
|---|---|---|---|---|
| POST | `/auth/otp/request` | No | `{ phone: string, mode?: 'login' \| 'signup' }` — E.164, e.g. `+251911234567`. `mode` defaults to `login` | `{ message: "OTP sent" }` |
| POST | `/auth/otp/verify` | No | `{ phone: string, code: string, mode?: 'login' \| 'signup', name?: string }` — 6-digit code; `name` required when `mode` is `signup` | `{ accessToken, refreshToken, user: { id, phone, name, role } }` |
| POST | `/auth/refresh` | No | `{ refreshToken: string }` | `{ accessToken, refreshToken }` |

**Trips** (`/trips`) — rider or driver JWT; role checks enforced per action

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/trips` | `{ pickupLat, pickupLng, pickupAddress?, dropLat, dropLng, dropAddress?, paymentMethod?, serviceTier }` — `serviceTier`: `basic` \| `economy` \| `premium` | Trip object with `status: "requested"`, `distanceKm`, `durationMin`, `fare`, `routePolyline` |
| GET | `/trips/:id` | — | Full trip object |
| GET | `/trips` | Query: `?limit=20&offset=0` | `{ trips: Trip[] }` — current user's history |
| POST | `/trips/:id/cancel` | `{ reason: string }` | Updated trip with `status: "cancelled"` |
| POST | `/trips/quote` | Same body as POST `/trips` without creating trip | `{ distanceKm, durationMin, fares: { basic, economy, premium }, polyline }` — for ride-options screen |

Trip accept/start/arrive/complete are driven by Socket.IO events (see below), not REST.

**Drivers** (`/drivers`) — driver JWT unless noted

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/drivers/profile` | `{ vehicleType, plateNumber, vehicleMake?, vehicleModel?, vehicleColor? }` — `vehicleType`: `bajaj` \| `taxi` \| `car` | Driver profile object (`serviceTier` null until admin approves) |
| GET | `/drivers/profile` | — | Driver profile + user name |
| POST | `/drivers/online` | `{ lat, lng }` | `{ isOnline: true }` — requires `isApproved` and assigned `serviceTier` |
| POST | `/drivers/offline` | — | `{ isOnline: false }` |
| GET | `/drivers/earnings` | Query: `?from=ISO&to=ISO` | `{ totalEtb: number, tripCount: number }` |
| GET | `/drivers/nearby` | Query: `?lat=&lng=&serviceTier=basic` | `{ drivers: NearbyDriver[] }` — for rider home map markers |

**Users** (`/users`) — any authenticated JWT

| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/users/profile` | — | `{ id, phone, name, role }` |
| PATCH | `/users/profile` | `{ name: string }` | Updated user object |

**Payments** (`/payments`)

| Method | Path | Auth | Body | Response |
|---|---|---|---|---|
| POST | `/payments/init` | Rider JWT | `{ tripId: string }` | `{ checkoutUrl: string, txRef: string }` |
| POST | `/payments/webhook` | Chapa signature | Chapa webhook payload | `{ received: true }` |

**Admin** (`/admin`) — admin JWT only

| Method | Path | Response |
|---|---|---|
| GET | `/admin/stats` | `{ activeTrips, onlineDrivers, tripsToday, revenueTodayEtb }` |
| GET | `/admin/drivers/pending` | `{ drivers: DriverProfile[] }` — `isApproved: false` |
| POST | `/admin/drivers/:id/approve` | Body: `{ serviceTier: 'basic' \| 'economy' \| 'premium' }` — admin reviews vehicle and assigns tier | Updated driver profile |

**Trip object shape** (shared across REST and sockets):

```typescript
type Trip = {
  id: string
  riderId: string
  driverId: string | null
  status: 'requested' | 'accepted' | 'driver_arrived' | 'in_progress' | 'completed' | 'cancelled'
  serviceTier: 'basic' | 'economy' | 'premium'
  pickupLat: number
  pickupLng: number
  pickupAddress: string | null
  dropLat: number
  dropLng: number
  dropAddress: string | null
  distanceKm: number | null
  durationMin: number | null
  fare: number | null
  routePolyline: GeoJSONLineString | null
  paymentMethod: 'cash' | 'telebirr' | 'card'
  paymentStatus: 'pending' | 'paid'
  createdAt: string
  completedAt: string | null
}

type NearbyDriver = {
  driverId: string
  lat: number
  lng: number
  bearing: number
  serviceTier: 'basic' | 'economy' | 'premium'
  vehicleType: 'bajaj' | 'taxi' | 'car'
  rating: number
}
```

### Socket.IO event contract

These events are the contract between server and mobile apps. Do not rename them.

**Client → Server:**
| Event | Payload | Description |
|---|---|---|
| `location:update` | `{ driverId, lat, lng, bearing }` | Driver sends every 4 seconds |
| `trip:accept` | `{ tripId, driverId }` | Driver accepts a request |
| `trip:reject` | `{ tripId, driverId }` | Driver rejects |
| `trip:arrived` | `{ tripId }` | Driver at pickup |
| `trip:start` | `{ tripId }` | Trip begins |
| `trip:complete` | `{ tripId }` | Trip finished |
| `trip:cancel` | `{ tripId, cancelledBy, reason }` | Either party cancels |

**Server → Client:**
| Event | Payload | Description |
|---|---|---|
| `trip:requested` | `{ trip, polyline, expiresAt, offerSeconds: 60 }` | Sent to matched driver — includes route on map + countdown deadline |
| `trip:offer:expired` | `{ tripId }` | Sent to driver when 60s offer window ends (UI should close offer sheet) |
| `trip:accepted` | `{ driverId, driverName, vehicleType, serviceTier, plate, lat, lng }` | Sent to rider |
| `driver:moved` | `{ lat, lng, bearing }` | Live location to rider |
| `drivers:nearby` | `{ drivers: NearbyDriver[] }` | Optional push to rider when nearby driver set changes (or use REST poll) |
| `trip:status` | `{ status }` | Any status change |
| `trip:cancelled` | `{ reason }` | Trip was cancelled |

---

## Mobile app (`/apps/mobile`)

### Structure
```
apps/mobile/
├── app/                   # Expo Router file-based routing
│   ├── (auth)/
│   │   ├── welcome.tsx    # Landing — log in or create account
│   │   ├── login.tsx      # Phone entry, mode 'login'
│   │   ├── signup.tsx     # Name + phone, mode 'signup'
│   │   └── otp.tsx        # OTP verification (carries mode + name)
│   ├── (rider)/           # Tabs: Home · Activity · Account
│   │   ├── index.tsx      # Home map — pickup, nearby drivers, "where to" sheet
│   │   ├── destination.tsx # Map picker — centre pin + reverse geocoding
│   │   ├── options.tsx    # Service tier selection (Basic/Economy/Premium) + payment
│   │   ├── trip.tsx       # Live tracking — status stepper, driver card, route
│   │   ├── summary.tsx    # Trip complete — receipt + rating
│   │   ├── history.tsx    # Past trips (Activity tab)
│   │   └── account.tsx    # Profile (Account tab)
│   ├── (driver)/          # Tabs: Drive · Earnings · Account
│   │   ├── index.tsx      # Map-first dashboard with the online toggle
│   │   ├── vehicle.tsx    # Vehicle registration
│   │   ├── incoming.tsx   # Incoming offer — route map, fare, 60s timer, slide-to-accept
│   │   ├── active.tsx     # Active trip — one status-gated action at a time
│   │   ├── earnings.tsx   # Earnings, today/week/month
│   │   └── account.tsx    # Profile (Account tab)
│   └── _layout.tsx        # GestureHandlerRootView + SafeAreaProvider + global.css
├── components/
│   ├── map/               # RiderMap, DriverMap, RoutePolyline, NearbyDriverMarkers
│   ├── rider/             # LocationInputCard, ServiceTierCard, DriverBottomSheet
│   ├── driver/            # IncomingOfferSheet, SlideToAccept, OfferCountdown
│   └── shared/            # AppHeader, PrimaryButton, ProfileForm
├── hooks/
│   ├── use-socket.ts      # Socket.IO connection + event handlers
│   ├── use-location.ts    # expo-location with background tracking
│   ├── use-trip.ts        # Trip state and actions
│   └── use-nearby-drivers.ts  # Poll /drivers/nearby for rider map
├── store/
│   └── trip-store.ts      # Zustand store for trip state
├── lib/
│   ├── api.ts             # fetch wrapper with base URL + auth header
│   └── constants.ts
└── app.json
```

### Rider UI (reference: map-first card layout)

1. **Home (`index.tsx`)** — Full-screen map; floating card with pickup + destination; quick destinations (Home/Work); **nearby driver markers** filtered by proximity and selected tier; bottom CTA **Book a Ride**.
2. **Ride options (`options.tsx`)** — Route summary; list **Basic / Economy / Premium** with ETA and **ETB fare** per tier; payment method (Cash / Telebirr); **Confirm Ride**.
3. **Tracking (`trip.tsx`)** — Map with **route polyline** and moving driver marker; bottom sheet with driver name, rating, vehicle, plate; cancel action.
4. **Summary (`summary.tsx`)** — Fare total in ETB/ብር; pay via Chapa if Telebirr; trip details.

### Driver UI (same visual language as rider)

1. **Dashboard (`index.tsx`)** — Map-first layout like rider home; online/offline toggle; earnings shortcut; profile link.
2. **Incoming offer (`incoming.tsx`)** — Full-screen or sheet over map showing **pickup → dropoff route polyline**; fare, distance, rider pickup address; **60-second countdown**; **slide-to-accept** control; **Decline** button; auto-dismiss on timeout (`trip:offer:expired`).
3. **Active trip (`active.tsx`)** — Navigation map, arrived/start/complete actions.

### Profile (all users)

- Screen: `(shared)/profile.tsx`
- Editable: **name** via `PATCH /users/profile`
- Read-only: phone (display without `+251` prefix per localization rules)
- Drivers also see vehicle info (read-only); vehicle edits go through `POST /drivers/profile` before re-approval if needed

### API client pattern

Never use Axios. Use this fetch wrapper for all API calls:

```typescript
// lib/api.ts
import { getAuthToken } from './auth'

const BASE_URL = process.env.EXPO_PUBLIC_API_URL

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken()
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    throw new Error(error.message ?? `API error ${res.status}`)
  }
  return res.json() as Promise<T>
}
```

### Socket connection

```typescript
// hooks/use-socket.ts
import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import { getAuthToken } from '../lib/auth'

export function useSocket() {
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    getAuthToken().then(token => {
      socketRef.current = io(process.env.EXPO_PUBLIC_WS_URL!, {
        auth: { token },
        transports: ['websocket'],
        reconnection: true,
        reconnectionDelay: 2000,
      })
    })
    return () => { socketRef.current?.disconnect() }
  }, [])

  return socketRef
}
```

### Location tracking (driver app)

- Use `expo-location` with `requestBackgroundPermissionsAsync`
- Emit `location:update` to server every 4 seconds while online and on a trip
- Stop emitting when driver goes offline or trip completes
- Always handle the case where location permission is denied gracefully

### Map rendering

- Use `react-native-maps` with `provider={PROVIDER_GOOGLE}` on Android
- Draw route polyline from OSRM GeoJSON response using `<Polyline>` component
- Show driver marker with bearing rotation so it points in direction of travel
- Never call Google Maps Directions API from the app — get routes from your backend

### Offline handling

- Cache the last known driver locations and trip state in Zustand + MMKV storage
- Show a "Connection lost — retrying" banner when socket disconnects
- Queue location updates locally if socket is offline, flush when reconnected
- App must not crash or show blank screen on no internet

---

## Environment variables

### Backend (`backend/.env`)
```
DATABASE_URL=postgresql://user:pass@localhost:5432/bishoftu_ride
REDIS_URL=redis://localhost:6379
OSRM_URL=http://osrm:5000
JWT_SECRET=<random 64-char string>
CHAPA_SECRET_KEY=<from Chapa dashboard>
CHAPA_WEBHOOK_SECRET=<from Chapa dashboard>
FIREBASE_PROJECT_ID=<from Firebase console>
FIREBASE_CLIENT_EMAIL=<from service account JSON>
FIREBASE_PRIVATE_KEY=<from service account JSON>
AFROMESSAGE_API_KEY=<from AfroMessage dashboard>
AFROMESSAGE_SENDER_ID=<registered sender name, e.g. BishoftuRide>
OTP_BYPASS=true
PORT=3000
```

### Mobile (`apps/mobile/.env`)
```
EXPO_PUBLIC_API_URL=https://api.yourdomain.com
EXPO_PUBLIC_WS_URL=wss://api.yourdomain.com
EXPO_PUBLIC_GOOGLE_MAPS_KEY=<Android Maps API key>
```

Never commit `.env` files. Never hardcode secrets in source code.
Always read config from `process.env` (backend and mobile).

---

## Docker setup (local development)

```yaml
# docker-compose.yml
services:
  postgres:
    image: postgis/postgis:16-3.4
    environment:
      POSTGRES_DB: bishoftu_ride
      POSTGRES_USER: dev
      POSTGRES_PASSWORD: dev
    ports: ["5432:5432"]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

  osrm:
    image: osrm/osrm-backend
    volumes:
      - ./osrm-data:/data
    command: osrm-routed --algorithm mld /data/ethiopia-latest.osrm
    ports: ["5000:5000"]
```

To prepare OSRM data (one-time setup):
```bash
# Download Ethiopia OSM data
wget https://download.geofabrik.de/africa/ethiopia-latest.osm.pbf -P ./osrm-data

# Preprocess
docker run -v ./osrm-data:/data osrm/osrm-backend \
  osrm-extract -p /opt/car.lua /data/ethiopia-latest.osm.pbf
docker run -v ./osrm-data:/data osrm/osrm-backend \
  osrm-partition /data/ethiopia-latest.osrm
docker run -v ./osrm-data:/data osrm/osrm-backend \
  osrm-customize /data/ethiopia-latest.osrm
```

---

## Code quality rules

- Run `pnpm tsc --noEmit` (TypeScript) before committing backend code
- Run `pnpm tsc --noEmit` for type checking
- Use Zod for all request body validation in Hono routes — never trust raw `c.req.json()`
- All async functions must have try/catch or be wrapped in an error handler middleware
- Log errors with context: `console.error('[service:function]', error)` — never silent catches
- Database queries that can return null must handle the null case explicitly

---

## What the agent must NOT do

- Do not use Prisma — use Drizzle ORM only
- Do not use Express — use Hono only
- Do not use Axios — use native fetch
- Do not use npm or yarn — use pnpm everywhere
- Do not call Google Maps Directions/Routing API — use OSRM
- Do not store secrets in source code — use env vars
- Do not use `any` in TypeScript
- Do not write migrations manually — use `pnpm drizzle-kit generate`
- Do not introduce new third-party libraries without adding them to this file
- Do not change Socket.IO event names without updating the contract table above
- Do not add iOS-only features in phase 1 — Android first
- Do not use class components in React Native — functional components + hooks only
- Do not use Africa's Talking — use AfroMessage for all OTP/SMS
- Do not use Redux — use Zustand for client state

---

## Localisation requirements

- All user-facing strings must support Amharic (am) and English (en)
- Use `i18n-js` or `expo-localization` for translations
- Default language: detect from device locale, fallback to Amharic
- RTL: Amharic is LTR — no RTL layout needed
- Currency: always display as `ETB` or `ብር` — never `$` or other symbols
- Phone numbers: always store with country code `+251`, display without it

---

## Testing conventions

- Backend: Node.js built-in test runner (`node --test`) or Vitest
- Mobile: Jest + React Native Testing Library
- Test files: co-located as `*.test.ts` next to the file under test
- Always write tests for: fare calculation (including tier multipliers), OSRM service, Chapa webhook verification,
  OTP generation/verification, driver matching logic, **60-second offer timeout / auto-decline**
- Do not test implementation details — test behaviour and outputs

---

## Git conventions

- Branch naming: `feat/`, `fix/`, `chore/` prefixes (e.g. `feat/driver-matching`)
- Commit messages: imperative, present tense (e.g. `add fare calculation service`)
- Never commit directly to `main`
- PR must pass TypeScript checks before merge

---

## Admin dashboard (`/apps/admin`)

### Driver vehicle review

When a driver registers, they appear on **Pending drivers** with vehicle details (`vehicleType`, `plateNumber`, make/model/color). Admin must:

1. Review the vehicle (in person or via submitted info)
2. Approve with a **service tier** (`basic` | `economy` | `premium`) via `POST /admin/drivers/:id/approve`
3. Driver cannot go online until `isApproved: true` **and** `serviceTier` is set

UI: pending driver card shows vehicle info + tier dropdown + Approve button.

### Stats dashboard

Active trips, online drivers, trips today, revenue today (ETB), plus a recent
trips table.

### Screens

| Route | Purpose |
|---|---|
| `/login` | Phone + OTP. Sends `mode: 'login'`, so an unknown number is rejected rather than silently creating a rider account. |
| `/dashboard` | Stat cards and recent trips. |
| `/drivers` | Pending vehicle approvals with the service-tier select. |
| `/trips` | Recent trips with a status filter, over `GET /trips`. |
| `/pricing` | Fare configuration editor over `GET`/`PUT /admin/fare-config`, with a live fare preview. |

Theme tokens live in `src/app/globals.css`; both light and dark are defined
there and switched by `.dark` on the root element. Components must use the
tokens (`bg-surface`, `text-muted`, `border-line`, …) rather than raw palette
values, so a theme change never requires touching a component.

---

## Implementation plan (development phases)

Three focused development steps. Testing, polish, and production deploy are **out of scope** for this plan unless explicitly requested.

### Step 1 — Backend runnable locally

**Goal:** Full ride lifecycle works against local Docker stack.

| Task | Details |
|---|---|
| Infrastructure | `docker compose up` postgres, redis, OSRM (Ethiopia data preprocessed) |
| Schema migration | Add `serviceTier`, vehicle detail fields on `driver_profiles`; `serviceTier`, `routePolyline` on `trips` |
| Fare service | Tier multipliers (`basic` 1.0, `economy` 1.25, `premium` 1.6) |
| Trip create | `POST /trips` requires `serviceTier`; store OSRM polyline; compute tier fare |
| Trip quote | `POST /trips/quote` returns fares for all three tiers + polyline |
| Matching | Filter by `serviceTier` + distance; exclude rejected/timed-out drivers |
| Offer timeout | `trip-offer.ts`: 60s Redis TTL, auto-decline, offer next driver, emit `trip:offer:expired` |
| Nearby drivers | `GET /drivers/nearby` for rider map markers within 5 km |
| Profile API | `GET/PATCH /users/profile` |
| Admin approve | Body includes `serviceTier` on approve |
| Sockets | Enriched `trip:requested` payload with polyline + `expiresAt` |

**Done when:** Rider creates trip → driver receives offer with 60s window → accept/decline/timeout → trip completes.

### Step 2 — Mobile UX (rider + driver)

**Goal:** Map-first UI matching RideFlow-style rider flow; driver dashboard mirrors rider design.

| Area | Screens / components |
|---|---|
| Rider home | Map, location card, **nearby driver markers** (proximity), Book CTA |
| Rider options | `options.tsx` — Basic / Economy / Premium cards with ETB fare + ETA |
| Rider tracking | `trip.tsx` — polyline, driver sheet, live `driver:moved` |
| Rider summary | `summary.tsx` — fare breakdown, Telebirr/cash |
| Driver dashboard | `index.tsx` — same map-first layout as rider; online toggle |
| Driver incoming | `incoming.tsx` — **route on map**, fare, addresses, **60s countdown**, **slide-to-accept**, **decline** |
| Driver active | `active.tsx` — navigation + trip actions |
| Profile | `(rider)/account.tsx` and `(driver)/account.tsx` — name edit for all users |
| Shared components | `SlideToAccept`, `OfferCountdown`, `ServiceTierCard`, `RoutePolyline` |
| i18n | All new strings in `en` + `am` |

**Done when:** End-to-end flow works on Android device/emulator with maps, tiers, timed offers, and profile edit.

### Step 3 — Backend + admin completion

**Goal:** Production-ready ops and notifications.

| Task | Details |
|---|---|
| FCM | `services/fcm.ts` — push on `trip:requested`, `trip:accepted` |
| Admin UI | Pending driver review with tier assignment dropdown |
| Fare config | Optional Redis `fare:config` with tier multipliers |
| Offer edge cases | No drivers available message; re-offer when driver comes online |
| Earnings | Driver `earnings.tsx` wired to API |

**Done when:** Admin can assign tiers; drivers get push for offers; rider sees nearby drivers reliably.

### Deferred (not in the 3 steps)

- Automated test suite expansion
- UI polish / animations beyond slide-to-accept
- Production deploy (Hetzner, EAS, Vercel)
- Real AfroMessage / Chapa keys in production

---

## Deployment targets

| Service | Platform | Notes |
|---|---|---|
| Backend API | Hetzner VPS or Railway | Docker container |
| PostgreSQL | Same VPS or Supabase | Enable PostGIS extension |
| Redis | Same VPS or Upstash | Upstash free tier fine for early stage |
| OSRM | Same VPS | Docker, ~512MB RAM for Ethiopia data |
| Admin dashboard | Vercel | Next.js, free tier |
| Mobile | Google Play Store | Expo EAS Build + Submit |

---

*Last updated: June 2026 — added service tiers, driver offer UX, proximity matching, profile API, and 3-step implementation plan.*
