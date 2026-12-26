import { NextRequest, NextResponse } from "next/server";
import { PERFUMES } from "@/data/perfumes";
import { getCatalogProducts } from "@/lib/catalog";
import { getStripeClient } from "@/lib/stripe";
import { getShippingHandlingFeeUsd } from "@/lib/shippo";
import {
  getOrCreateUserProfile,
  getUserSessionFromCookie,
} from "@/lib/firebaseAuth";
import { ShippingAddress, ShippingRate } from "@/types/store";

interface CheckoutItemInput {
  productId: string;
  variantId: string;
  quantity: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const items = (body.items || []) as CheckoutItemInput[];
    const address = body.address as ShippingAddress;
    const selectedRate = body.selectedRate as ShippingRate | null;
    const packageProtection = Boolean(body.packageProtection);
    const requestedPoints = Math.max(0, Number(body.redeemPoints || 0));
    const promoCode = (body.promoCode as string | undefined)?.trim().toUpperCase();

    if (!items.length) {
      return NextResponse.json(
        { error: "El carrito está vacío." },
        { status: 400 }
      );
    }

    if (!address?.name || !address?.email || !address?.street1 || !address?.zip) {
      return NextResponse.json(
        { error: "Completa los datos de contacto y dirección de envío." },
        { status: 400 }
      );
    }

    const { products } = await getCatalogProducts();
    const allKnownProducts = [...products, ...PERFUMES];

    // Validación estricta de precios en servidor
    const verifiedItems: Array<{
      product: (typeof allKnownProducts)[number];
      variant: (typeof allKnownProducts)[number]["variants"][number];
      quantity: number;
    }> = [];

    for (const item of items) {
      const product = allKnownProducts.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (!product || !variant) {
        return NextResponse.json(
          {
            error: `El producto "${item.productId}" ya no está disponible. Vacía tu carrito y vuelve a agregarlo.`,
          },
          { status: 400 }
        );
      }
      verifiedItems.push({
        product,
        variant,
        quantity: Math.max(1, Math.min(20, item.quantity)),
      });
    }

    const subtotal = verifiedItems.reduce(
      (sum, entry) => sum + entry.variant.price * entry.quantity,
      0
    );

    const discountMultiplier = promoCode === "BIENVENIDO10" ? 0.9 : 1;
    let discountedSubtotal = Math.round(subtotal * discountMultiplier * 100) / 100;

    // Validar puntos Rewards del usuario autenticado en servidor
    let pointsDiscountUsd = 0;
    let pointsRedeemed = 0;
    const sessionUser = await getUserSessionFromCookie();
    if (sessionUser && requestedPoints >= 20) {
      const profile = await getOrCreateUserProfile(sessionUser);
      const usablePoints = Math.min(profile.points, requestedPoints);
      const maxAllowedUsd = Math.floor(discountedSubtotal * 0.5);
      pointsDiscountUsd = Math.min(maxAllowedUsd, Math.floor(usablePoints / 20));
      pointsRedeemed = pointsDiscountUsd * 20;
      discountedSubtotal = Math.max(
        0,
        Math.round((discountedSubtotal - pointsDiscountUsd) * 100) / 100
      );
    }

    const pointsEarned = Math.floor(discountedSubtotal);

    // Envío estándar gratuito desde $99 USD (si elige la opción económica/estándar)
    const rawShipping = selectedRate ? selectedRate.amount : 9.9;
    const qualifiesFreeStandard =
      discountedSubtotal >= 99 &&
      selectedRate &&
      selectedRate.amount <= 15;
    const finalShippingCost = qualifiesFreeStandard ? 0 : rawShipping;
    const handlingFee = getShippingHandlingFeeUsd();
    const protectionFee =
      discountedSubtotal >= 99 && packageProtection ? 5.0 : 0;

    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL ||
      req.headers.get("origin") ||
      "http://localhost:3000";

