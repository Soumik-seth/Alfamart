
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { COOKIE_NAME, getUserFromToken } from "@/lib/auth";

async function checkAdmin(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;

  if (!token) return false;

  const user = await getUserFromToken(token);
  return user?.role === "ADMIN";
}

// GET: Fetch shipping settings
export async function GET(request: NextRequest) {
  try {
    if (!(await checkAdmin(request))) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    let settings = await prisma.shippingSettings.findUnique({
      where: { id: "default" },
    });

    if (!settings) {
      settings = await prisma.shippingSettings.create({
        data: { id: "default" },
      });
    }

    return NextResponse.json({
      success: true,
      settings,
    });
  } catch (error) {
    console.error("Shipping settings GET error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch shipping settings" },
      { status: 500 }
    );
  }
}

// PATCH: Update shipping settings
export async function PATCH(request: NextRequest) {
  try {
    if (!(await checkAdmin(request))) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const {
      standardShippingCharge,
      freeShippingMinAmount,
      isShippingEnabled,
      estimatedMinDays,
      estimatedMaxDays,
    } = body;

    const data: {
      standardShippingCharge?: number;
      freeShippingMinAmount?: number;
      isShippingEnabled?: boolean;
      estimatedMinDays?: number;
      estimatedMaxDays?: number;
    } = {};

    if (standardShippingCharge !== undefined) {
      const value = Number(standardShippingCharge);
      if (!Number.isFinite(value) || value < 0) {
        return NextResponse.json(
          { success: false, message: "Invalid shipping charge" },
          { status: 400 }
        );
      }
      data.standardShippingCharge = value;
    }

    if (freeShippingMinAmount !== undefined) {
      const value = Number(freeShippingMinAmount);
      if (!Number.isFinite(value) || value < 0) {
        return NextResponse.json(
          { success: false, message: "Invalid free shipping amount" },
          { status: 400 }
        );
      }
      data.freeShippingMinAmount = value;
    }

    if (isShippingEnabled !== undefined) {
      if (typeof isShippingEnabled !== "boolean") {
        return NextResponse.json(
          { success: false, message: "Invalid shipping status" },
          { status: 400 }
        );
      }
      data.isShippingEnabled = isShippingEnabled;
    }

    if (estimatedMinDays !== undefined) {
      const value = Number(estimatedMinDays);
      if (!Number.isInteger(value) || value < 1 || value > 60) {
        return NextResponse.json(
          { success: false, message: "Invalid minimum delivery days" },
          { status: 400 }
        );
      }
      data.estimatedMinDays = value;
    }

    if (estimatedMaxDays !== undefined) {
      const value = Number(estimatedMaxDays);
      if (!Number.isInteger(value) || value < 1 || value > 60) {
        return NextResponse.json(
          { success: false, message: "Invalid maximum delivery days" },
          { status: 400 }
        );
      }
      data.estimatedMaxDays = value;
    }

    const current = await prisma.shippingSettings.findUnique({
      where: { id: "default" },
    });

    const minDays = data.estimatedMinDays ?? current?.estimatedMinDays ?? 3;
    const maxDays = data.estimatedMaxDays ?? current?.estimatedMaxDays ?? 7;

    if (minDays > maxDays) {
      return NextResponse.json(
        { success: false, message: "Minimum delivery days cannot exceed maximum days" },
        { status: 400 }
      );
    }

    const settings = await prisma.shippingSettings.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        ...data,
      },
      update: data,
    });

    return NextResponse.json({
      success: true,
      message: "Shipping settings updated successfully",
      settings,
    });
  } catch (error) {
    console.error("Shipping settings PATCH error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update shipping settings" },
      { status: 500 }
    );
  }
}
