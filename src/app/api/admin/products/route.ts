import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current-user";
import { isAdminRequest } from "@/lib/auth/authorization";
import { syncCatalogCache } from "@/lib/sync-catalog-cache";

function slugify(value: string) {
  return value.trim().toLowerCase()
    .replace(/[\u0600-\u06FF]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function GET(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 401 });
  }
  const products = await prisma.product.findMany({
    include: {
      images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
      variants: { orderBy: [{ size: "asc" }, { color: "asc" }] },
      categories: { include: { category: true } },
    },
    orderBy: [{ updatedAt: "desc" }],
  });
  return NextResponse.json({ ok: true, products });
}

export async function POST(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 401 });
  }
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const requestedSlug = typeof body.slug === "string" && body.slug.trim()
      ? slugify(body.slug) : slugify(name);
    const slug = requestedSlug || `product-${Date.now().toString(36)}`;
    const price = Number(body.price);
    const compareAtPrice = body.compareAtPrice === undefined || body.compareAtPrice === null || body.compareAtPrice === ""
      ? null : Number(body.compareAtPrice);
    const wholesalePrice = body.wholesalePrice === undefined || body.wholesalePrice === null || body.wholesalePrice === ""
      ? null : Number(body.wholesalePrice);
    const stock = Number(body.stock ?? 0);
    const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
    const categorySlug = typeof body.categorySlug === "string" ? body.categorySlug.trim() : "";
    const categoryName = typeof body.categoryName === "string" ? body.categoryName.trim() : "";
    const newCategorySlugRaw = typeof body.newCategorySlug === "string" ? body.newCategorySlug.trim() : "";

    if (name.length < 2 || name.length > 160 || !slug || !Number.isFinite(price) || price <= 0 ||
        !Number.isInteger(stock) || stock < 0 ||
        (compareAtPrice !== null && (!Number.isFinite(compareAtPrice) || compareAtPrice < price)) ||
        (wholesalePrice !== null && (!Number.isFinite(wholesalePrice) || wholesalePrice < 0)) ||
        (imageUrl && !/^https?:\/\//i.test(imageUrl) && !imageUrl.startsWith("/"))) {
      return NextResponse.json({ ok: false, error: "راجع الاسم والرابط والأسعار والمخزون." }, { status: 400 });
    }

    let category = categorySlug
      ? await prisma.category.findFirst({ where: { slug: categorySlug, isActive: true } })
      : null;
    if (!category && categoryName.length >= 2 && categoryName.length <= 80) {
      const categorySlug = slugify(newCategorySlugRaw) || `category-${Date.now().toString(36)}`;
      category = await prisma.category.upsert({
        where: { slug: categorySlug },
        create: { name: categoryName, slug: categorySlug, isActive: true },
        update: { name: categoryName, isActive: true },
      });
    }
    if (!category) {
      return NextResponse.json({ ok: false, error: "اختر تصنيفًا موجودًا أو أدخل اسم تصنيف جديد." }, { status: 400 });
    }

    const admin = await getCurrentUser();
    const variantSize = typeof body.size === "string" ? body.size.trim() : "";
    const variantColor = typeof body.color === "string" ? body.color.trim() : "";
    const product = await prisma.product.create({
      data: {
        name,
        slug,
        subtitle: typeof body.subtitle === "string" ? body.subtitle.trim() || null : null,
        description: typeof body.description === "string" ? body.description.trim() || null : null,
        price,
        wholesalePrice,
        compareAtPrice,
        featured: body.featured === true,
        visibility: "ACTIVE",
        ...(category ? { categories: { create: { categoryId: category.id } } } : {}),
        ...(imageUrl ? { images: { create: { url: imageUrl, altText: name, isPrimary: true } } } : {}),
        variants: {
          create: [{
            size: variantSize || null,
            color: variantColor || null,
            stock,
            inventoryMovements: stock > 0 ? {
              create: { type: "INITIAL_STOCK", quantity: stock, reason: "Initial product setup", createdById: admin?.id ?? null },
            } : undefined,
          }],
        },
      },
      include: { images: true, variants: true, categories: { include: { category: true } } },
    });
    await syncCatalogCache();
    return NextResponse.json({ ok: true, product }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ ok: false, error: "رابط المنتج مستخدم بالفعل." }, { status: 409 });
    }
    console.error("Admin product creation failed:", error);
    return NextResponse.json({ ok: false, error: "تعذّر إنشاء المنتج." }, { status: 500 });
  }
}
