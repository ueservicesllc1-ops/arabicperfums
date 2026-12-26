"use client";

import React, { useEffect, useState } from "react";
import {
  UploadCloud,
  Calculator,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ImageOff,
  ImagePlus,
  Lock,
  LogOut,
  Sparkles,
  X,
  DollarSign,
  Search,
} from "lucide-react";

interface MissingPhotoItem {
  id: string;
  brand: string;
  name: string;
  sku: string;
  costPrice: number;
  reason?: string;
}

const SAMPLE_CSV = `brand,name,sizeMl,costPrice,retailPrice,category,gender,imageUrl
LATTAFA,Bade'e Al Oud Amethyst,100,29.50,55.00,Árabes & Oud,Unisex,/images/perfume-oud-amber.jpg
ARMAF,Club de Nuit Urban Man Elixir,105,36.00,68.00,Árabes & Oud,Hombre,/images/perfume-noir-smoke.jpg
CREED,Aventus Eau de Parfum,100,245.00,495.00,Nicho,Hombre,/images/perfume-royal-gold.jpg`;

interface PrecioWebItem {
  id: string;
  brand: string;
  name: string;
  sku: string;
  image: string;
  currentWebPrice: number;
  customPrecioWeb: number | null;
}

interface FragranceNetResult {
  results: Array<{
    store?: string;
    title?: string;
    fragrancenetPrice: number;
    suggestedWebPrice: number;
    productUrl?: string;
  }>;
  url: string | null;
  directSearchUrl: string;
}

interface PreviewItem {
  id: string;
  brand: string;
  name: string;
  sizeMl: number;
  costPrice: number;
  stripeFee: number;
  sellingPrice: number;
  netProfit: number;
  image: string;
}

