import crypto from "crypto";
import nodemailer from "nodemailer";

export function isGmailConfigured(): boolean {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  return Boolean(
    user &&
      pass &&
      !user.includes("tu-correo") &&
      !pass.includes("reemplaza")
  );
}

function getVerifySecret(): string {
  return (
    process.env.GMAIL_APP_PASSWORD ||
    process.env.FIREBASE_WEB_API_KEY ||
    "arabicperfums-verify-secret"
  );
}

export function createEmailVerifyToken(uid: string, email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid, email, exp: Date.now() + 24 * 3600 * 1000 }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getVerifySecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyEmailToken(
  token: string
): { uid: string; email: string } | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getVerifySecret())
    .update(payload)
    .digest("base64url");

  if (sig !== expected) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { uid: string; email: string; exp: number };
    if (Date.now() > parsed.exp) return null;
    return { uid: parsed.uid, email: parsed.email };
  } catch {
    return null;
  }
}

export async function sendVerificationEmail(params: {
  to: string;
  name: string;
  uid: string;
  idToken: string;
  siteUrl: string;
}): Promise<{ sent: boolean; method: "gmail" | "firebase" | "none" }> {
  // 1. Si el usuario configuró Gmail App Password ("gmail key"), enviamos correo personalizado
  if (isGmailConfigured()) {
    const token = createEmailVerifyToken(params.uid, params.to);
    const verifyUrl = `${params.siteUrl}/cuenta/verificar?token=${encodeURIComponent(
      token
    )}`;

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER!,
        pass: process.env.GMAIL_APP_PASSWORD!,
      },
    });

    await transporter.sendMail({
      from: `"Arabic Perfums" <${process.env.GMAIL_USER!}>`,
      to: params.to,
      subject: "Verifica tu correo en Arabic Perfums",
      html: `
        <div style="font-family: Georgia, serif; max-width: 540px; margin: 0 auto; padding: 32px; background: #FAF9F6; border: 1px solid #E6E3DC;">
          <h1 style="color: #6B2D38; font-size: 24px; margin-bottom: 12px;">ARABIC PERFUMS</h1>
          <p style="font-family: Arial, sans-serif; color: #18181B; font-size: 15px; line-height: 1.6;">
            Hola <strong>${params.name || "cliente"}</strong>, gracias por registrarte.
            Haz clic en el siguiente botón para verificar tu correo y activar tus <strong>50 puntos de bienvenida</strong>:
          </p>
          <p style="margin: 28px 0;">
            <a href="${verifyUrl}" style="font-family: Arial, sans-serif; background: #6B2D38; color: #FFFFFF; padding: 12px 24px; text-decoration: none; font-weight: bold; font-size: 14px; border-radius: 2px;">
              Verificar mi correo
            </a>
          </p>
          <p style="font-family: Arial, sans-serif; color: #71717A; font-size: 12px;">
            Si no creaste esta cuenta, puedes ignorar este mensaje.
          </p>
        </div>
      `,
    });

    return { sent: true, method: "gmail" };
  }

  // 2. Respaldo automático: correo de verificación nativo de Firebase Auth
  const apiKey = process.env.FIREBASE_WEB_API_KEY;
  if (apiKey) {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestType: "VERIFY_EMAIL",
          idToken: params.idToken,
        }),
      }
    );
    if (res.ok) {
      return { sent: true, method: "firebase" };
    }
  }

  return { sent: false, method: "none" };
}

const emailedSessions = new Set<string>();

