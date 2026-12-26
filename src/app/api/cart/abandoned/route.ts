import { NextRequest, NextResponse } from "next/server";
import {
  cancelAbandonedCartReminder,
  scheduleAbandonedCartReminder,
} from "@/lib/abandonedCart";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = (body.email as string)?.trim().toLowerCase();
    const customerName = (body.customerName as string)?.trim();
    const items = body.items || [];
    const subtotal = Number(body.subtotal || 0);

    if (!email || !email.includes("@")) {
      return NextResponse.json({ scheduled: false });
    }

    if (!Array.isArray(items) || items.length === 0) {
      cancelAbandonedCartReminder(email);
      return NextResponse.json({ scheduled: false, cancelled: true });
    }

    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL ||
      req.headers.get("origin") ||
      "http://localhost:3005";

    scheduleAbandonedCartReminder({
      email,
      customerName,
      items,
      subtotal,
      siteUrl,
    });

    return NextResponse.json({ scheduled: true, delayMinutes: 60 });
  } catch {
    return NextResponse.json({ scheduled: false }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json();
    const email = (body.email as string)?.trim().toLowerCase();
    if (email) {
      cancelAbandonedCartReminder(email);
    }
    return NextResponse.json({ cancelled: true });
  } catch {
    return NextResponse.json({ cancelled: false }, { status: 400 });
  }
}
