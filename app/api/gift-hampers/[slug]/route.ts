
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const hamper = await prisma.giftHamper.findFirst({
      where: {
        slug,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        price: true,
        compareAtPrice: true,
        imageUrl: true,
        stock: true,
        isFeatured: true,
        items: {
          select: {
            id: true,
            quantity: true,
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                stock: true,
                isActive: true,
                images: {
                  orderBy: {
                    sortOrder: "asc",
                  },
                  take: 1,
                  select: {
                    imageUrl: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!hamper) {
      return NextResponse.json(
        {
          success: false,
          message: "Gift hamper not found",
        },
        { status: 404 }
      );
    }

    const price = Number(hamper.price);

    const compareAtPrice =
      hamper.compareAtPrice !== null
        ? Number(hamper.compareAtPrice)
        : null;

    const discount =
      compareAtPrice !== null && compareAtPrice > price
        ? Math.round(
            ((compareAtPrice - price) / compareAtPrice) * 100
          )
        : 0;

    const formattedHamper = {
      ...hamper,
      price,
      compareAtPrice,
      discount,
      items: hamper.items
        .filter((item) => item.product.isActive)
        .map((item) => ({
          id: item.id,
          quantity: item.quantity,
          product: {
            id: item.product.id,
            name: item.product.name,
            slug: item.product.slug,
            price: Number(item.product.price),
            stock: item.product.stock,
            image: item.product.images[0]?.imageUrl || "",
          },
        })),
    };

    return NextResponse.json(
      {
        success: true,
        hamper: formattedHamper,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Single Gift Hamper API Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch gift hamper",
      },
      { status: 500 }
    );
  }
}
