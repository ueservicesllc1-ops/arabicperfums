import { NextRequest, NextResponse } from "next/server";
import { getStripeClient } from "@/lib/stripe";
import { purchaseShippoLabel } from "@/lib/shippo";
import { getFirestoreDb, saveOrderToFirestore } from "@/lib/firestore";
import { sendOrderConfirmationEmail } from "@/lib/mailer";
import { cancelAbandonedCartReminder } from "@/lib/abandonedCart";
import { FieldValue } from "firebase-admin/firestore";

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

      const customerEmail =
        session.customer_details?.email || session.customer_email || "";
      const customerName =
        session.metadata?.customerName || session.customer_details?.name || "";
      const amountTotal = (session.amount_total || 0) / 100;
      const currency = (session.currency || "usd").toUpperCase();

      await saveOrderToFirestore({
        sessionId: session.id,
        customerEmail,
        customerName,
        amountTotal,
        currency,
        paymentStatus: session.payment_status || "paid",
        shippoRateId: shippoRateId || undefined,
        trackingNumber: labelData.trackingNumber,
        trackingUrl: labelData.trackingUrl,
        labelUrl: labelData.labelUrl,
        shippingCity: session.metadata?.shippingCity,
        createdAt: new Date().toISOString(),
      });

      if (customerEmail) {
        cancelAbandonedCartReminder(customerEmail);
      }

      const siteUrl =
        process.env.NEXT_PUBLIC_SITE_URL || "https://arabicperfums.up.railway.app";
      await sendOrderConfirmationEmail({
        sessionId: session.id,
        to: customerEmail,
        customerName,
        amountTotal,
        currency,
        trackingNumber: labelData.trackingNumber,
        shippingCity: session.metadata?.shippingCity,
        siteUrl,
      }).catch((err) => console.error("Order email error:", err));

      const userId = session.metadata?.userId;
      const pointsEarned = Number(session.metadata?.pointsEarned || 0);
      const pointsRedeemed = Number(session.metadata?.pointsRedeemed || 0);
      const db = getFirestoreDb();
      if (db && userId) {
        const netDelta = pointsEarned - pointsRedeemed;
        await db
          .collection("users")
          .doc(userId)
          .set(
            {
              points: FieldValue.increment(netDelta),
              ordersCount: FieldValue.increment(1),
              totalSpent: FieldValue.increment((session.amount_total || 0) / 100),
            },
            { merge: true }
          );
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }
}
