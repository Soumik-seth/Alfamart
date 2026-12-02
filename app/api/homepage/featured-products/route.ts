
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        isFeatured: true,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        price: true,
        originalPrice: true,
        weight: true,
        weightUnit: true,
        stock: true,

        category: {
          select: {
            name: true,
            slug: true,
          },
        },

        images: {
          select: {
            imageUrl: true,
            sortOrder: true,
          },
          orderBy: {
            sortOrder: "asc",
          },
          take: 1,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const formattedProducts = products.map((product) => {
      const price = Number(product.price);
      const originalPrice = product.originalPrice
        ? Number(product.originalPrice)
        : null;

      const discount =
        originalPrice && originalPrice > price
          ? Math.round(
              ((originalPrice - price) / originalPrice) * 100
            )
          : 0;

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.shortDescription,
        price,
        originalPrice,
        discount,
        weight: product.weight
          ? `${Number(product.weight)} ${product.weightUnit || ""}`.trim()
          : "",
        stock: product.stock,
        image: product.images[0]?.imageUrl || null,
        category: product.category,
      };
    });

    return NextResponse.json({
      products: formattedProducts,
    });
  } catch (error) {
    console.error("Featured products API error:", error);

    return NextResponse.json(
      { message: "Failed to fetch featured products." },
      { status: 500 }
    );
  }
}
