
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        where: {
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
              imageUrl: true,
              sortOrder: true,
            },
            orderBy: {
              sortOrder: "asc",
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),

      prisma.category.findMany({
        where: {
          isActive: true,
        },
        select: {
          id: true,
          name: true,
          slug: true,
          sortOrder: true,
        },
        orderBy: [
          { sortOrder: "asc" },
          { createdAt: "asc" },
        ],
      }),
    ]);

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
        description:
          product.shortDescription || product.description,
        image: product.images[0]?.imageUrl || "",
        category: product.category.name,
        categorySlug: product.category.slug,
        categoryId: product.category.id,
        weight: product.weight
          ? `${Number(product.weight)} ${product.weightUnit || ""}`.trim()
          : "",
        price,
        originalPrice,
        discount,
        stock: product.stock,
      };
    });

    return NextResponse.json({
      products: formattedProducts,
      categories,
    });
  } catch (error) {
    console.error("Shop API error:", error);

    return NextResponse.json(
      { message: "Failed to fetch shop data." },
      { status: 500 }
    );
  }
}
