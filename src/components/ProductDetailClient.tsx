"use client";

import React, { useEffect, useRef, useState } from "react";
import { Star, ShieldCheck, Truck, ShoppingBag, Check } from "lucide-react";
import { Product } from "@/types/store";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { trackMetaEvent } from "@/lib/metaPixel";

export function ProductDetailClient({ product }: { product: Product }) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [imgSrc, setImgSrc] = useState(product.image);
  const { addItem } = useCart();
  const { t } = useLanguage();

  const variant = product.variants[selectedIdx] || product.variants[0];
  const trackedProductRef = useRef<string | null>(null);

  useEffect(() => {
    if (trackedProductRef.current === product.id) return;
    trackedProductRef.current = product.id;
    trackMetaEvent("ViewContent", {
      content_ids: [product.id],
      content_name: product.name,
      content_type: "product",
      value: variant.price,
      currency: "USD",
    });
  }, [product.id, product.name, variant.price]);
  const discount = Math.round(
    ((variant.retailPrice - variant.price) / variant.retailPrice) * 100
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
      {/* Left: Studio Image */}
      <div className="lg:col-span-6">
        <div className="bg-white border border-[#E6E3DC] rounded-sm aspect-square overflow-hidden relative flex items-center justify-center p-6">
          <img
            src={imgSrc}
            alt={`${product.brand} ${product.name}`}
            onError={() => setImgSrc("/images/perfume-oud-amber.jpg")}
            className="w-full h-full object-contain"
          />
          {product.badge && (
            <span className="absolute top-4 left-4 px-3 py-1 text-xs font-semibold uppercase tracking-wider bg-white border border-[#E6E3DC] text-zinc-800 rounded-sm">
              {product.badge}
            </span>
          )}
          {discount > 0 && (
            <span className="absolute top-4 right-4 px-3 py-1 text-xs font-semibold uppercase tracking-wider bg-[#6B2D38] text-white rounded-sm">
              Ahorra {discount}%
            </span>
          )}
        </div>
      </div>

      {/* Right: Specs & Purchase */}
      <div className="lg:col-span-6 flex flex-col">
        <div className="flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-[#8C6D46] font-semibold">
          <span>{product.brand}</span>
          <span>·</span>
          <span>{product.category}</span>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-900 mt-2">
          {product.name}
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          {product.concentration} · {product.gender} · Origen: {product.origin}
        </p>

        <div className="flex items-center gap-2 mt-4 pb-5 border-b border-[#E6E3DC]">
          <div className="flex items-center text-[#8C6D46]">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="w-4 h-4 fill-current" />
            ))}
          </div>
          <span className="text-sm font-semibold text-zinc-900">
            {product.rating.toFixed(1)}
          </span>
          <span className="text-sm text-zinc-500">
            ({product.reviewCount} reseñas verificadas)
          </span>
        </div>

        {/* Price */}
        <div className="py-5 border-b border-[#E6E3DC]">
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-zinc-900">
              ${variant.price.toFixed(2)} USD
            </span>
            {variant.retailPrice > variant.price && (
              <span className="text-base text-zinc-400 line-through">
                PVP ${variant.retailPrice.toFixed(2)}
              </span>
            )}
          </div>
          <p className="text-xs text-[#1F4E3D] font-medium mt-1 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            En stock ({variant.stock} unidades) · SKU: {variant.sku}
          </p>
        </div>

        {/* Size selection */}
        <div className="py-5 border-b border-[#E6E3DC]">
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-3">
            Selecciona el tamaño (ml)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {product.variants.map((v, idx) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`p-3 text-left border rounded-sm transition-colors cursor-pointer ${
                  idx === selectedIdx
                    ? "border-[#18181B] bg-[#18181B] text-white"
                    : "border-[#E6E3DC] bg-[#FAF9F6] text-zinc-900 hover:border-zinc-400"
                }`}
              >
                <p className="text-sm font-semibold">{v.sizeMl} ml</p>
                <p
                  className={`text-xs mt-0.5 ${
                    idx === selectedIdx ? "text-zinc-300" : "text-zinc-500"
                  }`}
                >
                  ${v.price.toFixed(2)} USD
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Quantity + Add to cart */}
        <div className="py-5 flex items-center gap-3">
          <select
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            aria-label="Cantidad"
            className="h-12 px-3 bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm text-sm font-semibold text-zinc-900"
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                Cant: {n}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => addItem(product, variant, qty)}
            className="flex-1 h-12 px-6 bg-[#6B2D38] hover:bg-[#57232C] text-white text-sm font-semibold rounded-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            {t("Agregar a la bolsa", "Add to Bag")} — $
            {(variant.price * qty).toFixed(2)}
          </button>
        </div>

        {/* Description & Olfactory Pyramid */}
        <div className="mt-2 space-y-5">
          <p className="text-sm text-zinc-600 leading-relaxed">
            {product.description}
          </p>

          <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm p-5 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
              {t("Pirámide Olfativa", "Olfactory Pyramid")}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="font-semibold text-[#8C6D46] uppercase tracking-wider mb-1">
                  {t("Salida", "Top Notes")}
                </p>
                <p className="text-zinc-700">{product.notes.top.join(", ")}</p>
              </div>
              <div>
                <p className="font-semibold text-[#8C6D46] uppercase tracking-wider mb-1">
                  {t("Corazón", "Heart Notes")}
                </p>
                <p className="text-zinc-700">{product.notes.heart.join(", ")}</p>
              </div>
              <div>
                <p className="font-semibold text-[#8C6D46] uppercase tracking-wider mb-1">
                  {t("Fondo", "Base Notes")}
                </p>
                <p className="text-zinc-700">{product.notes.base.join(", ")}</p>
              </div>
            </div>
            <div className="pt-3 border-t border-[#E6E3DC] flex flex-wrap gap-6 text-xs text-zinc-600">
              <span>
                <strong className="text-zinc-900">
                  {t("Duración:", "Longevity:")}
                </strong>{" "}
                {product.longevity}
              </span>
              <span>
                <strong className="text-zinc-900">
                  {t("Estela:", "Sillage:")}
                </strong>{" "}
                {product.sillage}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 text-xs text-zinc-600 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#6B2D38]" />
              Garantía de autenticidad 100%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-[#6B2D38]" />
              Envío asegurado con USPS / UPS / FedEx
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
