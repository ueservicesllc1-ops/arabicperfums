"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PackageSearch, Truck, CheckCircle2, Loader2 } from "lucide-react";

interface TrackingEvent {
  status: string;
  details: string;
  date: string;
  location: string;
}

interface TrackingResult {
  mode: "live" | "demo";
  carrier: string;
  trackingNumber: string;
  eta?: string;
  status: string;
  statusDetails: string;
  history: TrackingEvent[];
}

function TrackingContent() {
  const searchParams = useSearchParams();
  const [carrier, setCarrier] = useState(searchParams.get("carrier") || "usps");
  const [tracking, setTracking] = useState(
    searchParams.get("tracking") || "94001118992238410293"
  );
  const [result, setResult] = useState<TrackingResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchTracking = async (c: string, t: string) => {
    if (!t.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/shipping/track?carrier=${encodeURIComponent(c)}&tracking=${encodeURIComponent(t.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se encontró el envío.");
        return;
      }
      setResult(data);
    } catch {
      setError("No se pudo consultar el rastreo en este momento.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchParams.get("tracking")) {
      fetchTracking(carrier, tracking);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTracking(carrier, tracking);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8C6D46]">
          Seguimiento de Pedidos
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-900 mt-1">
          Rastrear Pedido
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          Consulta el estado en tiempo real de tu paquete con USPS, UPS, FedEx o
          DHL.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E6E3DC] rounded-sm p-5 flex flex-col sm:flex-row gap-3 mb-8"
      >
        <select
          value={carrier}
          onChange={(e) => setCarrier(e.target.value)}
          className="h-11 px-3 text-sm bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm"
        >
          <option value="usps">USPS</option>
          <option value="ups">UPS</option>
          <option value="fedex">FedEx</option>
          <option value="dhl_express">DHL Express</option>
        </select>

        <input
          type="text"
          value={tracking}
          onChange={(e) => setTracking(e.target.value)}
          placeholder="Número de guía (ej. 94001118992238410293)"
          className="flex-1 h-11 px-4 text-sm bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
        />

        <button
          type="submit"
          disabled={loading}
          className="h-11 px-6 bg-[#6B2D38] hover:bg-[#57232C] text-white text-sm font-semibold rounded-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <PackageSearch className="w-4 h-4" />
          )}
          Consultar
        </button>
      </form>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-sm text-red-800 rounded-sm mb-6">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E3DC] pb-4">
            <div className="flex items-center gap-3">
              <Truck className="w-5 h-5 text-[#6B2D38]" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  {result.carrier} · Guía {result.trackingNumber}
                </p>
                <p className="text-base font-semibold text-zinc-900">
                  {result.statusDetails}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider bg-white border border-[#E6E3DC] rounded-sm text-zinc-700">
              {result.mode === "live" ? "En vivo" : "Seguimiento Demo"}
            </span>
          </div>

          <div className="space-y-4">
            {result.history.map((event, idx) => (
              <div key={idx} className="flex gap-3.5 items-start">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 mt-1 ${
                    idx === 0 ? "text-[#6B2D38]" : "text-zinc-400"
                  }`}
                />
                <div className="flex-1 pb-4 border-b border-[#E6E3DC]/70 last:border-0 last:pb-0">
                  <p className="text-sm font-semibold text-zinc-900">
                    {event.details}
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {event.location ? `${event.location} · ` : ""}
                    {new Date(event.date).toLocaleString("es-ES", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function RastreoPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm text-zinc-500">Cargando rastreo...</div>}>
      <TrackingContent />
    </Suspense>
  );
}
