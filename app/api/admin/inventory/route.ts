
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromToken, COOKIE_NAME } from "@/lib/auth";

const LOW_STOCK_LIMIT = 10;

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get(COOKIE_NAME)?.value;
    const admin = await getUserFromToken(token);

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (admin.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Admin access required" },
        { status: 403 }
      );
    }

    const params = request.nextUrl.searchParams;
    const search = params.get("search")?.trim() || "";
    const categoryId = params.get("categoryId") || "";
    const page = Math.max(1, Number(params.get("page")) || 1);
    const limit = 10;
    const skip = (page - 1) * limit;

    const where = {
      ...(search
        ? {
            OR: [
              {
                name: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                sku: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
      ...(categoryId ? { categoryId } : {}),
    };

    const [
      products,
      totalProducts,
      inStock,
      lowStock,
      outOfStock,
      categories,
      filteredTotal,
    ] = await Promise.all([
      prisma.product.findMany({
        where,
        select: {
          id: true,
          name: true,
          sku: true,
          stock: true,
          price: true,
          isActive: true,
          category: {
            select: {
              id: true,
              name: true,
            },
          },
          images: {
            select: {
              imageUrl: true,
            },
            orderBy: {
              sortOrder: "asc",
            },
            take: 1,
          },
        },
        orderBy: { updatedAt: "desc" },
        skip,
        take: limit,
      }),

      prisma.product.count(),
      prisma.product.count({
        where: { stock: { gt: LOW_STOCK_LIMIT } },
      }),
      prisma.product.count({
        where: { stock: { gt: 0, lte: LOW_STOCK_LIMIT } },
      }),
      prisma.product.count({
        where: { stock: 0 },
      }),
      prisma.category.findMany({
        select: {
          id: true,
          name: true,
        },
        orderBy: { name: "asc" },
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      products,
      categories,
      stats: {
        totalProducts,
        inStock,
        lowStock,
        outOfStock,
      },
      pagination: {
        page,
        limit,
        total: filteredTotal,
        totalPages: Math.ceil(filteredTotal / limit),
      },
    });
  } catch (error) {
    console.error("INVENTORY GET ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Unable to fetch inventory" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token = request.cookies.get(COOKIE_NAME)?.value;
    const admin = await getUserFromToken(token);

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (admin.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { productId, stock } = body;

    if (
      typeof productId !== "string" ||
      !productId.trim() ||
      !Number.isSafeInteger(stock) ||
      stock < 0
    ) {
      return NextResponse.json(
        { success: false, message: "Valid product ID and non-negative stock are required" },
        { status: 400 }
      );
    }

    const product = await prisma.product.update({
      where: { id: productId },
      data: { stock },
      select: {
        id: true,
        name: true,
        stock: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Stock updated successfully",
      product,
    });
  } catch (error) {
    console.error("INVENTORY PATCH ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update stock. Check whether the product exists." },
      { status: 500 }
    );
  }
}
