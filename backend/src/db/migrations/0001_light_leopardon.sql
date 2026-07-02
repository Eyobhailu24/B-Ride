ALTER TABLE "driver_profiles" ADD COLUMN "vehicle_make" varchar(50);--> statement-breakpoint
ALTER TABLE "driver_profiles" ADD COLUMN "vehicle_model" varchar(50);--> statement-breakpoint
ALTER TABLE "driver_profiles" ADD COLUMN "vehicle_color" varchar(30);--> statement-breakpoint
ALTER TABLE "driver_profiles" ADD COLUMN "service_tier" text;--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "service_tier" text DEFAULT 'basic' NOT NULL;--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "route_polyline" text;