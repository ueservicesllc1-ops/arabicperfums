import { NextRequest, NextResponse } from "next/server";
import { getStripeClient } from "@/lib/stripe";
import { sendOrderConfirmationEmail } from "@/lib/mailer";
import { cancelAbandonedCartReminder } from "@/lib/abandonedCart";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sessionId = (body.sessionId as string)?.trim();
    if (!sessionId) {
      return NextResponse.json({ sent: false }, { status: 400 });
    }

    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL ||
      req.headers.get("origin") ||
      "http://localhost:3005";

    const stripe = getStripeClient();
    if (stripe && !sessionId.startsWith("demo_")) {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.payment_status !== "paid") {
        return NextResponse.json({ sent: false, reason: "not_paid" });
      }

      const to =
        session.customer_details?.email || session.customer_email || "";
      if (to) cancelAbandonedCartReminder(to);
      const result = await sendOrderConfirmationEmail({
        sessionId: session.id,
        to,
        customerName:
          session.metadata?.customerName ||
          session.customer_details?.name ||
          "",
        amountTotal: (session.amount_total || 0) / 100,
        currency: (session.currency || "usd").toUpperCase(),
        trackingNumber: body.tracking || undefined,
        shippingCity: session.metadata?.shippingCity || body.city,
        siteUrl,
      });

      return NextResponse.json(result);
    }

    // Modo demo
    if (body.email) {
      cancelAbandonedCartReminder(body.email);
      const result = await sendOrderConfirmationEmail({
        sessionId,
        to: body.email,
        amountTotal: Number(body.total || 0),
        trackingNumber: body.tracking,
        shippingCity: body.city,
        siteUrl,
      });
      return NextResponse.json(result);
    }

    return NextResponse.json({ sent: false });
  } catch (error) {
    console.error("Confirm email error:", error);
    return NextResponse.json({ sent: false }, { status: 500 });
  }
}
