import { NextRequest, NextResponse } from "next/server";
import { isAdminRequestAuthenticated } from "@/lib/adminAuth";
import {
  importCatalogRows,
  parseCsvRows,
  RawImportRow,
} from "@/lib/importer";

export async function POST(req: NextRequest) {
  try {
    if (!(await isAdminRequestAuthenticated())) {
      return NextResponse.json(
        { error: "No autorizado. Ingresa el PIN de administrador." },
        { status: 401 }
      );
    }
    const body = await req.json();
    const profitMarginUsd =
      body.profitMarginUsd !== undefined ? Number(body.profitMarginUsd) : 5;
    const includeStripeFee = body.includeStripeFee !== false;
    const uploadImagesToB2 = body.uploadImagesToB2 !== false;
    const dryRun = Boolean(body.dryRun);

    let rows: RawImportRow[] = [];
    if (Array.isArray(body.rows)) {
      rows = body.rows;
    } else if (typeof body.csv === "string") {
      rows = parseCsvRows(body.csv);
    }

    if (!rows.length) {
      return NextResponse.json(
        { error: "No se encontraron filas válidas para importar." },
        { status: 400 }
      );
    }

    const result = await importCatalogRows({
      rows,
      pricing: { profitMarginUsd, includeStripeFee },
      uploadImagesToB2,
      dryRun,
    });

    return NextResponse.json({
      ok: true,
      dryRun,
      ...result,
    });
  } catch (error) {
    console.error("Catalog import error:", error);
    return NextResponse.json(
      { error: "Error al procesar la importación del catálogo." },
      { status: 500 }
    );
  }
}
