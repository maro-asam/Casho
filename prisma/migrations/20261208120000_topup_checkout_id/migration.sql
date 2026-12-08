-- Online top-ups (Kashier): the payment session id, to confirm the payment server-side.
ALTER TABLE "TopupRequest" ADD COLUMN "checkoutId" TEXT;
