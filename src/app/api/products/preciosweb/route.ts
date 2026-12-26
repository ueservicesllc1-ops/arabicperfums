import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminRequestAuthenticated } from "@/lib/adminAuth";
import { getCatalogAndMissingPhotos } from "@/lib/catalog";
import { getPreciosWebMap, savePrecioWeb } from "@/lib/preciosWeb";

export async function GET() {
  if (!(await isAdminRequestAuthenticated())) {
    return NextResponse.json(
      { error: "No autorizado. Ingresa el PIN de administrador." },
      { status: 401 }
    );
  }

  try {
    const [{ products, missingPrecioWeb }, preciosWebMap] = await Promise.all([
      getCatalogAndMissingPhotos({ bypassCache: true }),
      getPreciosWebMap(),
    ]);

    const allWithPhotos = [...missingPrecioWeb, ...products];
    const items = allWithPhotos.map((p) => {
      const v = p.variants[0];
      const customPrecioWeb = preciosWebMap[p.id] ?? null;
      return {
        id: p.id,
        brand: p.brand,
        name: p.name,
        sku: v?.sku || p.id,
        image: p.image,
        currentWebPrice: v?.price || 0,
        customPrecioWeb,
      };
    });

    return NextResponse.json({ items });
  } catch (error) {
    console.error("PreciosWeb GET error:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar los productos." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdminRequestAuthenticated())) {
    return NextResponse.json(
      { error: "No autorizado. Ingresa el PIN de administrador." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const productId = (body.productId as string)?.trim();
    const rawPrice = body.precioWeb;
    const precioWeb =
      rawPrice === null || rawPrice === "" || Number(rawPrice) <= 0
        ? null
        : Number(rawPrice);

    if (!productId) {
      return NextResponse.json(
        { error: "Falta productId." },
        { status: 400 }
      );
    }

    await savePrecioWeb(productId, precioWeb);
    revalidatePath("/");
    revalidatePath("/catalogo");

    return NextResponse.json({
      ok: true,
      productId,
      precioWeb,
    });
  } catch (error) {
    console.error("PreciosWeb PATCH error:", error);
    return NextResponse.json(
      { error: "No se pudo guardar el precio web." },
      { status: 500 }
    );
  }
}
