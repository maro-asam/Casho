-- A super admin can credit a rep for payments made before the attribution
-- (e.g. a customer who paid this month without the rep's link). Additive only.
ALTER TABLE "SalesAttributionChange" ADD COLUMN "effectiveFrom" TIMESTAMP(3);
