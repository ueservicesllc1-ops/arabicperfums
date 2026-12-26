"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Lock,
  Truck,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Loader2,
  Award,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { trackMetaEvent } from "@/lib/metaPixel";
import { ShippingAddress, ShippingRate } from "@/types/store";

export default function CheckoutPage() {
  const { t } = useLanguage();
  const { items, subtotal, totalWeightOz } = useCart();
  const checkoutTrackedRef = useRef(false);

  useEffect(() => {
    if (checkoutTrackedRef.current || items.length === 0) return;
    checkoutTrackedRef.current = true;
    const totalQty = items.reduce((s, i) => s + i.quantity, 0);
    trackMetaEvent("InitiateCheckout", {
      content_ids: items.map((i) => i.productId),
      content_type: "product",
      num_items: totalQty,
      value: Math.round(subtotal * 100) / 100,
      currency: "USD",
    });
  }, [items, subtotal]);

  const [address, setAddress] = useState<ShippingAddress>({
    name: "",
    email: "",
    phone: "",
    street1: "",
    street2: "",
    city: "",
    state: "",
    zip: "",
    country: "US",
  });

  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [ratesMode, setRatesMode] = useState<"live" | "demo" | null>(null);
  const [selectedRate, setSelectedRate] = useState<ShippingRate | null>(null);
  const [loadingRates, setLoadingRates] = useState(false);
  const [addressValidation, setAddressValidation] = useState<{
    isValid: boolean;
    messages: string[];
    normalizedAddress?: {
      street1: string;
      city: string;
      state: string;
      zip: string;
      country: string;
    };
  } | null>(null);
  const [addressChoice, setAddressChoice] = useState<
    "pending" | "suggested" | "original"
  >("pending");

  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState("");
  const [promoMessage, setPromoMessage] = useState("");
  const [packageProtection, setPackageProtection] = useState(true);

  const [userPoints, setUserPoints] = useState(0);
  const [redeemPoints, setRedeemPoints] = useState(false);

  // Programar recordatorio de carrito abandonado (1 hora) cuando el cliente ingresa su correo en checkout
  useEffect(() => {
    if (!address.email || !address.email.includes("@") || items.length === 0) {
      return;
    }
    const timer = setTimeout(() => {
      fetch("/api/cart/abandoned", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: address.email,
          customerName: address.name,
          items: items.map((i) => ({
            brand: i.brand,
            name: i.name,
            sizeMl: i.sizeMl,
            quantity: i.quantity,
            price: i.price,
          })),
          subtotal,
        }),
      }).catch(() => {});
    }, 2000);
    return () => clearTimeout(timer);
  }, [address.email, address.name, items, subtotal]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.authenticated && data.profile) {
          setUserPoints(data.profile.points || 0);
          const sa = data.profile.savedAddress || {};
          setAddress((prev) => ({
            ...prev,
            name: prev.name || data.profile.displayName || "",
            email: prev.email || data.profile.email || "",
            phone: prev.phone || sa.phone || "",
            street1: prev.street1 || sa.street1 || "",
            street2: prev.street2 || sa.street2 || "",
            city: prev.city || sa.city || "",
            state: prev.state || sa.state || "",
            zip: prev.zip || sa.zip || "",
            country: sa.country || prev.country || "US",
          }));
        }
      })
      .catch(() => {});
  }, []);

  const [submittingCheckout, setSubmittingCheckout] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const discountAmount =
    appliedPromo === "BIENVENIDO10" ? Math.round(subtotal * 0.1 * 100) / 100 : 0;
  const maxPointsDiscount = Math.min(
    Math.floor((subtotal - discountAmount) * 0.5),
    Math.floor(userPoints / 20)
  );
  const pointsDiscount = redeemPoints ? maxPointsDiscount : 0;
  const discountedSubtotal = Math.max(
    0,
    subtotal - discountAmount - pointsDiscount
  );

  const qualifiesFreeStandard =
    discountedSubtotal >= 99 && selectedRate && selectedRate.amount <= 15;
  const shippingCost = selectedRate
    ? qualifiesFreeStandard
      ? 0
      : selectedRate.amount
    : 0;
  const handlingFee = 2.0;
  const eligibleForProtectionAddon = discountedSubtotal >= 99;
  const protectionFee =
    eligibleForProtectionAddon && packageProtection ? 5.0 : 0;

  const grandTotal =
    discountedSubtotal + shippingCost + handlingFee + protectionFee;

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (code === "BIENVENIDO10") {
      setAppliedPromo(code);
      setPromoMessage("Código aplicado: 10% de descuento.");
    } else {
      setAppliedPromo("");
      setPromoMessage("Código no válido. Prueba BIENVENIDO10.");
    }
  };

  const handleCalculateRates = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoadingRates(true);

    try {
      const res = await fetch("/api/shipping/rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address,
          items: items.map((i) => ({
            weightOz: i.weightOz,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Error al cotizar envío.");
        return;
      }
      setRates(data.rates || []);
      setRatesMode(data.mode || "demo");
      setAddressValidation(data.addressValidation || null);

      const norm = data.addressValidation?.normalizedAddress;
      if (data.addressValidation?.isValid && norm) {
        const hasDiff =
          norm.street1.toLowerCase() !== address.street1.trim().toLowerCase() ||
          norm.city.toLowerCase() !== address.city.trim().toLowerCase() ||
          norm.state.toLowerCase() !== address.state.trim().toLowerCase() ||
          norm.zip.toLowerCase() !== address.zip.trim().toLowerCase();
        setAddressChoice(hasDiff ? "pending" : "suggested");
      } else {
        setAddressChoice("original");
      }

      if (data.addressValidation && !data.addressValidation.isValid) {
        setErrorMsg(
          data.addressValidation.messages?.[0] ||
            "Detectamos un error en la dirección. Verifica calle, ciudad y código postal."
        );
      }
      if (data.rates?.length > 0) {
        setSelectedRate(data.rates[0]);
      }
    } catch {
      setErrorMsg("Error de red al consultar tarifas de envío.");
    } finally {
      setLoadingRates(false);
    }
  };

  const handleStripeCheckout = async () => {
    setErrorMsg("");

    if (!address.name || !address.email || !address.street1 || !address.zip) {
      setErrorMsg("Completa tus datos de contacto y dirección de envío.");
      return;
    }
    if (!selectedRate) {
      setErrorMsg("Primero cotiza y selecciona un método de envío.");
      return;
    }

    setSubmittingCheckout(true);
    try {
      const res = await fetch("/api/checkout/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
          address,
          selectedRate,
          packageProtection: eligibleForProtectionAddon && packageProtection,
          redeemPoints: redeemPoints ? pointsDiscount * 20 : 0,
          promoCode: appliedPromo,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "No se pudo iniciar el pago.");
        setSubmittingCheckout(false);
        return;
      }
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setErrorMsg("No se pudo iniciar la pasarela de pago.");
      setSubmittingCheckout(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-semibold text-zinc-900 mb-2">
          Tu bolsa está vacía
        </h1>
        <p className="text-sm text-zinc-500 mb-6">
          Agrega una fragancia antes de pasar al checkout.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#18181B] text-white text-sm font-semibold rounded-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        href="/carrito"
        className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 hover:text-zinc-900 mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Volver al carrito
      </Link>

      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-900 mb-8">
        {t("Checkout & Envío Asegurado", "Checkout & Insured Shipping")}
      </h1>

      {errorMsg && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-sm flex items-center gap-2.5 text-sm text-red-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Shipping Address & Shippo Rates */}
        <div className="lg:col-span-7 space-y-8">
          <form
            onSubmit={handleCalculateRates}
            className="bg-white border border-[#E6E3DC] rounded-sm p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#E6E3DC] pb-3">
              <h2 className="font-serif text-xl font-semibold text-zinc-900">
                {t("1. Dirección de Envío", "1. Shipping Address")}
              </h2>
              <span className="text-xs text-zinc-500">
                Peso estimado: {(totalWeightOz + 4).toFixed(1)} oz
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Nombre completo *
                </label>
                <input
                  required
                  type="text"
                  value={address.name}
                  onChange={(e) =>
                    setAddress({ ...address, name: e.target.value })
                  }
                  placeholder="Ej. Carlos Mendoza"
                  className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Correo electrónico *
                </label>
                <input
                  required
                  type="email"
                  value={address.email}
                  onChange={(e) =>
                    setAddress({ ...address, email: e.target.value })
                  }
                  placeholder="correo@ejemplo.com"
                  className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Teléfono *
                </label>
                <input
                  required
                  type="tel"
                  value={address.phone}
                  onChange={(e) =>
                    setAddress({ ...address, phone: e.target.value })
                  }
                  placeholder="+1 305 555 0199"
                  className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Calle y número *
                </label>
                <input
                  required
                  type="text"
                  value={address.street1}
                  onChange={(e) =>
                    setAddress({ ...address, street1: e.target.value })
                  }
                  placeholder="742 Evergreen Terrace"
                  className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Departamento / Suite (opcional)
                </label>
                <input
                  type="text"
                  value={address.street2}
                  onChange={(e) =>
                    setAddress({ ...address, street2: e.target.value })
                  }
                  placeholder="Apt 4B"
                  className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Ciudad *
                </label>
                <input
                  required
                  type="text"
                  value={address.city}
                  onChange={(e) =>
                    setAddress({ ...address, city: e.target.value })
                  }
                  placeholder="Miami"
                  className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Estado / Provincia *
                </label>
                <input
                  required
                  type="text"
                  value={address.state}
                  onChange={(e) =>
                    setAddress({ ...address, state: e.target.value })
                  }
                  placeholder="FL"
                  className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Código Postal *
                </label>
                <input
                  required
                  type="text"
                  value={address.zip}
                  onChange={(e) =>
                    setAddress({ ...address, zip: e.target.value })
                  }
                  placeholder="33131"
                  className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  País *
                </label>
                <select
                  value={address.country}
                  onChange={(e) =>
                    setAddress({ ...address, country: e.target.value })
                  }
                  className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
                >
                  <option value="US">Estados Unidos (US)</option>
                  <option value="MX">México (MX)</option>
                  <option value="ES">España (ES)</option>
                  <option value="CO">Colombia (CO)</option>
                  <option value="CA">Canadá (CA)</option>
                </select>
              </div>
            </div>

            {addressValidation && addressValidation.isValid && addressValidation.normalizedAddress && (
              <div className="p-4 bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1F4E3D]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {addressChoice === "suggested"
                    ? "Dirección verificada y aplicada correctamente."
                    : addressChoice === "original"
                    ? "Se mantendrá la dirección original que ingresaste."
                    : "Sugerimos esta dirección estandarizada para entrega:"}
                </div>

                {addressChoice === "pending" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-white border border-[#6B2D38] rounded-sm space-y-2">
                      <p className="font-semibold text-[#6B2D38] uppercase tracking-wider text-[10px]">
                        Dirección Sugerida (Recomendada)
                      </p>
                      <p className="text-zinc-800">
                        {addressValidation.normalizedAddress.street1}
                        <br />
                        {addressValidation.normalizedAddress.city},{" "}
                        {addressValidation.normalizedAddress.state}{" "}
                        {addressValidation.normalizedAddress.zip}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setAddress((prev) => ({
                            ...prev,
                            ...addressValidation.normalizedAddress!,
                          }));
                          setAddressChoice("suggested");
                        }}
                        className="w-full py-1.5 bg-[#6B2D38] hover:bg-[#522029] text-white font-semibold rounded-sm cursor-pointer"
                      >
                        Usar esta dirección
                      </button>
                    </div>

                    <div className="p-3 bg-white border border-[#E6E3DC] rounded-sm space-y-2">
                      <p className="font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">
                        La que escribiste
                      </p>
                      <p className="text-zinc-800">
                        {address.street1}
                        <br />
                        {address.city}, {address.state} {address.zip}
                      </p>
                      <button
                        type="button"
                        onClick={() => setAddressChoice("original")}
                        className="w-full py-1.5 bg-[#F7F5F0] hover:bg-zinc-200 border border-[#E6E3DC] text-zinc-800 font-semibold rounded-sm cursor-pointer"
                      >
                        Mantener la mía
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loadingRates}
              className="w-full sm:w-auto px-6 py-2.5 bg-[#18181B] hover:bg-zinc-800 text-white text-xs font-semibold uppercase tracking-wider rounded-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loadingRates ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Calculando envío...
                </>
              ) : (
                <>
                  <Truck className="w-4 h-4" />
                  {t("Calcular tarifas de envío", "Calculate shipping rates")}
                </>
              )}
            </button>
          </form>

          {/* Step 2: Shippo Carrier Selection */}
          <div className="bg-white border border-[#E6E3DC] rounded-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E6E3DC] pb-3">
              <h2 className="font-serif text-xl font-semibold text-zinc-900">
                {t("2. Método de Envío", "2. Shipping Method")}
              </h2>
              {ratesMode && (
                <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-[#FAF9F6] border border-[#E6E3DC] text-zinc-600">
                  {ratesMode === "live" ? "Tarifas en vivo" : "Tarifas Demo"}
                </span>
              )}
            </div>

            {rates.length === 0 ? (
              <p className="text-sm text-zinc-500">
                Completa tu dirección y haz clic en &ldquo;Calcular tarifas de
                envío&rdquo; para ver las opciones disponibles de USPS, UPS,
                FedEx o DHL.
              </p>
            ) : (
              <div className="space-y-3">
                {rates.map((rate) => {
                  const isFree = discountedSubtotal >= 99 && rate.amount <= 15;
                  const isSelected = selectedRate?.objectId === rate.objectId;

                  return (
                    <label
                      key={rate.objectId}
                      className={`flex items-start justify-between gap-4 p-4 border rounded-sm cursor-pointer transition-colors ${
                        isSelected
                          ? "border-[#6B2D38] bg-[#FAF9F6]"
                          : "border-[#E6E3DC] hover:border-zinc-400"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="shippo_rate"
                          checked={isSelected}
                          onChange={() => setSelectedRate(rate)}
                          className="mt-1 accent-[#6B2D38]"
                        />
                        <div>
                          <p className="text-sm font-semibold text-zinc-900">
                            {rate.provider} — {rate.serviceName}
                          </p>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            {rate.durationTerms}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        {isFree ? (
                          <div>
                            <span className="text-sm font-bold text-[#1F4E3D]">
                              GRATIS
                            </span>
                            <p className="text-[11px] text-zinc-400 line-through">
                              ${rate.amount.toFixed(2)}
                            </p>
                          </div>
                        ) : (
                          <span className="text-sm font-bold text-zinc-900">
                            ${rate.amount.toFixed(2)} USD
                          </span>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Order Summary & Stripe Payment */}
        <div className="lg:col-span-5">
          <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm p-6 sticky top-28 space-y-5">
            <h2 className="font-serif text-xl font-semibold text-zinc-900 border-b border-[#E6E3DC] pb-3">
              {t("Resumen del Pedido", "Order Summary")}
            </h2>

            <div className="divide-y divide-[#E6E3DC] max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.variantId} className="py-3 flex justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      {item.brand}
                    </p>
                    <p className="text-sm font-medium text-zinc-900">
                      {item.name} ({item.sizeMl} ml) × {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-zinc-900 shrink-0">
                    ${(item.price * item.quantity).toFixed(2)}
                  </p>
                </div>
              ))}
            </div>

            {/* Promo code */}
            <form onSubmit={handleApplyPromo} className="flex gap-2 pt-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Código (ej. BIENVENIDO10)"
                className="flex-1 h-9 px-3 text-xs bg-white border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
              />
              <button
                type="submit"
                className="px-4 h-9 bg-white border border-[#E6E3DC] hover:border-zinc-400 text-xs font-semibold text-zinc-900 rounded-sm cursor-pointer"
              >
                Aplicar
              </button>
            </form>
            {promoMessage && (
              <p className="text-xs text-[#1F4E3D] font-medium">{promoMessage}</p>
            )}

            {/* Protección en Burbujas ($5.00 solo en pedidos >= $99 con envío gratis) */}
            {eligibleForProtectionAddon && (
              <div
                className={`border rounded-sm p-4 transition-colors ${
                  packageProtection
                    ? "bg-white border-[#6B2D38]"
                    : "bg-amber-50/70 border-amber-300"
                }`}
              >
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={packageProtection}
                    onChange={(e) => setPackageProtection(e.target.checked)}
                    className="mt-1 accent-[#6B2D38]"
                  />
                  <div className="flex-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-zinc-900">
                        Protección de Paquete en Burbujas
                      </span>
                      <span className="font-bold text-[#6B2D38]">
                        +$5.00 USD
                      </span>
                    </div>
                    <p className="text-zinc-600 mt-1 leading-relaxed">
                      Recubrimos todos tus perfumes en doble capa de burbujas
                      para asegurar que las cajas y frascos lleguen intactos.{" "}
                      <Link
                        href="/politica-de-envio"
                        className="underline text-zinc-800 hover:text-[#6B2D38]"
                      >
                        Ver política de envío
                      </Link>
                      .
                    </p>
                    {!packageProtection && (
                      <p className="text-amber-900 font-medium mt-1.5">
                        Aviso: Sin protección en burbujas, las cajas pueden
                        llegar dañadas y no nos responsabilizamos por golpes en
                        tránsito.
                      </p>
                    )}
                  </div>
                </label>
              </div>
            )}

            {/* Canjear Puntos Rewards */}
            {userPoints >= 20 && maxPointsDiscount >= 1 && (
              <label className="flex items-start gap-3 p-3.5 bg-white border border-[#E6E3DC] rounded-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={redeemPoints}
                  onChange={(e) => setRedeemPoints(e.target.checked)}
                  className="mt-0.5 accent-[#6B2D38]"
                />
                <div className="text-xs flex-1">
                  <div className="flex items-center justify-between font-semibold text-zinc-900">
                    <span className="inline-flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-[#8C6D46]" />
                      Canjear {pointsDiscount * 20} puntos Rewards
                    </span>
                    <span className="text-[#1F4E3D]">
                      -${pointsDiscount.toFixed(2)} USD
                    </span>
                  </div>
                  <p className="text-zinc-500 mt-0.5">
                    Tienes {userPoints} puntos disponibles.
                  </p>
                </div>
              </label>
            )}

            {/* Totals */}
            <div className="border-t border-[#E6E3DC] pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)} USD</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#1F4E3D] font-medium">
                  <span>Descuento ({appliedPromo})</span>
                  <span>-${discountAmount.toFixed(2)} USD</span>
                </div>
              )}
              {pointsDiscount > 0 && (
                <div className="flex justify-between text-[#1F4E3D] font-medium">
                  <span>Puntos Rewards canjeados</span>
                  <span>-${pointsDiscount.toFixed(2)} USD</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>Envío</span>
                <span>
                  {!selectedRate
                    ? "Por calcular"
                    : shippingCost === 0
                    ? "GRATIS"
                    : `$${shippingCost.toFixed(2)} USD`}
                </span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Manejo por pedido</span>
                <span>${handlingFee.toFixed(2)} USD</span>
              </div>
              {protectionFee > 0 && (
                <div className="flex justify-between text-zinc-600">
                  <span>Protección en burbujas</span>
                  <span>${protectionFee.toFixed(2)} USD</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-zinc-900 pt-2 border-t border-[#E6E3DC]">
                <span>Total</span>
                <span>${grandTotal.toFixed(2)} USD</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStripeCheckout}
              disabled={submittingCheckout}
              className="w-full py-3.5 px-4 bg-[#6B2D38] hover:bg-[#57232C] text-white text-sm font-semibold rounded-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {submittingCheckout ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Procesando pago...
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  {t("Pagar", "Pay")} ${grandTotal.toFixed(2)} USD
                </>
              )}
            </button>

            <div className="flex items-start gap-2 text-[11px] text-zinc-500 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 text-[#8C6D46] shrink-0 mt-0.5" />
              <span>
                Serás redirigido a nuestra pasarela de pago segura. Al confirmar
                tu compra, generaremos tu guía de rastreo automáticamente.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
