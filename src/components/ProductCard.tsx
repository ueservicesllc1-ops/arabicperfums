"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Star, ShoppingBag } from "lucide-react";
import { Product } from "@/types/store";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";

export function ProductCard({ product }: { product: Product }) {
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const { addItem } = useCart();
  const { t } = useLanguage();

  if (imgFailed) return null;

  const variant = product.variants[selectedVariantIdx] || product.variants[0];
  const discountPercent = Math.round(
    ((variant.retailPrice - variant.price) / variant.retailPrice) * 100
  );

  const signatureNotes = [
    product.notes.top[0],
    product.notes.heart[0],
    product.notes.base[0],
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="group bg-white border border-[#E6E3DC] rounded-sm flex flex-col overflow-hidden hover:border-zinc-400 hover:shadow-[0_10px_28px_-12px_rgba(24,24,27,0.14)] transition-all duration-200">
      {/* Image Well */}
      <Link
        href={`/perfume/${product.slug}`}
        className="relative aspect-square bg-white border-b border-[#E6E3DC] overflow-hidden flex items-center justify-center p-3"
      >
        <img
          src={product.image}
          alt={`${product.brand} ${product.name}`}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain group-hover:scale-[1.04] transition-transform duration-500 ease-out"
        />

        {product.badge && (
          <span className="absolute top-3 left-3 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider bg-white/95 backdrop-blur-xs border border-[#E6E3DC] text-zinc-900 rounded-sm shadow-2xs">
            {product.badge}
          </span>
        )}

        {discountPercent > 0 && (
          <span className="absolute top-3 right-3 px-2 py-1 text-[10px] font-bold uppercase tracking-wider bg-[#6B2D38] text-white rounded-sm shadow-2xs">
            -{discountPercent}%
          </span>
        )}

        <div className="absolute inset-x-0 bottom-0 px-3 py-2 bg-gradient-to-t from-black/45 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <p className="text-[11px] font-medium text-white tracking-wide truncate">
            {t("Notas", "Notes")}: {signatureNotes}
          </p>
        </div>
      </Link>

      {/* Content */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#8C6D46]">
            {product.brand}
          </span>
          <span className="text-[11px] text-zinc-500 font-medium">
            {product.gender}
          </span>
        </div>

        <Link
          href={`/perfume/${product.slug}`}
          className="font-serif text-[20px] font-semibold text-zinc-900 hover:text-[#6B2D38] leading-tight line-clamp-1 transition-colors"
        >
          {product.name}
        </Link>

        <p className="text-xs text-zinc-500 mt-1 line-clamp-1">
          {product.concentration} · {product.subtitle}
        </p>

        {/* Rating */}
        <div className="flex items-center gap-1.5 mt-2.5">
          <div className="flex items-center text-[#B08947]">
            <Star className="w-3.5 h-3.5 fill-current" />
            <span className="text-xs font-semibold text-zinc-800 ml-1">
              {product.rating.toFixed(1)}
            </span>
          </div>
          <span className="text-xs text-zinc-400">
            ({product.reviewCount})
          </span>
          <span className="text-zinc-300 text-xs">·</span>
          <span className="text-[11px] text-zinc-500 truncate">
            {product.longevity}
          </span>
        </div>

        {/* Size pills */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {product.variants.map((v, idx) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedVariantIdx(idx)}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-sm border transition-colors cursor-pointer ${
                idx === selectedVariantIdx
                  ? "border-[#18181B] bg-[#18181B] text-white"
                  : "border-[#E6E3DC] bg-[#F7F5F0] text-zinc-700 hover:border-zinc-400"
              }`}
            >
              {v.sizeMl} ml
            </button>
          ))}
        </div>

        {/* Price & CTA */}
        <div className="mt-auto pt-4 flex items-end justify-between gap-2 border-t border-[#E6E3DC]/80 mt-4">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-zinc-900 tracking-tight">
                ${variant.price.toFixed(2)}
              </span>
              {variant.retailPrice > variant.price && (
                <span className="text-xs text-zinc-400 line-through">
                  ${variant.retailPrice.toFixed(2)}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#1F4E3D] font-semibold">
              {t("En stock · Envío 24h", "In stock · Ships 24h")}
            </p>
          </div>

          <button
            type="button"
            onClick={() => addItem(product, variant, 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#6B2D38] hover:bg-[#522029] text-white text-xs font-semibold rounded-sm transition-colors cursor-pointer shadow-2xs"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {t("Agregar", "Add")}
          </button>
        </div>
      </div>
    </article>
  );
}
