"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

function VerificarContent() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [email, setEmail] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setErrorMsg("No se encontró el token de verificación.");
      return;
    }

    fetch(`/api/auth/verify?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) {
          setStatus("ok");
          setEmail(data.email || "");
        } else {
          setStatus("error");
          setErrorMsg(data.error || "Enlace inválido.");
        }
      })
      .catch(() => {
        setStatus("error");
        setErrorMsg("Error de red al verificar.");
      });
  }, [token]);

  return (
    <div className="max-w-md mx-auto px-4 py-20">
      <div className="bg-white border border-[#E6E3DC] rounded-sm p-8 text-center space-y-5">
        {status === "loading" && (
          <>
            <Loader2 className="w-8 h-8 animate-spin text-[#6B2D38] mx-auto" />
            <p className="text-sm text-zinc-600">Verificando tu correo...</p>
          </>
        )}

        {status === "ok" && (
          <>
            <CheckCircle2 className="w-10 h-10 text-[#1F4E3D] mx-auto" />
            <h1 className="font-serif text-3xl font-semibold text-zinc-900">
              Correo Verificado
            </h1>
            <p className="text-sm text-zinc-600">
              Tu correo <strong>{email}</strong> quedó verificado
              correctamente. Ya puedes usar tus puntos Rewards.
            </p>
            <Link
              href="/cuenta"
              className="inline-block px-6 py-3 bg-[#6B2D38] text-white text-sm font-semibold rounded-sm"
            >
              Ir a Mi Cuenta
            </Link>
          </>
        )}

        {status === "error" && (
          <>
            <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
            <h1 className="font-serif text-2xl font-semibold text-zinc-900">
              No se pudo verificar
            </h1>
            <p className="text-sm text-zinc-600">{errorMsg}</p>
            <Link
              href="/cuenta"
              className="inline-block px-6 py-3 bg-[#18181B] text-white text-sm font-semibold rounded-sm"
            >
              Volver a Mi Cuenta
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function VerificarPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-zinc-500">
          Cargando verificación...
        </div>
      }
    >
      <VerificarContent />
    </Suspense>
  );
}
