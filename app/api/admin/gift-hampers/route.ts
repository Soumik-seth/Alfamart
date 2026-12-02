import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromToken, COOKIE_NAME } from "@/lib/auth";

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// GET: Fetch gift hampers and available products
export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search")?.trim() || "";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number(searchParams.get("limit")) || 10)
    );

    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { slug: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {};

    const [hampers, total, products] = await Promise.all([
      prisma.giftHamper.findMany({
        where,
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
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),

      prisma.giftHamper.count({ where }),

      prisma.product.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          sku: true,
          price: true,
          stock: true,
        },
        orderBy: { name: "asc" },
      }),
    ]);

    return NextResponse.json({
      success: true,
      hampers,
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GIFT HAMPERS GET ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch gift hampers" },
      { status: 500 }
    );
  }
}

// POST: Create a new gift hamper
export async function POST(request: NextRequest) {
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

    const body = await request.json();

    const name =
      typeof body.name === "string" ? body.name.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const imageUrl =
      typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
    const imagePublicId =
      typeof body.imagePublicId === "string"
        ? body.imagePublicId.trim()
        : null;

    const price = Number(body.price);
    const compareAtPrice =
      body.compareAtPrice === "" ||
      body.compareAtPrice === null ||
      body.compareAtPrice === undefined
        ? null
        : Number(body.compareAtPrice);

    const stock = Number(body.stock ?? 0);
    const isActive = body.isActive !== false;
    const isFeatured = body.isFeatured === true;
    const items = body.items;

    if (!name || !description || !imageUrl) {
      return NextResponse.json(
        {
          success: false,
          message: "Name, description and image are required",
        },
        { status: 400 }
      );
    }

    if (!Number.isFinite(price) || price <= 0) {
      return NextResponse.json(
        { success: false, message: "Enter a valid price" },
        { status: 400 }
      );
    }

    if (
      compareAtPrice !== null &&
      (!Number.isFinite(compareAtPrice) || compareAtPrice <= price)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Compare-at price must be greater than selling price",
        },
        { status: 400 }
      );
    }

    if (!Number.isSafeInteger(stock) || stock < 0) {
      return NextResponse.json(
        { success: false, message: "Stock must be a valid non-negative number" },
        { status: 400 }
      );
    }

    if (!Array.isArray(items)) {
      return NextResponse.json(
        { success: false, message: "Invalid hamper products" },
        { status: 400 }
      );
    }

    const formattedItems = items.map((item: any) => ({
      productId:
        typeof item.productId === "string" ? item.productId.trim() : "",
      quantity: Number(item.quantity),
    }));

    const invalidItem = formattedItems.some(
      (item) =>
        !item.productId ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1
    );

    const uniqueProductIds = new Set(
      formattedItems.map((item) => item.productId)
    );

    if (invalidItem || uniqueProductIds.size !== formattedItems.length) {
      return NextResponse.json(
        {
          success: false,
          message: "Each product must be unique and have a valid quantity",
        },
        { status: 400 }
      );
    }

    if (formattedItems.length > 0) {
      const existingProducts = await prisma.product.findMany({
        where: {
          id: { in: formattedItems.map((item) => item.productId) },
          isActive: true,
        },
        select: { id: true },
      });

      if (existingProducts.length !== formattedItems.length) {
        return NextResponse.json(
          {
            success: false,
            message: "One or more selected products are unavailable",
          },
          { status: 400 }
        );
      }
    }

    const baseSlug = createSlug(name);

    if (!baseSlug) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid hamper name" },
        { status: 400 }
      );
    }

    const slug = `${baseSlug}-${Date.now().toString(36)}`;

    const hamper = await prisma.giftHamper.create({
      data: {
        name,
        slug,
        description,
        price,
        compareAtPrice,
        imageUrl,
        imagePublicId,
        stock,
        isActive,
        isFeatured,
        items: {
          create: formattedItems.map((item) => ({
            product: {
              connect: { id: item.productId },
            },
            quantity: item.quantity,
          })),
        },
      },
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

    return NextResponse.json(
      {
        success: true,
        message: "Gift hamper created successfully",
        hamper,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("GIFT HAMPERS POST ERROR:", error);

    if (error?.code === "P2002") {
      return NextResponse.json(
        { success: false, message: "A hamper with this slug already exists" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Failed to create gift hamper" },
      { status: 500 }
    );
  }
}