    const stripe = getStripeClient();

    if (stripe) {
      const effectiveRatio =
        subtotal > 0 ? discountedSubtotal / subtotal : 1;
      const lineItems = verifiedItems.map(({ product, variant, quantity }) => ({
        price_data: {
          currency: "usd",
          product_data: {
            name: `${product.brand} — ${product.name} (${variant.sizeMl} ml)`,
            description: `${product.concentration} · SKU: ${variant.sku}`,
          },
          unit_amount: Math.max(50, Math.round(variant.price * effectiveRatio * 100)),
        },
        quantity,
      }));

      if (finalShippingCost > 0) {
        lineItems.push({
          price_data: {
            currency: "usd",
            product_data: {
              name: selectedRate
                ? `Envío ${selectedRate.provider} — ${selectedRate.serviceName}`
                : "Envío Asegurado Shippo",
              description:
                selectedRate?.durationTerms || "Envío protegido para perfumería",
            },
            unit_amount: Math.round(finalShippingCost * 100),
          },
          quantity: 1,
        });
      }

      if (handlingFee > 0) {
        lineItems.push({
          price_data: {
            currency: "usd",
            product_data: {
              name: "Manejo y empaque por pedido",
              description: "Preparación logística y etiquetado del pedido",
            },
            unit_amount: Math.round(handlingFee * 100),
          },
          quantity: 1,
        });
      }

      if (protectionFee > 0) {
        lineItems.push({
          price_data: {
            currency: "usd",
            product_data: {
              name: "Protección de Paquete en Burbujas",
              description:
                "Recubrimiento en doble burbuja para proteger cajas y frascos",
            },
            unit_amount: Math.round(protectionFee * 100),
          },
          quantity: 1,
        });
      }

      const productIdsMeta = verifiedItems
        .map((entry) => entry.product.id)
        .join(",")
        .slice(0, 500);
      const totalQtyMeta = verifiedItems.reduce(
        (sum, entry) => sum + entry.quantity,
        0
      );

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: address.email,
        line_items: lineItems,
        metadata: {
          shippoRateId: selectedRate?.objectId || "",
          shippingProvider: selectedRate?.provider || "USPS",
          shippingService: selectedRate?.serviceName || "Estándar",
          customerName: address.name,
          shippingCity: `${address.city}, ${address.state} ${address.zip}`,
          promoCode: promoCode || "",
          userId: sessionUser?.uid || "",
          pointsRedeemed: String(pointsRedeemed),
          pointsEarned: String(pointsEarned),
          productIds: productIdsMeta,
          totalQty: String(totalQtyMeta),
        },
        success_url: `${siteUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${siteUrl}/checkout?cancelled=1`,
      });

      return NextResponse.json({
        url: session.url,
        sessionId: session.id,
        mode: "live",
      });
    }

    // Modo Demo si STRIPE_SECRET_KEY aún no está configurada
    const demoSessionId = `demo_cs_${Date.now()}`;
    const total =
      Math.round(
        (discountedSubtotal + finalShippingCost + handlingFee + protectionFee) *
          100
      ) / 100;
    const demoTracking = `940011189922384${Math.floor(10000 + Math.random() * 89999)}`;

    const params = new URLSearchParams({
      session_id: demoSessionId,
      mode: "demo",
      total: total.toFixed(2),
      carrier: selectedRate?.provider || "USPS",
      service: selectedRate?.serviceName || "USPS Ground Advantage",
      tracking: demoTracking,
      email: address.email,
      city: `${address.city}, ${address.state}`,
    });

    return NextResponse.json({
      url: `${siteUrl}/checkout/success?${params.toString()}`,
      sessionId: demoSessionId,
      mode: "demo",
    });
  } catch (error) {
    console.error("Checkout session error:", error);
    return NextResponse.json(
      { error: "No se pudo iniciar la sesión de pago con Stripe." },
      { status: 500 }
    );
  }
}
