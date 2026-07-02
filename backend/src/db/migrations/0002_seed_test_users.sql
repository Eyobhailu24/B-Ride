-- Local dev test accounts (login via OTP; see backend/.env.example OTP_BYPASS)
-- Admin:  +251911000001  (enter 911000001 in admin / mobile)
-- Driver:  +251911000002  (approved, economy tier)
-- Rider:   +251911000003

INSERT INTO "users" ("id", "phone", "name", "role") VALUES
  ('a0000000-0000-4000-8000-000000000001', '+251911000001', 'Test Admin', 'admin'),
  ('a0000000-0000-4000-8000-000000000002', '+251911000002', 'Test Driver', 'driver'),
  ('a0000000-0000-4000-8000-000000000003', '+251911000003', 'Test Rider', 'rider');
--> statement-breakpoint
INSERT INTO "driver_profiles" (
  "id",
  "user_id",
  "vehicle_type",
  "plate_number",
  "vehicle_make",
  "vehicle_model",
  "vehicle_color",
  "service_tier",
  "is_online",
  "is_approved",
  "rating"
) VALUES (
  'b0000000-0000-4000-8000-000000000002',
  'a0000000-0000-4000-8000-000000000002',
  'taxi',
  'AA-12345',
  'Toyota',
  'Corolla',
  'White',
  'economy',
  false,
  true,
  '5.00'
);
