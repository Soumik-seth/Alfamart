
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

    const existing = await prisma.policy.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Policy not found" },
        { status: 404 }
      );
    }

    const data: {
      title?: string;
      slug?: string;
      content?: string;
      status?: "DRAFT" | "PUBLISHED";
      publishedAt?: Date | null;
    } = {};

    if (body.title !== undefined) {
      if (typeof body.title !== "string" || !body.title.trim()) {
        return NextResponse.json(
          { success: false, message: "Valid title is required" },
          { status: 400 }
        );
      }
      data.title = body.title.trim();
    }

    if (body.slug !== undefined) {
      if (
        typeof body.slug !== "string" ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug.trim().toLowerCase())
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid policy slug" },
          { status: 400 }
        );
      }
      data.slug = body.slug.trim().toLowerCase();
    }

    if (body.content !== undefined) {
      if (typeof body.content !== "string" || !body.content.trim()) {
        return NextResponse.json(
          { success: false, message: "Policy content cannot be empty" },
          { status: 400 }
        );
      }
      data.content = body.content.trim();
    }

    if (body.status !== undefined) {
      if (!["DRAFT", "PUBLISHED"].includes(body.status)) {
        return NextResponse.json(
          { success: false, message: "Invalid policy status" },
          { status: 400 }
        );
      }

      data.status = body.status;

      if (body.status === "PUBLISHED") {
        data.publishedAt = existing.publishedAt || new Date();
      } else {
        data.publishedAt = null;
      }
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { success: false, message: "No changes provided" },
        { status: 400 }
      );
    }

    const policy = await prisma.policy.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      success: true,
      message: "Policy updated successfully",
      policy,
    });
  } catch (error) {
    console.error("Admin policy PATCH error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update policy. Slug may already exist." },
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

    const existing = await prisma.policy.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Policy not found" },
        { status: 404 }
      );
    }

    await prisma.policy.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Policy deleted successfully",
    });
  } catch (error) {
    console.error("Admin policy DELETE error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to delete policy" },
      { status: 500 }
    );
  }
}
