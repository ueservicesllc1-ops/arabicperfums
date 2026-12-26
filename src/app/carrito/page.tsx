"use client";

import React from "react";
import Link from "next/link";
import {
  Minus,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";

export default function CarritoPage() {
  const { t } = useLanguage();
  const {
    items,
    removeItem,
    updateQuantity,
    clearCart,
    subtotal,
    totalSavings,
    totalItems,
  } = useCart();

  const freeShippingThreshold = 99;
  const remaining = Math.max(0, freeShippingThreshold - subtotal);
  const progressPercent = Math.min(
    100,
    Math.round((subtotal / freeShippingThreshold) * 100)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E6E3DC]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8C6D46]">
            {t("Bolsa de Compra", "Shopping Bag")}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-900 mt-1">
            {t("Tu Carrito", "Your Bag")} ({totalItems}{" "}
            {totalItems === 1
              ? t("artículo", "item")
              : t("artículos", "items")})
          </h1>
        </div>
        <Link
          href="/catalogo"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {t("Seguir comprando", "Continue shopping")}
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="my-12 border border-[#E6E3DC] bg-[#F7F5F0] rounded-sm p-12 text-center max-w-2xl mx-auto">
          <h2 className="font-serif text-2xl font-semibold text-zinc-900 mb-2">
            Tu carrito está vacío
          </h2>
          <p className="text-sm text-zinc-600 mb-6">
            Explora nuestro catálogo de perfumes árabes, nicho y de diseñador
            para agregar tu próxima fragancia.
          </p>
          <Link
            href="/catalogo"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#6B2D38] hover:bg-[#522029] text-white text-sm font-semibold rounded-sm transition-colors"
          >
            Ir al Catálogo
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left: Items Table */}
          <div className="lg:col-span-8 space-y-4">
            {/* Free shipping progress */}
            <div className="bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm p-4">
              <div className="flex items-center gap-2 text-xs text-zinc-700 mb-2">
                <Truck className="w-4 h-4 text-[#6B2D38]" />
                {remaining === 0 ? (
                  <span className="font-semibold text-[#1F4E3D]">
                    ¡Tu pedido califica para envío estándar gratis!
                  </span>
                ) : (
                  <span>
                    Agrega{" "}
                    <strong className="text-zinc-900">
                      ${remaining.toFixed(2)} USD
                    </strong>{" "}
                    más para obtener envío estándar gratis.
                  </span>
                )}
              </div>
              <div className="w-full h-1.5 bg-[#E6E3DC] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#6B2D38] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Items */}
            <div className="bg-white border border-[#E6E3DC] rounded-sm divide-y divide-[#E6E3DC]">
              {items.map((item) => (
                <div
                  key={item.variantId}
                  className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5"
                >
                  <Link
                    href={`/perfume/${item.slug}`}
                    className="w-24 h-24 bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm overflow-hidden shrink-0"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8C6D46]">
                      {item.brand}
                    </p>
                    <Link
                      href={`/perfume/${item.slug}`}
                      className="font-serif text-xl font-semibold text-zinc-900 hover:text-[#6B2D38] block truncate"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-zinc-500 mt-1">
                      Presentación: <strong>{item.sizeMl} ml</strong> · SKU:{" "}
                      {item.sku}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-6">
                    <div className="inline-flex items-center border border-[#E6E3DC] rounded-sm bg-[#F7F5F0]">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.variantId, item.quantity - 1)
                        }
                        aria-label="Disminuir cantidad"
                        className="px-2.5 py-1.5 text-zinc-600 hover:text-zinc-900 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-semibold text-zinc-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.variantId, item.quantity + 1)
                        }
                        aria-label="Aumentar cantidad"
                        className="px-2.5 py-1.5 text-zinc-600 hover:text-zinc-900 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-20">
                      <p className="text-base font-bold text-zinc-900">
                        ${(item.price * item.quantity).toFixed(2)}
                      </p>
                      {item.retailPrice > item.price && (
                        <p className="text-xs text-zinc-400 line-through">
                          ${(item.retailPrice * item.quantity).toFixed(2)}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      aria-label="Eliminar producto"
                      className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={clearCart}
                className="text-xs text-zinc-500 hover:text-red-600 underline cursor-pointer"
              >
                Vaciar carrito
              </button>
            </div>
          </div>

          {/* Right: Summary */}
          <div className="lg:col-span-4">
            <div className="bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm p-6 sticky top-28 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-zinc-900 border-b border-[#E6E3DC] pb-3">
                Resumen de Compra
              </h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal ({totalItems} artículos)</span>
                  <span className="font-medium text-zinc-900">
                    ${subtotal.toFixed(2)} USD
                  </span>
                </div>
                {totalSavings > 0 && (
                  <div className="flex justify-between text-[#1F4E3D] font-medium">
                    <span>Ahorro frente a PVP</span>
                    <span>-${totalSavings.toFixed(2)} USD</span>
                  </div>
                )}
                <div className="flex justify-between text-zinc-600">
                  <span>Envío</span>
                  <span className="text-xs text-zinc-500">
                    Se calcula en Checkout
                  </span>
                </div>
              </div>

              <div className="border-t border-[#E6E3DC] pt-4 flex justify-between text-base font-bold text-zinc-900">
                <span>Subtotal estimado</span>
                <span>${subtotal.toFixed(2)} USD</span>
              </div>

              <Link
                href="/checkout"
                className="w-full py-3.5 px-4 bg-[#6B2D38] hover:bg-[#522029] text-white text-sm font-semibold rounded-sm flex items-center justify-center gap-2 transition-colors"
              >
                {t("Continuar al Checkout", "Proceed to Checkout")}
                <ArrowRight className="w-4 h-4" />
              </Link>

              <p className="text-[11px] text-zinc-500 flex items-center justify-center gap-1.5 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#8C6D46]" />
                Pago encriptado · Envío asegurado con rastreo
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
