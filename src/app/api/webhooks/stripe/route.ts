import { NextRequest, NextResponse } from "next/server";
import { getStripeClient } from "@/lib/stripe";
import { purchaseShippoLabel } from "@/lib/shippo";
import { saveOrderToFirestore } from "@/lib/firestore";

export async function POST(req: NextRequest) {
  const stripe = getStripeClient();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripe || !webhookSecret || webhookSecret.includes("reemplaza")) {
    return NextResponse.json(
      { received: true, note: "Stripe webhook in demo/unconfigured mode." },
      { status: 200 }
    );
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 });
  }

  const payload = await req.text();

  try {
    const event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const shippoRateId = session.metadata?.shippoRateId;

      let labelData: {
        trackingNumber?: string;
        trackingUrl?: string;
        labelUrl?: string;
      } = {};

      if (shippoRateId) {
        labelData = await purchaseShippoLabel(shippoRateId);
      }

      await saveOrderToFirestore({
        sessionId: session.id,
        customerEmail: session.customer_details?.email || session.customer_email || "",
        customerName: session.metadata?.customerName || session.customer_details?.name || "",
        amountTotal: (session.amount_total || 0) / 100,
        currency: (session.currency || "usd").toUpperCase(),
        paymentStatus: session.payment_status || "paid",
        shippoRateId: shippoRateId || undefined,
        trackingNumber: labelData.trackingNumber,
        trackingUrl: labelData.trackingUrl,
        labelUrl: labelData.labelUrl,
        shippingCity: session.metadata?.shippingCity,
        createdAt: new Date().toISOString(),
      });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }
}
