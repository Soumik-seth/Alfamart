
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      where: {
        isActive: true,
        showOnHomepage: true,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        imageUrl: true,
        sortOrder: true,
      },
      orderBy: [
        { sortOrder: "asc" },
        { createdAt: "asc" },
      ],
    });

    return NextResponse.json({ categories });
  } catch (error) {
    console.error("Homepage categories API error:", error);

    return NextResponse.json(
      { message: "Failed to fetch homepage categories." },
      { status: 500 }
    );
  }
}
