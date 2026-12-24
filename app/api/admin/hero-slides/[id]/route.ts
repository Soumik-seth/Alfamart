
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import cloudinary from "@/lib/cloudinary";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function checkAdmin() {
  const user = await getCurrentUser();
  return user?.role === "ADMIN";
}

// PATCH: Update an existing hero slide
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { success: false, message: "Admin access required." },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    const existingSlide = await prisma.heroSlide.findUnique({
      where: { id },
    });

    if (!existingSlide) {
      return NextResponse.json(
        { success: false, message: "Hero slide not found." },
        { status: 404 }
      );
    }

    const data: {
      title?: string | null;
      subtitle?: string | null;
      imageUrl?: string;
      publicId?: string;
      buttonText?: string | null;
      buttonLink?: string | null;
      sortOrder?: number;
      isActive?: boolean;
    } = {};

    if ("title" in body) {
      if (body.title !== null && typeof body.title !== "string") {
        return NextResponse.json(
          { success: false, message: "Invalid title." },
          { status: 400 }
        );
      }
      data.title = typeof body.title === "string"
        ? body.title.trim() || null
        : null;
    }

    if ("subtitle" in body) {
      if (body.subtitle !== null && typeof body.subtitle !== "string") {
        return NextResponse.json(
          { success: false, message: "Invalid subtitle." },
          { status: 400 }
        );
      }
      data.subtitle = typeof body.subtitle === "string"
        ? body.subtitle.trim() || null
        : null;
    }

    if ("imageUrl" in body) {
      if (
        typeof body.imageUrl !== "string" ||
        !body.imageUrl.startsWith("https://")
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid image URL." },
          { status: 400 }
        );
      }
      data.imageUrl = body.imageUrl;
    }

    if ("publicId" in body) {
      if (typeof body.publicId !== "string" || !body.publicId.trim()) {
        return NextResponse.json(
          { success: false, message: "Invalid image public ID." },
          { status: 400 }
        );
      }
      data.publicId = body.publicId.trim();
    }

    if ("buttonText" in body) {
      if (
        body.buttonText !== null &&
        typeof body.buttonText !== "string"
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid button text." },
          { status: 400 }
        );
      }
      data.buttonText = typeof body.buttonText === "string"
        ? body.buttonText.trim() || null
        : null;
    }

    if ("buttonLink" in body) {
      if (
        body.buttonLink !== null &&
        typeof body.buttonLink !== "string"
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid button link." },
          { status: 400 }
        );
      }
      data.buttonLink = typeof body.buttonLink === "string"
        ? body.buttonLink.trim() || null
        : null;
    }

    if ("sortOrder" in body) {
      if (!Number.isInteger(body.sortOrder)) {
        return NextResponse.json(
          { success: false, message: "Sort order must be an integer." },
          { status: 400 }
        );
      }
      data.sortOrder = body.sortOrder;
    }

    if ("isActive" in body) {
      if (typeof body.isActive !== "boolean") {
        return NextResponse.json(
          { success: false, message: "Invalid active status." },
          { status: 400 }
        );
      }
      data.isActive = body.isActive;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { success: false, message: "No valid changes provided." },
        { status: 400 }
      );
    }

    const slide = await prisma.heroSlide.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      success: true,
      message: "Hero slide updated successfully.",
      slide,
    });
  } catch (error) {
    console.error("Update hero slide error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update hero slide." },
      { status: 500 }
    );
  }
}

// DELETE: Delete a hero slide and its Cloudinary image
export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    if (!(await checkAdmin())) {
      return NextResponse.json(
        { success: false, message: "Admin access required." },
        { status: 403 }
      );
    }

    const { id } = await params;

    const existingSlide = await prisma.heroSlide.findUnique({
      where: { id },
    });

    if (!existingSlide) {
      return NextResponse.json(
        { success: false, message: "Hero slide not found." },
        { status: 404 }
      );
    }

    // Delete the database record first
    await prisma.heroSlide.delete({
      where: { id },
    });

    // Then remove the image from Cloudinary
    try {
      await cloudinary.uploader.destroy(existingSlide.publicId, {
        resource_type: "image",
      });
    } catch (cloudinaryError) {
      console.error("Cloudinary image deletion failed:", cloudinaryError);
    }

    return NextResponse.json({
      success: true,
      message: "Hero slide deleted successfully.",
    });
  } catch (error) {
    console.error("Delete hero slide error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to delete hero slide." },
      { status: 500 }
    );
  }
}
