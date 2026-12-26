"use client";

import React, { Suspense, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, PackageSearch, ArrowRight } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { trackMetaEvent } from "@/lib/metaPixel";

function SuccessContent() {
  const searchParams = useSearchParams();
  const { clearCart } = useCart();

  const sessionId = searchParams.get("session_id") || "cs_confirmado";
  const mode = searchParams.get("mode") || "live";
  const total = searchParams.get("total");
  const carrier = searchParams.get("carrier") || "USPS";
  const service = searchParams.get("service") || "Envío Asegurado";
  const tracking = searchParams.get("tracking") || "94001118992238410293";
  const email = searchParams.get("email") || "";
  const city = searchParams.get("city") || "";

  useEffect(() => {
    clearCart();
    if (sessionId && sessionId !== "cs_confirmado") {
      fetch("/api/orders/confirm-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          email,
          total,
          tracking,
          city,
        }),
      }).catch(() => {});

      const storageKey = `ap_meta_purchased_${sessionId}`;
      let alreadyTracked = false;
      try {
        alreadyTracked = localStorage.getItem(storageKey) === "1";
      } catch {
        // ignore
      }

      if (!alreadyTracked && !sessionId.startsWith("demo_")) {
        fetch(`/api/orders/verify-payment?session_id=${encodeURIComponent(sessionId)}`)
          .then((r) => r.json())
          .then((data) => {
            if (data.paid && Number(data.value) > 0) {
              const purchaseParams: Record<string, unknown> = {
                value: Number(data.value),
                currency: data.currency || "USD",
                content_type: "product",
              };
              if (Array.isArray(data.contentIds) && data.contentIds.length > 0) {
                purchaseParams.content_ids = data.contentIds;
              }
              if (Number(data.numItems) > 0) {
                purchaseParams.num_items = Number(data.numItems);
              }
              trackMetaEvent("Purchase", purchaseParams, { eventID: sessionId });
              try {
                localStorage.setItem(storageKey, "1");
              } catch {
                // ignore
              }
            }
          })
          .catch(() => {});
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="max-w-2xl mx-auto px-4 py-16">
      <div className="bg-white border border-[#E6E3DC] rounded-sm p-8 sm:p-10 text-center space-y-6">
        <div className="w-12 h-12 rounded-full bg-[#1F4E3D]/10 text-[#1F4E3D] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8C6D46]">
            Pedido Confirmado {mode === "demo" ? "· Modo Demostración" : ""}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-900 mt-1">
            Gracias por tu compra
          </h1>
          {email && (
            <p className="text-sm text-zinc-600 mt-2">
              Enviamos tu recibo y los detalles de seguimiento a{" "}
              <strong className="text-zinc-900">{email}</strong>.
            </p>
          )}
        </div>

        <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm p-5 text-left space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-500">Referencia de pago:</span>
            <span className="font-mono text-xs text-zinc-900">{sessionId}</span>
          </div>
          {total && (
            <div className="flex justify-between">
              <span className="text-zinc-500">Total pagado:</span>
              <span className="font-semibold text-zinc-900">${total} USD</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-zinc-500">Transportadora:</span>
            <span className="font-medium text-zinc-900">
              {carrier} · {service}
            </span>
          </div>
          {city && (
            <div className="flex justify-between">
              <span className="text-zinc-500">Destino:</span>
              <span className="text-zinc-900">{city}</span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-[#E6E3DC]">
            <span className="text-zinc-500">Número de guía:</span>
            <span className="font-mono font-semibold text-[#6B2D38]">
              {tracking}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            href={`/rastreo?carrier=${encodeURIComponent(carrier.toLowerCase())}&tracking=${encodeURIComponent(tracking)}`}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#6B2D38] hover:bg-[#57232C] text-white text-sm font-semibold rounded-sm"
          >
            <PackageSearch className="w-4 h-4" />
            Rastrear mi envío
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white border border-[#E6E3DC] hover:border-zinc-400 text-zinc-900 text-sm font-semibold rounded-sm"
          >
            Volver a la tienda
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm text-zinc-500">Cargando confirmación...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
