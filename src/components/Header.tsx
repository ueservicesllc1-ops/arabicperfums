"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  ShieldCheck,
  Truck,
  PackageSearch,
  User,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";

const NAV_CATEGORIES = [
  { es: "Inicio", en: "Home", href: "/" },
  { es: "Catálogo Completo", en: "Full Catalog", href: "/catalogo" },
  {
    es: "Árabes & Oud",
    en: "Arabic & Oud",
    href: "/catalogo?category=%C3%81rabes%20%26%20Oud",
  },
  {
    es: "Alta Perfumería Nicho",
    en: "Niche Perfumery",
    href: "/catalogo?category=Nicho",
  },
  {
    es: "Orientales & Especiados",
    en: "Oriental & Spicy",
    href: "/catalogo?category=Orientales%20%26%20Especiados",
  },
  {
    es: "Florales & Ámbar",
    en: "Floral & Amber",
    href: "/catalogo?category=Florales%20%26%20%C3%81mbar",
  },
  {
    es: "Sets de Regalo",
    en: "Gift Sets",
    href: "/catalogo?category=Sets%20de%20Regalo",
  },
];

export function Header() {
  const { totalItems, subtotal } = useCart();
  const { lang, setLang, t } = useLanguage();
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/catalogo?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/catalogo");
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E6E3DC] shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
      {/* Top utility bar */}
      <div className="bg-[#141413] text-[#FAF9F6] text-[11px] py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5 tracking-wide">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C5A368]" />
              {t(
                "100% Fragancias Originales Selladas",
                "100% Authentic Sealed Fragrances"
              )}
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 text-zinc-300">
              <Truck className="w-3.5 h-3.5 text-[#C5A368]" />
              {t(
                "Envío estándar gratis desde $99 USD · Despacho en 24h",
                "Free standard shipping over $99 USD · Ships in 24h"
              )}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-zinc-300 hidden sm:inline">
              {t("Código", "Code")}{" "}
              <span className="font-semibold text-[#E5C98B] tracking-wider">
                BIENVENIDO10
              </span>{" "}
              · {t("10% DTO. primera compra", "10% OFF first order")}
            </span>

            {/* Switch ES / EN */}
            <div
              className="inline-flex items-center border border-zinc-700 rounded-sm overflow-hidden text-[10px] font-bold"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => setLang("es")}
                className={`px-2 py-0.5 cursor-pointer transition-colors ${
                  lang === "es"
                    ? "bg-[#6B2D38] text-white"
                    : "bg-transparent text-zinc-400 hover:text-white"
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-2 py-0.5 cursor-pointer transition-colors ${
                  lang === "en"
                    ? "bg-[#6B2D38] text-white"
                    : "bg-transparent text-zinc-400 hover:text-white"
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] sm:h-20 flex items-center justify-between gap-4 sm:gap-6">
        <Link href="/" className="flex items-center shrink-0">
          <img
            src="/images/logo-arabic-perfums.png"
            alt="Arabic Perfums"
            className="h-13 sm:h-16 w-auto object-contain"
          />
        </Link>

        {/* Search bar */}
        <form
          onSubmit={handleSearch}
          className="hidden md:flex flex-1 max-w-lg relative"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(
              "Buscar perfume, casa o nota (Lattafa, Oud, Vainilla, Tom Ford)...",
              "Search perfume, brand or note (Lattafa, Oud, Vanilla, Tom Ford)..."
            )}
            className="w-full h-10 pl-4 pr-11 text-sm bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:bg-white focus:border-[#18181B] transition-colors"
          />
          <button
            type="submit"
            aria-label={t("Buscar", "Search")}
            className="absolute right-0 top-0 h-10 w-10 flex items-center justify-center text-zinc-500 hover:text-zinc-900 cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        {/* Right Actions */}
        <div className="flex items-center gap-3 sm:gap-5 text-sm">
          <Link
            href="/catalogo"
            className="lg:hidden text-xs font-semibold text-zinc-700 hover:text-[#6B2D38]"
          >
            {t("Catálogo", "Catalog")}
          </Link>

          <Link
            href="/rastreo"
            className="inline-flex items-center gap-1.5 text-zinc-700 hover:text-[#6B2D38] font-medium transition-colors text-xs sm:text-sm"
          >
            <PackageSearch className="w-4 h-4" />
            <span className="hidden sm:inline">
              {t("Rastrear Envío", "Track Order")}
            </span>
          </Link>

          <Link
            href="/cuenta"
            className="inline-flex items-center gap-1.5 text-zinc-700 hover:text-[#6B2D38] font-medium transition-colors text-xs sm:text-sm"
          >
            <User className="w-4 h-4" />
            <span className="hidden sm:inline">
              {t("Mi Cuenta", "My Account")}
            </span>
          </Link>

          <Link
            href="/carrito"
            className="relative inline-flex items-center gap-2.5 px-3.5 py-2 border border-[#E6E3DC] bg-[#F7F5F0] hover:bg-white hover:border-zinc-400 rounded-sm text-zinc-900 font-medium transition-all"
          >
            <ShoppingBag className="w-4 h-4 text-[#6B2D38]" />
            <span className="hidden sm:inline text-xs font-semibold">
              {totalItems > 0 ? `$${subtotal.toFixed(2)}` : t("Carrito", "Bag")}
            </span>
            <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 text-[11px] font-bold bg-[#6B2D38] text-white rounded-full">
              {totalItems}
            </span>
          </Link>
        </div>
      </div>

      {/* Sub-navigation Category Bar */}
      <nav className="hidden lg:block bg-[#F7F5F0] border-t border-[#E6E3DC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center justify-between text-xs">
          <div className="flex items-center gap-7">
            {NAV_CATEGORIES.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="font-medium text-zinc-700 hover:text-[#6B2D38] tracking-wide transition-colors"
              >
                {t(item.es, item.en)}
              </Link>
            ))}
          </div>
          <span className="text-[11px] text-zinc-500">
            {t("Pago seguro", "Secure checkout")}{" "}
            <strong className="text-zinc-800">
              {t("SSL Encriptado", "SSL Encrypted")}
            </strong>
          </span>
        </div>
      </nav>
    </header>
  );
}
