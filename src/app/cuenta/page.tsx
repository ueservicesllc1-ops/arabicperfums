"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  User,
  Award,
  Package,
  MapPin,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
} from "lucide-react";

interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  points: number;
  totalSpent: number;
  ordersCount: number;
  savedAddress?: {
    phone?: string;
    street1?: string;
    street2?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  };
}

interface OrderItem {
  sessionId: string;
  amountTotal: number;
  currency: string;
  paymentStatus: string;
  trackingNumber?: string;
  shippingCity?: string;
  pointsEarned?: number;
  createdAt: string;
}

export default function CuentaPage() {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [orders, setOrders] = useState<OrderItem[]>([]);

  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [address, setAddress] = useState({
    phone: "",
    street1: "",
    street2: "",
    city: "",
    state: "",
    zip: "",
    country: "US",
  });
  const [savingAddress, setSavingAddress] = useState(false);

  const loadMe = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
      setProfile(data.profile || null);
      setOrders(data.orders || []);
      if (data.profile?.savedAddress) {
        setAddress({
          phone: data.profile.savedAddress.phone || "",
          street1: data.profile.savedAddress.street1 || "",
          street2: data.profile.savedAddress.street2 || "",
          city: data.profile.savedAddress.city || "",
          state: data.profile.savedAddress.state || "",
          zip: data.profile.savedAddress.zip || "",
          country: data.profile.savedAddress.country || "US",
        });
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMe();
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const endpoint =
        authTab === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          displayName: name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "No se pudo iniciar sesión.");
        return;
      }
      await loadMe();
    } catch {
      setErrorMsg("Error de red al conectar con tu cuenta.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAddress(true);
    setSuccessMsg("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ savedAddress: address }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg("No se pudo guardar la dirección.");
        return;
      }
      setSuccessMsg("Dirección guardada en tu perfil.");
    } catch {
      setErrorMsg("Error al guardar dirección.");
    } finally {
      setSavingAddress(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/me", { method: "DELETE" });
    setAuthenticated(false);
    setProfile(null);
    setOrders([]);
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-zinc-500">
        Cargando tu cuenta...
      </div>
    );
  }

  if (!authenticated || !profile) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border border-[#E6E3DC] rounded-sm p-8 shadow-xs space-y-6">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8C6D46]">
              Club Arabic Perfums Rewards
            </p>
            <h1 className="font-serif text-3xl font-semibold text-zinc-900 mt-1">
              {authTab === "login" ? "Iniciar Sesión" : "Crear Cuenta"}
            </h1>
            <p className="text-xs text-zinc-500 mt-1">
              Acumula puntos en cada compra y rastrea todos tus pedidos.{" "}
              <strong className="text-[#6B2D38]">
                ¡50 puntos de bienvenida al registrarte!
              </strong>
            </p>
          </div>

          <div className="grid grid-cols-2 border border-[#E6E3DC] rounded-sm bg-[#F7F5F0] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setAuthTab("login");
                setErrorMsg("");
              }}
              className={`py-2 rounded-sm cursor-pointer transition-colors ${
                authTab === "login"
                  ? "bg-white text-zinc-900 shadow-2xs"
                  : "text-zinc-500"
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab("register");
                setErrorMsg("");
              }}
              className={`py-2 rounded-sm cursor-pointer transition-colors ${
                authTab === "register"
                  ? "bg-white text-zinc-900 shadow-2xs"
                  : "text-zinc-500"
              }`}
            >
              Registrarse
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-sm text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authTab === "register" && (
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Nombre completo
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. María Fernanda"
                  className="w-full h-10 px-3 text-sm bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Correo electrónico
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@ejemplo.com"
                className="w-full h-10 px-3 text-sm bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Contraseña
              </label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full h-10 px-3 text-sm bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full h-11 bg-[#6B2D38] hover:bg-[#522029] text-white text-sm font-semibold rounded-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <User className="w-4 h-4" />
              )}
              {authTab === "login" ? "Entrar a mi cuenta" : "Crear cuenta y ganar 50 pts"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const pointsUsdValue = (profile.points / 20).toFixed(2);
  const tier =
    profile.points >= 500
      ? "Platino"
      : profile.points >= 200
      ? "Oro"
      : "Plata";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E6E3DC]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8C6D46]">
            Mi Dashboard · Nivel {tier}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-900 mt-1">
            Hola, {profile.displayName}
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">{profile.email}</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/catalogo"
            className="px-4 py-2 bg-[#6B2D38] hover:bg-[#522029] text-white text-xs font-semibold rounded-sm inline-flex items-center gap-1.5"
          >
            Ir al catálogo
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 bg-[#F7F5F0] hover:bg-zinc-200 border border-[#E6E3DC] text-zinc-800 text-xs font-semibold rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Salir
          </button>
        </div>
      </div>

      {/* Rewards Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-[#161514] text-white rounded-sm p-6 space-y-2 border border-zinc-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E5C98B]">
              Puntos Rewards
            </span>
            <Award className="w-5 h-5 text-[#E5C98B]" />
          </div>
          <p className="font-serif text-4xl font-semibold text-white">
            {profile.points} pts
          </p>
          <p className="text-xs text-zinc-300">
            Equivalente a{" "}
            <strong className="text-[#E5C98B]">${pointsUsdValue} USD</strong>{" "}
            canjeables en el checkout (20 pts = $1 USD).
          </p>
        </div>

        <div className="bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm p-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C6D46]">
              Pedidos Realizados
            </span>
            <Package className="w-5 h-5 text-[#6B2D38]" />
          </div>
          <p className="font-serif text-4xl font-semibold text-zinc-900">
            {orders.length || profile.ordersCount}
          </p>
          <p className="text-xs text-zinc-600">
            Ganas 1 punto por cada $1 USD en tus compras.
          </p>
        </div>

        <div className="bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm p-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C6D46]">
              Nivel de Miembro
            </span>
            <CheckCircle2 className="w-5 h-5 text-[#1F4E3D]" />
          </div>
          <p className="font-serif text-4xl font-semibold text-zinc-900">
            {tier}
          </p>
          <p className="text-xs text-zinc-600">
            Acceso prioritario a lanzamientos árabes y nicho.
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 bg-[#1F4E3D]/10 border border-[#1F4E3D]/30 rounded-sm text-sm text-[#1F4E3D] font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-sm text-sm text-red-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Orders History */}
        <div className="lg:col-span-7 bg-white border border-[#E6E3DC] rounded-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E6E3DC] pb-3">
            <h2 className="font-serif text-2xl font-semibold text-zinc-900">
              Mis Pedidos
            </h2>
            <Link
              href="/rastreo"
              className="text-xs font-semibold text-[#6B2D38] hover:underline"
            >
              Rastrear guía →
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-zinc-500">
                Aún no tienes pedidos registrados con este correo.
              </p>
              <Link
                href="/catalogo"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#18181B] text-white text-xs font-semibold rounded-sm"
              >
                Explorar fragancias
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#E6E3DC]">
              {orders.map((ord) => (
                <div
                  key={ord.sessionId}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-mono text-xs text-zinc-500">
                      #{ord.sessionId.slice(-10)}
                    </p>
                    <p className="font-semibold text-zinc-900 mt-0.5">
                      ${ord.amountTotal.toFixed(2)} {ord.currency} ·{" "}
                      <span className="text-[#1F4E3D] capitalize">
                        {ord.paymentStatus}
                      </span>
                    </p>
                    {ord.createdAt && (
                      <p className="text-xs text-zinc-500">
                        {new Date(ord.createdAt).toLocaleDateString("es-ES", {
                          dateStyle: "medium",
                        })}
                        {ord.shippingCity ? ` · ${ord.shippingCity}` : ""}
                      </p>
                    )}
                  </div>

                  {ord.trackingNumber && (
                    <Link
                      href={`/rastreo?tracking=${encodeURIComponent(
                        ord.trackingNumber
                      )}`}
                      className="px-3 py-1.5 bg-[#F7F5F0] border border-[#E6E3DC] hover:border-[#6B2D38] rounded-sm text-xs font-semibold text-zinc-800 shrink-0"
                    >
                      Guía: {ord.trackingNumber}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Saved Address */}
        <div className="lg:col-span-5 bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E6E3DC] pb-3">
            <MapPin className="w-5 h-5 text-[#6B2D38]" />
            <h2 className="font-serif text-2xl font-semibold text-zinc-900">
              Dirección Guardada
            </h2>
          </div>

          <form onSubmit={handleSaveAddress} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-zinc-700 mb-1">
                Teléfono
              </label>
              <input
                type="tel"
                value={address.phone}
                onChange={(e) =>
                  setAddress({ ...address, phone: e.target.value })
                }
                placeholder="+1 305 555 0199"
                className="w-full h-9 px-3 bg-white border border-[#E6E3DC] rounded-sm"
              />
            </div>

            <div>
              <label className="block font-semibold text-zinc-700 mb-1">
                Calle y número
              </label>
              <input
                type="text"
                value={address.street1}
                onChange={(e) =>
                  setAddress({ ...address, street1: e.target.value })
                }
                placeholder="123 Main St"
                className="w-full h-9 px-3 bg-white border border-[#E6E3DC] rounded-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold text-zinc-700 mb-1">
                  Ciudad
                </label>
                <input
                  type="text"
                  value={address.city}
                  onChange={(e) =>
                    setAddress({ ...address, city: e.target.value })
                  }
                  className="w-full h-9 px-3 bg-white border border-[#E6E3DC] rounded-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-zinc-700 mb-1">
                  Estado
                </label>
                <input
                  type="text"
                  value={address.state}
                  onChange={(e) =>
                    setAddress({ ...address, state: e.target.value })
                  }
                  className="w-full h-9 px-3 bg-white border border-[#E6E3DC] rounded-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold text-zinc-700 mb-1">
                  Código Postal
                </label>
                <input
                  type="text"
                  value={address.zip}
                  onChange={(e) =>
                    setAddress({ ...address, zip: e.target.value })
                  }
                  className="w-full h-9 px-3 bg-white border border-[#E6E3DC] rounded-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-zinc-700 mb-1">
                  País
                </label>
                <select
                  value={address.country}
                  onChange={(e) =>
                    setAddress({ ...address, country: e.target.value })
                  }
                  className="w-full h-9 px-3 bg-white border border-[#E6E3DC] rounded-sm"
                >
                  <option value="US">Estados Unidos (US)</option>
                  <option value="MX">México (MX)</option>
                  <option value="ES">España (ES)</option>
                  <option value="CO">Colombia (CO)</option>
                  <option value="CA">Canadá (CA)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingAddress}
              className="w-full py-2.5 bg-[#18181B] hover:bg-zinc-800 text-white font-semibold rounded-sm cursor-pointer mt-2"
            >
              {savingAddress ? "Guardando..." : "Guardar dirección"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
