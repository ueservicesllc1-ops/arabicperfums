import Stripe from "stripe";

export function isStripeConfigured(): boolean {
  const key = process.env.STRIPE_SECRET_KEY;
  return Boolean(
    key &&
      (key.startsWith("sk_") || key.startsWith("rk_")) &&
      !key.includes("reemplaza")
  );
}

export function getStripeClient(): Stripe | null {
  if (!isStripeConfigured()) {
    return null;
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY!, {
    typescript: true,
  });
}
