
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { COOKIE_NAME, getUserFromToken } from "@/lib/auth";

async function checkAdmin(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;

  if (!token) return null;

  const user = await getUserFromToken(token);

  if (!user || user.role !== "ADMIN") return null;

  return user;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await checkAdmin(request);

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    const data: {
      status?: "PENDING" | "APPROVED" | "REJECTED";
      adminReply?: string | null;
    } = {};

    if (body.status !== undefined) {
      if (!["PENDING", "APPROVED", "REJECTED"].includes(body.status)) {
        return NextResponse.json(
          { success: false, message: "Invalid review status" },
          { status: 400 }
        );
      }

      data.status = body.status;
    }

    if (body.adminReply !== undefined) {
      if (
        body.adminReply !== null &&
        typeof body.adminReply !== "string"
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid admin reply" },
          { status: 400 }
        );
      }

      data.adminReply = body.adminReply?.trim() || null;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { success: false, message: "No changes provided" },
        { status: 400 }
      );
    }

    const existing = await prisma.review.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Review not found" },
        { status: 404 }
      );
    }

    const review = await prisma.review.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      success: true,
      message: "Review updated successfully",
      review,
    });
  } catch (error) {
    console.error("Admin review PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update review" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await checkAdmin(request);

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    const existing = await prisma.review.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Review not found" },
        { status: 404 }
      );
    }

    await prisma.review.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    console.error("Admin review DELETE error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete review" },
      { status: 500 }
    );
  }
}
