"use client";

import React from "react";
import Link from "next/link";
import { X, Minus, Plus, Trash2, ArrowRight, ShieldCheck } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";

export function CartDrawer() {
  const { t } = useLanguage();
  const {
    items,
    isOpen,
    closeCart,
    removeItem,
    updateQuantity,
    subtotal,
    totalSavings,
  } = useCart();

  if (!isOpen) return null;

  const freeShippingThreshold = 99;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const progressPercent = Math.min(
    100,
    Math.round((subtotal / freeShippingThreshold) * 100)
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 transition-opacity"
        onClick={closeCart}
      />

      {/* Drawer */}
      <aside className="relative w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#E6E3DC]">
        <div className="px-6 py-4 border-b border-[#E6E3DC] flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl font-semibold text-zinc-900">
              {t("Tu Bolsa de Compra", "Your Shopping Bag")}
            </h2>
            <p className="text-xs text-zinc-500">
              {t(
                "Fragancias selladas · Despacho inmediato",
                "Factory-sealed fragrances · Immediate dispatch"
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Cerrar bolsa"
            className="p-2 text-zinc-500 hover:text-zinc-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping bar */}
        <div className="px-6 py-3 bg-[#FAF9F6] border-b border-[#E6E3DC]">
          <p className="text-xs text-zinc-700 mb-1.5">
            {remainingForFreeShipping === 0 ? (
              <span className="font-semibold text-[#1F4E3D]">
                ¡Has desbloqueado envío estándar gratis!
              </span>
            ) : (
              <>
                Te faltan{" "}
                <span className="font-semibold text-zinc-900">
                  ${remainingForFreeShipping.toFixed(2)} USD
                </span>{" "}
                para envío estándar gratis
              </>
            )}
          </p>
          <div className="w-full h-1.5 bg-[#E6E3DC] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#6B2D38] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#E6E3DC]">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <p className="font-serif text-lg text-zinc-900 mb-1">
                Tu bolsa está vacía
              </p>
              <p className="text-sm text-zinc-500 mb-6">
                Explora nuestra colección de perfumes árabes y de nicho.
              </p>
              <button
                type="button"
                onClick={closeCart}
                className="px-5 py-2.5 bg-[#18181B] text-white text-sm font-medium rounded-sm hover:bg-zinc-800 cursor-pointer"
              >
                Ver catálogo
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.variantId} className="py-4 flex gap-4">
                <Link
                  href={`/perfume/${item.slug}`}
                  onClick={closeCart}
                  className="w-20 h-24 bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm shrink-0 overflow-hidden flex items-center justify-center"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-contain p-1.5"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wider uppercase text-zinc-500">
                        {item.brand}
                      </p>
                      <Link
                        href={`/perfume/${item.slug}`}
                        onClick={closeCart}
                        className="text-sm font-semibold text-zinc-900 hover:text-[#6B2D38] line-clamp-1"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {item.sizeMl} ml · SKU {item.sku}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      aria-label="Eliminar producto"
                      className="text-zinc-400 hover:text-red-600 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#E6E3DC] rounded-sm">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.variantId, item.quantity - 1)
                        }
                        className="px-2 py-1 text-zinc-600 hover:text-zinc-900 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-medium text-zinc-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.variantId, item.quantity + 1)
                        }
                        className="px-2 py-1 text-zinc-600 hover:text-zinc-900 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-semibold text-zinc-900">
                        ${(item.price * item.quantity).toFixed(2)}
                      </p>
                      {item.retailPrice > item.price && (
                        <p className="text-[11px] text-zinc-400 line-through">
                          ${(item.retailPrice * item.quantity).toFixed(2)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-6 border-t border-[#E6E3DC] bg-[#FAF9F6] space-y-3">
            {totalSavings > 0 && (
              <div className="flex items-center justify-between text-xs text-[#1F4E3D] font-medium">
                <span>Ahorro total frente a PVP</span>
                <span>-${totalSavings.toFixed(2)} USD</span>
              </div>
            )}
            <div className="flex items-center justify-between text-base font-semibold text-zinc-900">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)} USD</span>
            </div>
            <p className="text-xs text-zinc-500">
              Tarifas de envío en tiempo real e impuestos se calculan en el
              checkout.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/carrito"
                onClick={closeCart}
                className="py-3 px-3 bg-white border border-[#E6E3DC] hover:border-zinc-400 text-zinc-900 text-xs font-semibold rounded-sm flex items-center justify-center transition-colors"
              >
                {t("Ver carrito", "View Bag")}
              </Link>
              <Link
                href="/checkout"
                onClick={closeCart}
                className="py-3 px-3 bg-[#6B2D38] hover:bg-[#57232C] text-white text-xs font-semibold rounded-sm flex items-center justify-center gap-1.5 transition-colors"
              >
                Checkout
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <p className="text-[11px] text-zinc-500 flex items-center justify-center gap-1.5 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#8C6D46]" />
              Pago seguro encriptado · Envío asegurado
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
