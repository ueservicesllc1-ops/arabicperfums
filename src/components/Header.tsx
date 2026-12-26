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

const NAV_CATEGORIES = [
  { label: "Inicio", href: "/" },
  { label: "Catálogo Completo", href: "/catalogo" },
  {
    label: "Árabes & Oud",
    href: "/catalogo?category=%C3%81rabes%20%26%20Oud",
  },
  { label: "Alta Perfumería Nicho", href: "/catalogo?category=Nicho" },
  {
    label: "Orientales & Especiados",
    href: "/catalogo?category=Orientales%20%26%20Especiados",
  },
  {
    label: "Florales & Ámbar",
    href: "/catalogo?category=Florales%20%26%20%C3%81mbar",
  },
  { label: "Sets de Regalo", href: "/catalogo?category=Sets%20de%20Regalo" },
];

export function Header() {
  const { totalItems, subtotal } = useCart();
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
              100% Fragancias Originales Selladas
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 text-zinc-300">
              <Truck className="w-3.5 h-3.5 text-[#C5A368]" />
              Envío estándar gratis desde $99 USD · Despacho en 24h
            </span>
          </div>
          <div className="text-zinc-300">
            Código{" "}
            <span className="font-semibold text-[#E5C98B] tracking-wider">
              BIENVENIDO10
            </span>{" "}
            · 10% DTO. primera compra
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
            placeholder="Buscar perfume, casa o nota (Lattafa, Oud, Vainilla, Tom Ford)..."
            className="w-full h-10 pl-4 pr-11 text-sm bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:bg-white focus:border-[#18181B] transition-colors"
          />
          <button
            type="submit"
            aria-label="Buscar"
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
            Catálogo
          </Link>

          <Link
            href="/rastreo"
            className="inline-flex items-center gap-1.5 text-zinc-700 hover:text-[#6B2D38] font-medium transition-colors text-xs sm:text-sm"
          >
            <PackageSearch className="w-4 h-4" />
            <span className="hidden sm:inline">Rastrear Envío</span>
          </Link>

          <Link
            href="/cuenta"
            className="inline-flex items-center gap-1.5 text-zinc-700 hover:text-[#6B2D38] font-medium transition-colors text-xs sm:text-sm"
          >
            <User className="w-4 h-4" />
            <span className="hidden sm:inline">Mi Cuenta</span>
          </Link>

          <Link
            href="/carrito"
            className="relative inline-flex items-center gap-2.5 px-3.5 py-2 border border-[#E6E3DC] bg-[#F7F5F0] hover:bg-white hover:border-zinc-400 rounded-sm text-zinc-900 font-medium transition-all"
          >
            <ShoppingBag className="w-4 h-4 text-[#6B2D38]" />
            <span className="hidden sm:inline text-xs font-semibold">
              {totalItems > 0 ? `$${subtotal.toFixed(2)}` : "Carrito"}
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
                key={item.label}
                href={item.href}
                className="font-medium text-zinc-700 hover:text-[#6B2D38] tracking-wide transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <span className="text-[11px] text-zinc-500">
            Pago seguro <strong className="text-zinc-800">SSL Encriptado</strong>
          </span>
        </div>
      </nav>
    </header>
  );
}
