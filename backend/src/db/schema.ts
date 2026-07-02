import {
  boolean,
  decimal,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  phone: varchar('phone', { length: 20 }).notNull().unique(),
  name: varchar('name', { length: 100 }),
  role: text('role').notNull().default('rider'),
  fcmToken: text('fcm_token'),
  createdAt: timestamp('created_at').defaultNow(),
})

export const driverProfiles = pgTable('driver_profiles', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id).notNull(),
  vehicleType: text('vehicle_type').notNull(),
  plateNumber: varchar('plate_number', { length: 20 }).notNull(),
  vehicleMake: varchar('vehicle_make', { length: 50 }),
  vehicleModel: varchar('vehicle_model', { length: 50 }),
  vehicleColor: varchar('vehicle_color', { length: 30 }),
  serviceTier: text('service_tier'),
  isOnline: boolean('is_online').default(false),
  isApproved: boolean('is_approved').default(false),
  rating: decimal('rating', { precision: 3, scale: 2 }).default('5.0'),
})

export const trips = pgTable('trips', {
  id: uuid('id').primaryKey().defaultRandom(),
  riderId: uuid('rider_id').references(() => users.id).notNull(),
  driverId: uuid('driver_id').references(() => users.id),
  status: text('status').notNull().default('requested'),
  serviceTier: text('service_tier').notNull().default('basic'),
  routePolyline: text('route_polyline'),
  pickupLat: decimal('pickup_lat', { precision: 9, scale: 6 }).notNull(),
  pickupLng: decimal('pickup_lng', { precision: 9, scale: 6 }).notNull(),
  pickupAddress: text('pickup_address'),
  dropLat: decimal('drop_lat', { precision: 9, scale: 6 }).notNull(),
  dropLng: decimal('drop_lng', { precision: 9, scale: 6 }).notNull(),
  dropAddress: text('drop_address'),
  distanceKm: decimal('distance_km', { precision: 6, scale: 2 }),
  durationMin: decimal('duration_min', { precision: 6, scale: 2 }),
  fare: decimal('fare', { precision: 10, scale: 2 }),
  paymentMethod: text('payment_method').default('cash'),
  paymentStatus: text('payment_status').default('pending'),
  chapaRef: text('chapa_ref'),
  createdAt: timestamp('created_at').defaultNow(),
  completedAt: timestamp('completed_at'),
})

export const payments = pgTable('payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  tripId: uuid('trip_id').references(() => trips.id).notNull(),
  amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').default('ETB'),
  provider: text('provider').notNull(),
  txRef: text('tx_ref').notNull().unique(),
  status: text('status').default('pending'),
  createdAt: timestamp('created_at').defaultNow(),
})
