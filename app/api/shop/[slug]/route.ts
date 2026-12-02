
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(
  request: Request,
  { params }: RouteContext
) {
  try {
    const { slug } = await params;

    const product = await prisma.product.findFirst({
      where: {
        slug,
        isActive: true,
        category: {
          isActive: true,
        },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        shortDescription: true,
        price: true,
        originalPrice: true,
        weight: true,
        weightUnit: true,
        stock: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        images: {
          select: {
            id: true,
            imageUrl: true,
            sortOrder: true,
          },
          orderBy: {
            sortOrder: "asc",
          },
        },
      },
    });

    if (!product) {
      return NextResponse.json(
        { message: "Product not found." },
        { status: 404 }
      );
    }

    const price = Number(product.price);
    const originalPrice =
      product.originalPrice !== null
        ? Number(product.originalPrice)
        : null;

    const discount =
      originalPrice !== null && originalPrice > price
        ? Math.round(
            ((originalPrice - price) / originalPrice) * 100
          )
        : 0;

    return NextResponse.json({
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        shortDescription: product.shortDescription,
        price,
        originalPrice,
        discount,
        weight: product.weight
          ? `${Number(product.weight)} ${product.weightUnit || ""}`.trim()
          : "",
        stock: product.stock,
        category: product.category,
        images: product.images.map((image) => ({
          id: image.id,
          imageUrl: image.imageUrl,
        })),
      },
    });
  } catch (error) {
    console.error("Product details API error:", error);

    return NextResponse.json(
      { message: "Failed to fetch product details." },
      { status: 500 }
    );
  }
}
