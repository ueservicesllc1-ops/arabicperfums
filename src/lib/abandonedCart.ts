import { sendAbandonedCartEmail } from "@/lib/mailer";

interface ScheduledCart {
  timer: NodeJS.Timeout;
  email: string;
}

const pendingCartTimers = new Map<string, ScheduledCart>();

const ONE_HOUR_MS = 60 * 60 * 1000;

export function scheduleAbandonedCartReminder(params: {
  email: string;
  customerName?: string;
  items: Array<{
    brand: string;
    name: string;
    sizeMl: number;
    quantity: number;
    price: number;
  }>;
  subtotal: number;
  siteUrl: string;
  delayMs?: number;
}) {
  const key = params.email.trim().toLowerCase();
  if (!key || !key.includes("@")) return;

  cancelAbandonedCartReminder(key);

  if (!params.items.length) return;

  const delay = params.delayMs ?? ONE_HOUR_MS;
  const timer = setTimeout(async () => {
    pendingCartTimers.delete(key);
    try {
      await sendAbandonedCartEmail({
        to: key,
        customerName: params.customerName,
        items: params.items,
        subtotal: params.subtotal,
        siteUrl: params.siteUrl,
      });
    } catch (err) {
      console.error("Abandoned cart email error:", err);
    }
  }, delay);

  pendingCartTimers.set(key, { timer, email: key });
}

export function cancelAbandonedCartReminder(email: string) {
  const key = email.trim().toLowerCase();
  const existing = pendingCartTimers.get(key);
  if (existing) {
    clearTimeout(existing.timer);
    pendingCartTimers.delete(key);
  }
}
