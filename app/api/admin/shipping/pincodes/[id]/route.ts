
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { COOKIE_NAME, getUserFromToken } from "@/lib/auth";

async function checkAdmin(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;

  if (!token) return false;

  const user = await getUserFromToken(token);
  return user?.role === "ADMIN";
}

// PATCH: Update pincode or its active status
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await checkAdmin(request))) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.serviceablePincode.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Pincode not found" },
        { status: 404 }
      );
    }

    const data: {
      city?: string | null;
      state?: string | null;
      isActive?: boolean;
    } = {};

    if (body.city !== undefined) {
      data.city = String(body.city).trim() || null;
    }

    if (body.state !== undefined) {
      data.state = String(body.state).trim() || null;
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== "boolean") {
        return NextResponse.json(
          { success: false, message: "Invalid active status" },
          { status: 400 }
        );
      }
      data.isActive = body.isActive;
    }

    const updated = await prisma.serviceablePincode.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      success: true,
      message: "Pincode updated successfully",
      pincode: updated,
    });
  } catch (error) {
    console.error("Pincode PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update pincode" },
      { status: 500 }
    );
  }
}

// DELETE: Remove pincode
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await checkAdmin(request))) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    const existing = await prisma.serviceablePincode.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Pincode not found" },
        { status: 404 }
      );
    }

    await prisma.serviceablePincode.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Pincode deleted successfully",
    });
  } catch (error) {
    console.error("Pincode DELETE error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete pincode" },
      { status: 500 }
    );
  }
}
