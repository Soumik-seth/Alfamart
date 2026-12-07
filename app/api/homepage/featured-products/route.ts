
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const totalStart = performance.now();

  let queryTime = 0;
  let formatTime = 0;

  try {
    // 1. Database query timing
    const queryStart = performance.now();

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

    queryTime = performance.now() - queryStart;

    // 2. Format products
    const formatStart = performance.now();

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

    formatTime = performance.now() - formatStart;

    // 3. Total execution time
    const totalTime = performance.now() - totalStart;

    // 4. Terminal logs
    console.log(
      "========== FEATURED PRODUCTS API TIMING =========="
    );

    console.log(
      `Database Query: ${queryTime.toFixed(2)} ms`
    );

    console.log(
      `Formatting: ${formatTime.toFixed(2)} ms`
    );

    console.log(
      `Total: ${totalTime.toFixed(2)} ms`
    );

    console.log(
      `Products Found: ${products.length}`
    );

    console.log(
      "=================================================="
    );

    // 5. API response
    return NextResponse.json(
      {
        products: formattedProducts,
      },
      {
        headers: {
          "Server-Timing": `db;dur=${queryTime.toFixed(2)}, format;dur=${formatTime.toFixed(2)}, total;dur=${totalTime.toFixed(2)}`,
        },
      }
    );
  } catch (error) {
    const totalTime = performance.now() - totalStart;

    console.error("Featured products API error:", error);

    console.error(
      "API failed after:",
      totalTime.toFixed(2),
      "ms"
    );

    return NextResponse.json(
      {
        message: "Failed to fetch featured products.",
      },
      {
        status: 500,
      }
    );
  }
}
