import { NextRequest, NextResponse } from "next/server";
import { getStripeClient } from "@/lib/stripe";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sessionId = (searchParams.get("session_id") || "").trim();

  if (!sessionId || sessionId.startsWith("demo_") || sessionId === "cs_confirmado") {
    return NextResponse.json({ paid: false });
  }

  const stripe = getStripeClient();
  if (!stripe) {
    return NextResponse.json({ paid: false });
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const paid = session.payment_status === "paid";
    const contentIds = (session.metadata?.productIds || "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);
    const numItems = Number(session.metadata?.totalQty || 0);

    return NextResponse.json({
      paid,
      value: paid ? (session.amount_total || 0) / 100 : 0,
      currency: (session.currency || "usd").toUpperCase(),
      contentIds,
      numItems: Number.isFinite(numItems) && numItems > 0 ? numItems : contentIds.length,
    });
  } catch {
    return NextResponse.json({ paid: false });
  }
}
