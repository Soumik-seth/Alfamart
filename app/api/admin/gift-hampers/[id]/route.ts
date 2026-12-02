
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromToken, COOKIE_NAME } from "@/lib/auth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function isValidItems(items: unknown) {
  if (!Array.isArray(items)) return false;

  const productIds = new Set<string>();

  for (const item of items) {
    if (
      !item ||
      typeof item.productId !== "string" ||
      !item.productId.trim() ||
      !Number.isSafeInteger(Number(item.quantity)) ||
      Number(item.quantity) < 1 ||
      productIds.has(item.productId.trim())
    ) {
      return false;
    }

    productIds.add(item.productId.trim());
  }

  return true;
}

// PATCH: Update gift hamper
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const token = request.cookies.get(COOKIE_NAME)?.value;
    const user = await getUserFromToken(token);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Access denied" },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const existing = await prisma.giftHamper.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Gift hamper not found" },
        { status: 404 }
      );
    }

    const body = await request.json();

    const data: any = {};

    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim()) {
        return NextResponse.json(
          { success: false, message: "Valid name is required" },
          { status: 400 }
        );
      }

      const name = body.name.trim();
      data.name = name;

      const baseSlug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      if (!baseSlug) {
        return NextResponse.json(
          { success: false, message: "Invalid hamper name" },
          { status: 400 }
        );
      }

      data.slug = `${baseSlug}-${Date.now().toString(36)}`;
    }

    if (body.description !== undefined) {
      if (
        typeof body.description !== "string" ||
        !body.description.trim()
      ) {
        return NextResponse.json(
          { success: false, message: "Description is required" },
          { status: 400 }
        );
      }

      data.description = body.description.trim();
    }

    if (body.price !== undefined) {
      const price = Number(body.price);

      if (!Number.isFinite(price) || price <= 0) {
        return NextResponse.json(
          { success: false, message: "Invalid price" },
          { status: 400 }
        );
      }

      data.price = price;
    }

    if (body.compareAtPrice !== undefined) {
      const compareAtPrice =
        body.compareAtPrice === null || body.compareAtPrice === ""
          ? null
          : Number(body.compareAtPrice);

      if (
        compareAtPrice !== null &&
        (!Number.isFinite(compareAtPrice) || compareAtPrice <= 0)
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid compare-at price" },
          { status: 400 }
        );
      }

      data.compareAtPrice = compareAtPrice;
    }

    const finalPrice = data.price ?? Number(existing.price);
    const finalComparePrice =
      data.compareAtPrice !== undefined
        ? data.compareAtPrice
        : existing.compareAtPrice === null
          ? null
          : Number(existing.compareAtPrice);

    if (
      finalComparePrice !== null &&
      finalComparePrice <= finalPrice
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Compare-at price must be greater than selling price",
        },
        { status: 400 }
      );
    }

    if (body.imageUrl !== undefined) {
      if (
        typeof body.imageUrl !== "string" ||
        !body.imageUrl.trim()
      ) {
        return NextResponse.json(
          { success: false, message: "Valid image URL is required" },
          { status: 400 }
        );
      }

      data.imageUrl = body.imageUrl.trim();
    }

    if (body.imagePublicId !== undefined) {
      data.imagePublicId =
        typeof body.imagePublicId === "string" &&
        body.imagePublicId.trim()
          ? body.imagePublicId.trim()
          : null;
    }

    if (body.stock !== undefined) {
      const stock = Number(body.stock);

      if (!Number.isSafeInteger(stock) || stock < 0) {
        return NextResponse.json(
          { success: false, message: "Invalid stock quantity" },
          { status: 400 }
        );
      }

      data.stock = stock;
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== "boolean") {
        return NextResponse.json(
          { success: false, message: "Invalid active status" },
          { status: 400 }
        );
      }

      data.isActive = body.isActive;
    }

    if (body.isFeatured !== undefined) {
      if (typeof body.isFeatured !== "boolean") {
        return NextResponse.json(
          { success: false, message: "Invalid featured status" },
          { status: 400 }
        );
      }

      data.isFeatured = body.isFeatured;
    }

    if (body.items !== undefined && !isValidItems(body.items)) {
      return NextResponse.json(
        { success: false, message: "Invalid hamper products or quantities" },
        { status: 400 }
      );
    }

    const hamper = await prisma.$transaction(async (tx) => {
      if (body.items !== undefined) {
        const items = body.items as {
          productId: string;
          quantity: number;
        }[];

        if (items.length > 0) {
          const productIds = items.map((item) => item.productId.trim());

          const products = await tx.product.findMany({
            where: {
              id: { in: productIds },
              isActive: true,
            },
            select: { id: true },
          });

          if (products.length !== productIds.length) {
            throw new Error("INVALID_HAMPER_PRODUCTS");
          }
        }

        await tx.giftHamperItem.deleteMany({
          where: { hamperId: id },
        });

        data.items = {
          create: items.map((item) => ({
            productId: item.productId.trim(),
            quantity: Number(item.quantity),
          })),
        };
      }

      return tx.giftHamper.update({
        where: { id },
        data,
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sku: true,
                  price: true,
                  stock: true,
                },
              },
            },
          },
        },
      });
    });

    return NextResponse.json({
      success: true,
      message: "Gift hamper updated successfully",
      hamper,
    });
  } catch (error: any) {
    console.error("GIFT HAMPER PATCH ERROR:", error);

    if (error?.message === "INVALID_HAMPER_PRODUCTS") {
      return NextResponse.json(
        { success: false, message: "One or more selected products are unavailable" },
        { status: 400 }
      );
    }

    if (error?.code === "P2025") {
      return NextResponse.json(
        { success: false, message: "Gift hamper not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Failed to update gift hamper" },
      { status: 500 }
    );
  }
}

// DELETE: Delete gift hamper
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const token = request.cookies.get(COOKIE_NAME)?.value;
    const user = await getUserFromToken(token);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Access denied" },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    const existing = await prisma.giftHamper.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Gift hamper not found" },
        { status: 404 }
      );
    }

    await prisma.giftHamper.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Gift hamper deleted successfully",
    });
  } catch (error) {
    console.error("GIFT HAMPER DELETE ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Failed to delete gift hamper" },
      { status: 500 }
    );
  }
}
