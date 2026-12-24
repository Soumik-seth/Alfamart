
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

async function checkAdmin() {
  const user = await getCurrentUser();
  return user?.role === "ADMIN";
}

// GET: Fetch all hero slides
export async function GET() {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { success: false, message: "Admin access required." },
        { status: 403 }
      );
    }

    const slides = await prisma.heroSlide.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ success: true, slides });
  } catch (error) {
    console.error("Fetch hero slides error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch hero slides." },
      { status: 500 }
    );
  }
}

// POST: Create a new hero slide
export async function POST(request: NextRequest) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { success: false, message: "Admin access required." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const {
      title,
      subtitle,
      imageUrl,
      publicId,
      buttonText,
      buttonLink,
      sortOrder,
      isActive,
    } = body;

    if (
      typeof imageUrl !== "string" ||
      !imageUrl.startsWith("https://") ||
      typeof publicId !== "string" ||
      !publicId.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "A valid uploaded image is required." },
        { status: 400 }
      );
    }

    const slide = await prisma.heroSlide.create({
      data: {
        title: typeof title === "string" ? title.trim() || null : null,
        subtitle:
          typeof subtitle === "string" ? subtitle.trim() || null : null,
        imageUrl,
        publicId: publicId.trim(),
        buttonText:
          typeof buttonText === "string"
            ? buttonText.trim() || null
            : null,
        buttonLink:
          typeof buttonLink === "string"
            ? buttonLink.trim() || null
            : null,
        sortOrder:
          Number.isInteger(sortOrder) ? sortOrder : 0,
        isActive:
          typeof isActive === "boolean" ? isActive : true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Hero slide created successfully.",
        slide,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create hero slide error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to create hero slide." },
      { status: 500 }
    );
  }
}