export default function AdminImportarPage() {
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [profitMarginUsd, setProfitMarginUsd] = useState(5);
  const [includeStripeFee, setIncludeStripeFee] = useState(true);
  const [uploadImagesToB2, setUploadImagesToB2] = useState(true);

  const [preview, setPreview] = useState<PreviewItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [missingPhotos, setMissingPhotos] = useState<MissingPhotoItem[]>([]);
  const [loadingMissing, setLoadingMissing] = useState(true);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [photoMsg, setPhotoMsg] = useState("");
  const [searchingId, setSearchingId] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<Record<string, string[]>>({});
  const [activeSearchItem, setActiveSearchItem] =
    useState<MissingPhotoItem | null>(null);

  const [precioItems, setPrecioItems] = useState<PrecioWebItem[]>([]);
  const [precioFilter, setPrecioFilter] = useState("");
  const [precioDrafts, setPrecioDrafts] = useState<Record<string, string>>({});
  const [savingPrecioId, setSavingPrecioId] = useState<string | null>(null);
  const [searchingFnId, setSearchingFnId] = useState<string | null>(null);
  const [fnResults, setFnResults] = useState<Record<string, FragranceNetResult>>({});

  const [bdPage, setBdPage] = useState(1);
  const [syncingBd, setSyncingBd] = useState(false);
  const [bdStatusMsg, setBdStatusMsg] = useState("");
  const [bdHasMore, setBdHasMore] = useState(true);

  const loadPreciosWeb = () => {
    fetch("/api/products/preciosweb")
      .then((r) => r.json())
      .then((data) => {
        const list: PrecioWebItem[] = data.items || [];
        setPrecioItems(list);
        const drafts: Record<string, string> = {};
        list.forEach((it) => {
          drafts[it.id] =
            it.customPrecioWeb !== null ? it.customPrecioWeb.toFixed(2) : "";
        });
        setPrecioDrafts(drafts);
      })
      .catch(() => {});
  };

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [submittingPin, setSubmittingPin] = useState(false);

  const loadMissingPhotos = (verifyUrls = false) => {
    setLoadingMissing(true);
    fetch(`/api/products/missing-photos${verifyUrls ? "?verifyUrls=1" : ""}`)
      .then((r) => r.json())
      .then((data) => {
        setMissingPhotos(data.missingPhotos || []);
      })
      .catch(() => {})
      .finally(() => setLoadingMissing(false));
  };

  useEffect(() => {
    fetch("/api/admin/auth")
      .then((r) => r.json())
      .then((data) => {
        const isAuth = Boolean(data.authenticated);
        setAuthenticated(isAuth);
        if (isAuth) {
          loadMissingPhotos();
          loadPreciosWeb();
        }
      })
      .catch(() => {})
      .finally(() => setCheckingAuth(false));
  }, []);

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingPin(true);
    setPinError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPinError(data.error || "PIN incorrecto.");
        return;
      }
      setAuthenticated(true);
      setPinInput("");
      loadMissingPhotos();
      loadPreciosWeb();
    } catch {
      setPinError("Error de red al verificar PIN.");
    } finally {
      setSubmittingPin(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
  };

  const handleSearchInternetPhotos = async (item: MissingPhotoItem) => {
    setSearchingId(item.id);
    setActiveSearchItem(item);
    setErrorMsg("");
    try {
      const q = `${item.brand} ${item.name}`;
      const res = await fetch(
        `/api/products/search-images?q=${encodeURIComponent(q)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "No se pudieron buscar fotos.");
        return;
      }
      setSearchResults((prev) => ({
        ...prev,
        [item.id]: data.images || [],
      }));
    } catch {
      setErrorMsg("Error de red al buscar fotos en internet.");
    } finally {
      setSearchingId(null);
    }
  };

  const handleAssignInternetPhoto = async (
    productId: string,
    imageUrl: string
  ) => {
    setUploadingId(productId);
    setPhotoMsg("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/products/assign-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, imageUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "No se pudo guardar la imagen.");
        return;
      }
      setMissingPhotos((prev) => prev.filter((p) => p.id !== productId));
      setActiveSearchItem(null);
      setPhotoMsg("Guardado con éxito");
      setTimeout(() => setPhotoMsg(""), 4000);
    } catch {
      setErrorMsg("Error de red al asignar la foto.");
    } finally {
      setUploadingId(null);
    }
  };

  const handleSyncBulkDepotBatch = async () => {
    setSyncingBd(true);
    setErrorMsg("");
    setBdStatusMsg("");
    try {
      const res = await fetch("/api/products/sync-bulkdepot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page: bdPage }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "No se pudo importar el lote.");
        return;
      }
      setBdHasMore(Boolean(data.hasMore));
      setBdStatusMsg(
        `Lote #${bdPage} importado: ${data.importedCount} perfumes con fotos en B2 y preciosweb listos (Total acumulados: ${data.totalInB2}).`
      );
      if (data.hasMore) {
        setBdPage((p) => p + 1);
      }
      loadPreciosWeb();
    } catch {
      setErrorMsg("Error de red al importar lote de BulkDepotUSA.");
    } finally {
      setSyncingBd(false);
    }
  };

  const handleSearchFragranceNet = async (item: PrecioWebItem) => {
    setSearchingFnId(item.id);
    setErrorMsg("");
    try {
      const q = `${item.brand} ${item.name}`;
      const res = await fetch(
        `/api/products/search-fragrancenet?q=${encodeURIComponent(q)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "No se pudo buscar en FragranceNet.");
        return;
      }
      setFnResults((prev) => ({ ...prev, [item.id]: data }));
    } catch {
      setErrorMsg("Error de red al buscar en FragranceNet.");
    } finally {
      setSearchingFnId(null);
    }
  };

  const handleSavePrecioWeb = async (
    productId: string,
    resetToAuto = false
  ) => {
    setSavingPrecioId(productId);
    setErrorMsg("");
    try {
      const value = resetToAuto
        ? null
        : parseFloat(precioDrafts[productId] || "0");
      const res = await fetch("/api/products/preciosweb", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, precioWeb: value }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "No se pudo guardar el precio.");
        return;
      }
      setPhotoMsg("Precio web guardado con éxito");
      setTimeout(() => setPhotoMsg(""), 3500);
      loadPreciosWeb();
    } catch {
      setErrorMsg("Error de red al guardar el precio.");
    } finally {
      setSavingPrecioId(null);
    }
  };

  const handleUploadPhoto = async (productId: string, file: File) => {
    setUploadingId(productId);
    setPhotoMsg("");
    setErrorMsg("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("productId", productId);

      const uploadRes = await fetch("/api/media/upload", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) {
        setErrorMsg(uploadData.error || "No se pudo subir la imagen a B2.");
        return;
      }

      const patchRes = await fetch("/api/products/missing-photos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          imageUrl: uploadData.proxyUrl,
        }),
      });
      const patchData = await patchRes.json();
      if (!patchRes.ok) {
        setErrorMsg(patchData.error || "Error al guardar en Firestore.");
        return;
      }

      setMissingPhotos((prev) => prev.filter((p) => p.id !== productId));
      setPhotoMsg(
        `Foto subida a Backblaze B2 y asignada correctamente (${uploadData.proxyUrl}).`
      );
    } catch {
      setErrorMsg("Error de red al subir la foto.");
    } finally {
      setUploadingId(null);
    }
  };

  const runImport = async (dryRun: boolean) => {
    setLoading(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch("/api/products/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          csv: csvText,
          profitMarginUsd,
          includeStripeFee,
          uploadImagesToB2,
          dryRun,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Error al importar.");
        return;
      }
      setPreview(data.preview || []);
      if (dryRun) {
        setStatusMsg(
          `Vista previa calculada para ${data.count} productos.`
        );
      } else if (data.savedToFirestore) {
        setStatusMsg(
          `¡Listo! Se guardaron ${data.count} productos en Firestore y se procesaron las imágenes en Backblaze B2.`
        );
      } else {
        setStatusMsg(
          `Se procesaron ${data.count} productos (falta configurar las credenciales de Firebase Firestore en .env.local para persistirlos en la nube).`
        );
      }
    } catch {
      setErrorMsg("Error de red al procesar la importación.");
    } finally {
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center text-sm text-zinc-500">
        Verificando acceso...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <form
          onSubmit={handlePinSubmit}
          className="bg-white border border-[#E6E3DC] rounded-sm p-8 space-y-5 shadow-xs"
        >
          <div className="w-11 h-11 rounded-full bg-[#F7F5F0] border border-[#E6E3DC] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5 text-[#6B2D38]" />
          </div>
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8C6D46]">
              Arabic Perfums
            </p>
            <h1 className="font-serif text-2xl font-semibold text-zinc-900 mt-1">
              Acceso Administrativo
            </h1>
            <p className="text-xs text-zinc-500 mt-1">
              Ingresa el PIN de seguridad para gestionar fotos e importaciones.
            </p>
          </div>

          {pinError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-sm text-xs text-red-800 text-center">
              {pinError}
            </div>
          )}

          <div>
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="PIN (••••)"
              className="w-full h-11 px-4 text-center tracking-[0.4em] text-base bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
            />
          </div>

          <button
            type="submit"
            disabled={submittingPin}
            className="w-full h-11 bg-[#6B2D38] hover:bg-[#522029] text-white text-sm font-semibold rounded-sm cursor-pointer transition-colors"
          >
            {submittingPin ? "Verificando..." : "Ingresar"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8C6D46]">
            Administración de Catálogo
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-900 mt-1">
            Panel Administrativo (Firestore + Backblaze B2)
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Sube fotografías faltantes o pega un CSV para calcular ganancia neta
            más comisión de pasarela (`2.9% + $0.30`).
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F7F5F0] hover:bg-zinc-200 border border-[#E6E3DC] rounded-sm text-xs font-semibold text-zinc-800 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Cerrar sesión
        </button>
      </div>

      {photoMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-5 py-3.5 bg-[#1F4E3D] text-white rounded-sm shadow-xl text-sm font-semibold flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {photoMsg}
        </div>
      )}

      {/* Sección: Perfumes sin fotografía */}
      <section className="bg-white border border-[#E6E3DC] rounded-sm p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E3DC] pb-4">
          <div className="flex items-center gap-2.5">
            <ImageOff className="w-5 h-5 text-[#6B2D38]" />
            <div>
              <h2 className="font-serif text-2xl font-semibold text-zinc-900">
                Perfumes sin fotografía ({missingPhotos.length})
              </h2>
              <p className="text-xs text-zinc-500">
                Ocultos automáticamente de la tienda pública hasta que subas su
                foto a Backblaze B2.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loadingMissing}
            onClick={() => loadMissingPhotos(true)}
            className="px-3.5 py-2 bg-[#F7F5F0] hover:bg-zinc-200 border border-[#E6E3DC] rounded-sm text-xs font-semibold text-zinc-900 cursor-pointer"
          >
            {loadingMissing ? "Escaneando..." : "Escanear URLs rotas (404)"}
          </button>
        </div>

        {loadingMissing ? (
          <p className="text-xs text-zinc-500 py-4">
            Buscando perfumes sin foto en Firestore...
          </p>
        ) : missingPhotos.length === 0 ? (
          <p className="text-sm text-[#1F4E3D] font-medium py-4">
            ¡Todos los perfumes activos tienen fotografía!
          </p>
        ) : (
          <div className="divide-y divide-[#E6E3DC] max-h-[540px] overflow-y-auto pr-1">
            {missingPhotos.map((item) => (
              <div key={item.id} className="py-3.5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C6D46]">
                      {item.brand} · SKU: {item.sku}
                      {item.reason ? ` · ${item.reason}` : ""}
                    </p>
                    <p className="text-sm font-medium text-zinc-900 truncate">
                      {item.name}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={searchingId === item.id || uploadingId === item.id}
                      onClick={() => handleSearchInternetPhotos(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#6B2D38] hover:bg-[#522029] text-white rounded-sm text-xs font-semibold cursor-pointer"
                    >
                      {searchingId === item.id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Buscando...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          Buscar fotos (IA)
                        </>
                      )}
                    </button>

                    <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#F7F5F0] hover:bg-zinc-200 border border-[#E6E3DC] rounded-sm text-xs font-semibold text-zinc-900 cursor-pointer">
                      {uploadingId === item.id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Subiendo...
                        </>
                      ) : (
                        <>
                          <ImagePlus className="w-3.5 h-3.5 text-[#6B2D38]" />
                          Subir archivo
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingId === item.id}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadPhoto(item.id, file);
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sección: Importar de 50 en 50 desde BulkDepotUSA */}
      <section className="bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8C6D46]">
              Sincronización Mayorista (NJ, USA)
            </p>
            <h2 className="font-serif text-2xl font-semibold text-zinc-900 mt-0.5">
              Cargar Perfumes de BulkDepotUSA (50 en 50)
            </h2>
            <p className="text-xs text-zinc-600 mt-1">
              Descarga cada lote de 50 perfumes, sube sus fotos a Backblaze B2,
              aplica <strong>+$5.00 netos + comisión Stripe</strong> como{" "}
              <code>preciosweb</code> y los guarda en tu base de datos.
            </p>
          </div>

          <button
            type="button"
            disabled={syncingBd || !bdHasMore}
            onClick={handleSyncBulkDepotBatch}
            className="px-5 py-3 bg-[#6B2D38] hover:bg-[#522029] text-white text-xs font-semibold uppercase tracking-wider rounded-sm inline-flex items-center gap-2 cursor-pointer shrink-0 disabled:opacity-50"
          >
            {syncingBd ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Importando lote #{bdPage}...
              </>
            ) : !bdHasMore ? (
              "Catálogo completo importado"
            ) : (
              <>
                <UploadCloud className="w-4 h-4" />
                Cargar lote #{bdPage} (50 perfumes)
              </>
            )}
          </button>
        </div>

        {bdStatusMsg && (
          <div className="p-3 bg-[#1F4E3D]/10 border border-[#1F4E3D]/30 rounded-sm text-xs text-[#1F4E3D] font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {bdStatusMsg}
          </div>
        )}
      </section>

      {/* Sección: Gestión de Precios Web (preciosweb) */}
      <section className="bg-white border border-[#E6E3DC] rounded-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6E3DC] pb-4">
          <div className="flex items-center gap-2.5">
            <DollarSign className="w-5 h-5 text-[#6B2D38]" />
            <div>
              <h2 className="font-serif text-2xl font-semibold text-zinc-900">
                Precios Web (preciosweb)
              </h2>
              <p className="text-xs text-zinc-500">
                Configura el precio exclusivo de Arabic Perfums sin alterar el
                precio de tu página de envíos (`envios-aaf94`).
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={precioFilter}
              onChange={(e) => setPrecioFilter(e.target.value)}
              placeholder="Buscar perfume, marca o SKU..."
              className="w-full h-9 pl-9 pr-3 text-xs bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
            />
          </div>
        </div>

        <div className="divide-y divide-[#E6E3DC] max-h-96 overflow-y-auto pr-1">
          {precioItems
            .filter((it) => {
              const q = precioFilter.trim().toLowerCase();
              if (!q) return true;
              return `${it.brand} ${it.name} ${it.sku}`.toLowerCase().includes(q);
            })
            .slice(0, 40)
            .map((it) => (
              <div
                key={it.id}
                className="py-3 space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C6D46]">
                      {it.brand} · SKU: {it.sku}
                      {it.customPrecioWeb !== null ? (
                        <span className="ml-2 px-1.5 py-0.5 bg-[#1F4E3D]/10 text-[#1F4E3D] rounded-xs">
                          Publicado (${it.customPrecioWeb.toFixed(2)})
                        </span>
                      ) : (
                        <span className="ml-2 px-1.5 py-0.5 bg-amber-100 text-amber-900 rounded-xs">
                          Oculto (sin Precio Web)
                        </span>
                      )}
                    </p>
                    <p className="text-sm font-medium text-zinc-900 truncate">
                      {it.name}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={searchingFnId === it.id}
                      onClick={() => handleSearchFragranceNet(it)}
                      className="px-3 h-9 bg-[#F7F5F0] hover:bg-zinc-200 border border-[#E6E3DC] text-zinc-900 text-xs font-semibold rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {searchingFnId === it.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 text-[#6B2D38]" />
                      )}
                      Buscar precio IA
                    </button>

                    <span className="text-xs text-zinc-500">$</span>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      placeholder="Precio FN"
                      value={precioDrafts[it.id] || ""}
                      onChange={(e) =>
                        setPrecioDrafts((prev) => ({
                          ...prev,
                          [it.id]: e.target.value,
                        }))
                      }
                      className="w-24 h-9 px-2.5 text-sm font-semibold bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const base = parseFloat(precioDrafts[it.id] || "0");
                        if (base > 0) {
                          const withFee =
                            Math.round(((base + 5 + 0.3) / (1 - 0.029)) * 100) /
                            100;
                          setPrecioDrafts((prev) => ({
                            ...prev,
                            [it.id]: withFee.toFixed(2),
                          }));
                        }
                      }}
                      title="Sumar +$5.00 netos y comisión Stripe (2.9% + $0.30) al monto escrito"
                      className="px-2.5 h-9 bg-white hover:bg-[#F7F5F0] border border-[#E6E3DC] text-zinc-800 text-[11px] font-semibold rounded-sm cursor-pointer"
                    >
                      +$5+Stripe
                    </button>
                    <button
                      type="button"
                      disabled={savingPrecioId === it.id}
                      onClick={() => handleSavePrecioWeb(it.id, false)}
                      className="px-3.5 h-9 bg-[#6B2D38] hover:bg-[#522029] text-white text-xs font-semibold rounded-sm cursor-pointer disabled:opacity-50"
                    >
                      {savingPrecioId === it.id ? "..." : "Guardar"}
                    </button>
                    {it.customPrecioWeb !== null && (
                      <button
                        type="button"
                        disabled={savingPrecioId === it.id}
                        onClick={() => handleSavePrecioWeb(it.id, true)}
                        title="Volver al cálculo automático"
                        className="px-2.5 h-9 bg-[#F7F5F0] hover:bg-zinc-200 border border-[#E6E3DC] text-zinc-700 text-xs font-semibold rounded-sm cursor-pointer"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                </div>

                {fnResults[it.id] && (
                  <div className="bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-zinc-700">
                        Precios de mercado encontrados (EE. UU.):
                      </span>
                      <a
                        href={
                          fnResults[it.id].url ||
                          fnResults[it.id].directSearchUrl
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#6B2D38] underline font-semibold shrink-0"
                      >
                        Ver también en FragranceNet →
                      </a>
                    </div>
                    {fnResults[it.id].results.length === 0 ? (
                      <p className="text-zinc-500">
                        Sin coincidencias exactas en tiendas. Ábrelo en
                        FragranceNet con el enlace de arriba.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {fnResults[it.id].results.map((r, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setPrecioDrafts((prev) => ({
                                ...prev,
                                [it.id]: r.suggestedWebPrice.toFixed(2),
                              }))
                            }
                            className="px-2.5 py-1.5 bg-white border border-[#E6E3DC] hover:border-[#6B2D38] rounded-sm cursor-pointer text-left text-zinc-800"
                            title={r.title || ""}
                          >
                            <span className="font-semibold text-[#8C6D46]">
                              {r.store || "Tienda"}
                            </span>
                            {r.title ? (
                              <span className="text-zinc-500 mx-1">
                                · {r.title.slice(0, 32)}...
                              </span>
                            ) : null}
                            <span className="ml-1">
                              ${r.fragrancenetPrice.toFixed(2)} →{" "}
                            </span>
                            <strong className="text-[#6B2D38]">
                              Aplicar ${r.suggestedWebPrice.toFixed(2)}
                            </strong>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
        </div>
      </section>

      {/* Pricing Rules */}
      <div className="bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-800 mb-2">
            Ganancia neta por perfume (USD)
          </label>
          <input
            type="number"
            step="0.5"
            min="0"
            value={profitMarginUsd}
            onChange={(e) => setProfitMarginUsd(parseFloat(e.target.value) || 0)}
            className="w-full h-10 px-3 text-sm bg-white border border-[#E6E3DC] rounded-sm"
          />
        </div>

        <label className="flex items-start gap-3 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={includeStripeFee}
            onChange={(e) => setIncludeStripeFee(e.target.checked)}
            className="mt-1 accent-[#6B2D38]"
          />
          <div className="text-xs">
            <p className="font-semibold text-zinc-900">
              Cubrir comisión de tarjeta (2.9% + $0.30)
            </p>
            <p className="text-zinc-600 mt-0.5">
              Ajusta el precio final para que después de la comisión recibas tu
              ganancia neta completa.
            </p>
          </div>
        </label>

        <label className="flex items-start gap-3 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={uploadImagesToB2}
            onChange={(e) => setUploadImagesToB2(e.target.checked)}
            className="mt-1 accent-[#6B2D38]"
          />
          <div className="text-xs">
            <p className="font-semibold text-zinc-900">
              Copiar imágenes a Backblaze B2
            </p>
            <p className="text-zinc-600 mt-0.5">
              Descarga URLs externas y las sirve desde tu propio proxy CORS
              (`/api/media/...`).
            </p>
          </div>
        </label>
      </div>

      {/* CSV Input */}
      <div className="bg-white border border-[#E6E3DC] rounded-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
            Datos en CSV
          </label>
          <span className="text-xs text-zinc-500">
            Columnas: brand, name, sizeMl, costPrice, retailPrice, category, gender, imageUrl
          </span>
        </div>

        <textarea
          rows={7}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          className="w-full p-3 font-mono text-xs bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm focus:outline-none focus:border-[#6B2D38]"
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => runImport(true)}
            className="px-5 py-2.5 bg-white border border-[#E6E3DC] hover:border-zinc-400 text-zinc-900 text-xs font-semibold uppercase tracking-wider rounded-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Calculator className="w-4 h-4" />
            Simular precios
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => runImport(false)}
            className="px-6 py-2.5 bg-[#6B2D38] hover:bg-[#522029] text-white text-xs font-semibold uppercase tracking-wider rounded-sm inline-flex items-center gap-2 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UploadCloud className="w-4 h-4" />
            )}
            Importar a Firestore y B2
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-sm text-sm text-red-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div className="p-4 bg-[#1F4E3D]/10 border border-[#1F4E3D]/30 rounded-sm text-sm text-[#1F4E3D] flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {statusMsg}
        </div>
      )}

      {preview.length > 0 && (
        <div className="bg-white border border-[#E6E3DC] rounded-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F5F0] border-b border-[#E6E3DC] text-zinc-700 uppercase tracking-wider">
              <tr>
                <th className="p-3">Marca / Perfume</th>
                <th className="p-3">Tamaño</th>
                <th className="p-3">Costo Base</th>
                <th className="p-3">Comisión Tarjeta</th>
                <th className="p-3">Precio Venta</th>
                <th className="p-3">Ganancia Neta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E3DC]">
              {preview.map((item) => (
                <tr key={item.id}>
                  <td className="p-3 font-medium text-zinc-900">
                    <span className="text-[#8C6D46] font-bold mr-1.5">
                      {item.brand}
                    </span>
                    {item.name}
                  </td>
                  <td className="p-3 text-zinc-600">{item.sizeMl} ml</td>
                  <td className="p-3">${item.costPrice.toFixed(2)}</td>
                  <td className="p-3 text-zinc-500">
                    ${item.stripeFee.toFixed(2)}
                  </td>
                  <td className="p-3 font-bold text-zinc-900">
                    ${item.sellingPrice.toFixed(2)}
                  </td>
                  <td className="p-3 font-semibold text-[#1F4E3D]">
                    +${item.netProfit.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* Modal de selección de foto desde internet */}
      {activeSearchItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => {
              if (!uploadingId) setActiveSearchItem(null);
            }}
          />
          <div className="relative bg-white border border-[#E6E3DC] rounded-sm shadow-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E6E3DC] flex items-center justify-between gap-4 bg-[#F7F5F0]">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#8C6D46]">
                  {activeSearchItem.brand} · SKU: {activeSearchItem.sku}
                </p>
                <h3 className="font-serif text-xl font-semibold text-zinc-900 truncate">
                  {activeSearchItem.name}
                </h3>
              </div>
              <button
                type="button"
                disabled={Boolean(uploadingId)}
                onClick={() => setActiveSearchItem(null)}
                aria-label="Cerrar modal"
                className="p-2 text-zinc-500 hover:text-zinc-900 cursor-pointer disabled:opacity-40"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {errorMsg && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-sm text-xs text-red-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {errorMsg}
                </div>
              )}
              {searchingId === activeSearchItem.id ? (
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-zinc-600">
                  <Loader2 className="w-6 h-6 animate-spin text-[#6B2D38]" />
                  <span>Buscando fotografías del perfume en internet...</span>
                </div>
              ) : (searchResults[activeSearchItem.id] || []).length === 0 ? (
                <p className="py-12 text-center text-sm text-zinc-500">
                  No se encontraron imágenes automáticas. Cierra este modal y
                  usa &ldquo;Subir archivo&rdquo;.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {(searchResults[activeSearchItem.id] || []).map(
                    (url, idx) => (
                      <div
                        key={idx}
                        className="bg-white border border-[#E6E3DC] hover:border-[#6B2D38] rounded-sm p-2.5 flex flex-col gap-2.5 transition-colors"
                      >
                        <div className="aspect-square bg-white overflow-hidden flex items-center justify-center p-1">
                          <img
                            src={url}
                            alt={`${activeSearchItem.name} opción ${idx + 1}`}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={uploadingId === activeSearchItem.id}
                          onClick={() =>
                            handleAssignInternetPhoto(activeSearchItem.id, url)
                          }
                          className="w-full py-2 bg-[#6B2D38] hover:bg-[#522029] text-white text-[11px] font-semibold rounded-sm cursor-pointer disabled:opacity-50"
                        >
                          {uploadingId === activeSearchItem.id
                            ? "Guardando en B2..."
                            : "Elegir y guardar"}
                        </button>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