export async function sendOrderConfirmationEmail(params: {
  sessionId: string;
  to: string;
  customerName?: string;
  amountTotal: number;
  currency?: string;
  trackingNumber?: string;
  shippingCity?: string;
  siteUrl: string;
}): Promise<{ sent: boolean; reason?: string }> {
  if (!isGmailConfigured()) {
    return { sent: false, reason: "gmail_not_configured" };
  }
  if (!params.to) {
    return { sent: false, reason: "missing_recipient" };
  }
  if (emailedSessions.has(params.sessionId)) {
    return { sent: false, reason: "already_sent" };
  }

  emailedSessions.add(params.sessionId);

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER!,
      pass: process.env.GMAIL_APP_PASSWORD!,
    },
  });

  const orderShort = params.sessionId.slice(-10).toUpperCase();
  const trackLink = params.trackingNumber
    ? `${params.siteUrl}/rastreo?tracking=${encodeURIComponent(
        params.trackingNumber
      )}`
    : `${params.siteUrl}/rastreo`;

  await transporter.sendMail({
    from: `"Arabic Perfums" <${process.env.GMAIL_USER!}>`,
    to: params.to,
    subject: `Confirmación de tu pedido #${orderShort} — Arabic Perfums`,
    html: `
      <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; padding: 32px; background: #FAF9F6; border: 1px solid #E6E3DC;">
        <h1 style="color: #6B2D38; font-size: 24px; margin-bottom: 6px;">ARABIC PERFUMS</h1>
        <p style="font-family: Arial, sans-serif; color: #8C6D46; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; margin-top: 0;">
          Confirmación de Compra
        </p>
        <p style="font-family: Arial, sans-serif; color: #18181B; font-size: 15px; line-height: 1.6;">
          Hola <strong>${params.customerName || "cliente"}</strong>, recibimos tu pago correctamente. Estamos preparando tu pedido para despacho en 24h hábiles.
        </p>
        <div style="font-family: Arial, sans-serif; background: #FFFFFF; border: 1px solid #E6E3DC; padding: 16px; margin: 20px 0; font-size: 13px; color: #27272A;">
          <p style="margin: 6px 0;"><strong>Pedido:</strong> #${orderShort}</p>
          <p style="margin: 6px 0;"><strong>Total pagado:</strong> $${params.amountTotal.toFixed(2)} ${(params.currency || "USD").toUpperCase()}</p>
          ${params.shippingCity ? `<p style="margin: 6px 0;"><strong>Destino:</strong> ${params.shippingCity}</p>` : ""}
          ${params.trackingNumber ? `<p style="margin: 6px 0;"><strong>Número de guía:</strong> ${params.trackingNumber}</p>` : ""}
        </div>
        <p style="margin: 24px 0;">
          <a href="${trackLink}" style="font-family: Arial, sans-serif; background: #6B2D38; color: #FFFFFF; padding: 12px 24px; text-decoration: none; font-weight: bold; font-size: 13px; border-radius: 2px;">
            Rastrear mi pedido
          </a>
        </p>
        <p style="font-family: Arial, sans-serif; color: #71717A; font-size: 12px;">
          Gracias por comprar en Arabic Perfums.
        </p>
      </div>
    `,
  });

  return { sent: true };
}

export async function sendAbandonedCartEmail(params: {
  to: string;
  customerName?: string;
  items: Array<{ brand: string; name: string; sizeMl: number; quantity: number; price: number }>;
  subtotal: number;
  siteUrl: string;
}): Promise<{ sent: boolean; reason?: string }> {
  if (!isGmailConfigured()) {
    return { sent: false, reason: "gmail_not_configured" };
  }
  if (!params.to || !params.items.length) {
    return { sent: false, reason: "missing_data" };
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER!,
      pass: process.env.GMAIL_APP_PASSWORD!,
    },
  });

  const itemsHtml = params.items
    .map(
      (i) =>
        `<li style="margin: 6px 0;"><strong>${i.brand}</strong> — ${i.name} (${i.sizeMl} ml) × ${i.quantity} — $${(
          i.price * i.quantity
        ).toFixed(2)} USD</li>`
    )
    .join("");

  await transporter.sendMail({
    from: `"Arabic Perfums" <${process.env.GMAIL_USER!}>`,
    to: params.to,
    subject: "Dejaste fragancias en tu bolsa — Arabic Perfums",
    html: `
      <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; padding: 32px; background: #FAF9F6; border: 1px solid #E6E3DC;">
        <h1 style="color: #6B2D38; font-size: 24px; margin-bottom: 6px;">ARABIC PERFUMS</h1>
        <p style="font-family: Arial, sans-serif; color: #8C6D46; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; margin-top: 0;">
          Recordatorio de Carrito
        </p>
        <p style="font-family: Arial, sans-serif; color: #18181B; font-size: 15px; line-height: 1.6;">
          Hola <strong>${params.customerName || "cliente"}</strong>, notamos que dejaste estas fragancias en tu bolsa. Todavía están disponibles para despacho hoy:
        </p>
        <ul style="font-family: Arial, sans-serif; background: #FFFFFF; border: 1px solid #E6E3DC; padding: 16px 28px; margin: 20px 0; font-size: 13px; color: #27272A;">
          ${itemsHtml}
        </ul>
        <p style="font-family: Arial, sans-serif; color: #18181B; font-size: 14px;">
          <strong>Subtotal:</strong> $${params.subtotal.toFixed(2)} USD · Usa el código <strong>BIENVENIDO10</strong> para 10% DTO. en tu primera compra.
        </p>
        <p style="margin: 24px 0;">
          <a href="${params.siteUrl}/carrito" style="font-family: Arial, sans-serif; background: #6B2D38; color: #FFFFFF; padding: 12px 24px; text-decoration: none; font-weight: bold; font-size: 13px; border-radius: 2px;">
            Completar mi compra
          </a>
        </p>
        <p style="font-family: Arial, sans-serif; color: #71717A; font-size: 12px;">
          Si ya realizaste tu pedido, puedes ignorar este mensaje.
        </p>
      </div>
    `,
  });

  return { sent: true };
}
