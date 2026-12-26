import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/auth/authorization";
import { getCurrentUser } from "@/lib/auth/current-user";
import { syncCatalogCache } from "@/lib/sync-catalog-cache";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const data: Record<string, unknown> = {};

    if (typeof body.name === "string") {
      const name = body.name.trim();
      if (name.length < 2 || name.length > 160) {
        return NextResponse.json({ ok: false, error: "اسم المنتج غير صالح." }, { status: 400 });
      }
      data.name = name;
    }
    if (typeof body.description === "string") data.description = body.description.trim() || null;
    if (typeof body.subtitle === "string") data.subtitle = body.subtitle.trim() || null;
    if (body.price !== undefined) {
      if (typeof body.price !== "number" || !Number.isFinite(body.price) || body.price <= 0) {
        return NextResponse.json({ ok: false, error: "السعر يجب أن يكون رقمًا أكبر من صفر." }, { status: 400 });
      }
      data.price = body.price;
    }
    if (body.compareAtPrice === null || (typeof body.compareAtPrice === "number" && body.compareAtPrice >= 0)) data.compareAtPrice = body.compareAtPrice;
    if (body.wholesalePrice !== undefined) {
      if (body.wholesalePrice === null || body.wholesalePrice === "") {
        data.wholesalePrice = null;
      } else if (typeof body.wholesalePrice === "number" && Number.isFinite(body.wholesalePrice) && body.wholesalePrice >= 0) {
        data.wholesalePrice = body.wholesalePrice;
      } else {
        return NextResponse.json({ ok: false, error: "سعر الجملة يجب أن يكون رقمًا غير سالب أو فارغًا." }, { status: 400 });
      }
    }
    if (typeof body.featured === "boolean") data.featured = body.featured;
    if (body.visibility === "ACTIVE" || body.visibility === "HIDDEN") data.visibility = body.visibility;
    if (typeof body.slug === "string") {
      const slug = body.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
      if (!slug) return NextResponse.json({ ok: false, error: "رابط المنتج غير صالح." }, { status: 400 });
      data.slug = slug;
    }

    const variantUpdates = Array.isArray(body.variants) ? body.variants : [];
    const newVariants = Array.isArray(body.newVariants) ? body.newVariants : [];
    if (newVariants.some((item: { size?: unknown; color?: unknown; stock?: unknown }) =>
      !item || typeof item.stock !== "number" || !Number.isInteger(item.stock) || item.stock < 0 ||
      (item.size !== undefined && typeof item.size !== "string") ||
      (item.color !== undefined && typeof item.color !== "string") ||
      (!String(item.size ?? "").trim() && !String(item.color ?? "").trim())
    )) {
      return NextResponse.json({ ok: false, error: "بيانات المقاس أو اللون أو المخزون غير صالحة." }, { status: 400 });
    }
    if (variantUpdates.some((item: { id?: unknown; stock?: unknown }) =>
      !item || typeof item.id !== "string" || !Number.isInteger(item.stock) || Number(item.stock) < 0
    )) {
      return NextResponse.json({ ok: false, error: "قيمة المخزون غير صالحة." }, { status: 400 });
    }
    const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : undefined;
    if (Object.keys(data).length === 0 && variantUpdates.length === 0 && newVariants.length === 0 && imageUrl === undefined) {
      return NextResponse.json({ ok: false, error: "لا توجد تغييرات صالحة." }, { status: 400 });
    }

    const admin = await getCurrentUser();
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({ where: { id }, select: { id: true } });
      if (!existing) return null;

      if (variantUpdates.length) {
        for (const item of variantUpdates) {
          if (!item || typeof item.id !== "string" || !Number.isInteger(item.stock) || item.stock < 0) continue;
          const variant = await tx.productVariant.findFirst({ where: { id: item.id, productId: id } });
          if (!variant) continue;
          const delta = item.stock - variant.stock;
          await tx.productVariant.update({ where: { id: variant.id }, data: { stock: item.stock } });
          if (delta !== 0) {
            await tx.inventoryMovement.create({
              data: {
                variantId: variant.id,
                createdById: admin?.id ?? null,
                type: "ADJUSTMENT",
                quantity: delta,
                reason: "Admin stock adjustment",
              },
            });
          }
        }
      }

      for (const item of newVariants) {
        const size = typeof item.size === "string" ? item.size.trim().slice(0, 40) : "";
        const color = typeof item.color === "string" ? item.color.trim().slice(0, 40) : "";
        const stock = Number(item.stock);
        const createdVariant = await tx.productVariant.create({
          data: {
            productId: id,
            size: size || null,
            color: color || null,
            stock,
          },
        });
        if (stock > 0) {
          await tx.inventoryMovement.create({
            data: {
              variantId: createdVariant.id,
              createdById: admin?.id ?? null,
              type: "INITIAL_STOCK",
              quantity: stock,
              reason: "Admin added product variant",
            },
          });
        }
      }

      if (imageUrl !== undefined) {
        if (imageUrl && !/^https?:\/\//i.test(imageUrl) && !imageUrl.startsWith("/")) {
          throw new Error("INVALID_IMAGE_URL");
        }
        await tx.productImage.deleteMany({ where: { productId: id } });
        if (imageUrl) {
          const name = typeof body.name === "string" ? body.name.trim() : undefined;
          await tx.productImage.create({ data: { productId: id, url: imageUrl, altText: name, isPrimary: true } });
        }
      }

      return tx.product.update({
        where: { id },
        data: data as never,
        include: { images: true, variants: true, categories: { include: { category: true } } },
      });
    });

    if (!updated) return NextResponse.json({ ok: false, error: "المنتج غير موجود." }, { status: 404 });
    await syncCatalogCache();
    return NextResponse.json({ ok: true, product: updated });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_IMAGE_URL") {
      return NextResponse.json({ ok: false, error: "رابط الصورة غير صالح." }, { status: 400 });
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ ok: false, error: "رابط المنتج مستخدم بالفعل." }, { status: 409 });
    }
    console.error("Admin product update failed:", error);
    return NextResponse.json({ ok: false, error: "تعذّر تحديث المنتج." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: Context) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 401 });
  }
  const { id } = await context.params;
  const product = await prisma.product.updateMany({
    where: { id, archivedAt: null },
    data: { visibility: "HIDDEN", archivedAt: new Date(), featured: false },
  });
  if (!product.count) return NextResponse.json({ ok: false, error: "المنتج غير موجود." }, { status: 404 });
  await syncCatalogCache();
  return NextResponse.json({ ok: true, archived: true });
}
