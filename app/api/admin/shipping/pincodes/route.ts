
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { COOKIE_NAME, getUserFromToken } from "@/lib/auth";

async function checkAdmin(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;

  if (!token) return false;

  const user = await getUserFromToken(token);
  return user?.role === "ADMIN";
}

// GET: List pincodes with search and pagination
export async function GET(request: NextRequest) {
  try {
    if (!(await checkAdmin(request))) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 20));

    const where = search
      ? {
          OR: [
            { pincode: { contains: search } },
            { city: { contains: search, mode: "insensitive" as const } },
            { state: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {};

    const [pincodes, total, activeCount] = await Promise.all([
      prisma.serviceablePincode.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.serviceablePincode.count({ where }),
      prisma.serviceablePincode.count({ where: { isActive: true } }),
    ]);

    return NextResponse.json({
      success: true,
      pincodes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        total: await prisma.serviceablePincode.count(),
        active: activeCount,
        inactive: await prisma.serviceablePincode.count({
          where: { isActive: false },
        }),
      },
    });
  } catch (error) {
    console.error("Pincode GET error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch pincodes" },
      { status: 500 }
    );
  }
}

// POST: Add a pincode
export async function POST(request: NextRequest) {
  try {
    if (!(await checkAdmin(request))) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const pincode = String(body.pincode ?? "").trim();
    const city = String(body.city ?? "").trim();
    const state = String(body.state ?? "").trim();

    if (!/^\d{6}$/.test(pincode)) {
      return NextResponse.json(
        { success: false, message: "Enter a valid 6-digit Indian pincode" },
        { status: 400 }
      );
    }

    const existing = await prisma.serviceablePincode.findUnique({
      where: { pincode },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, message: "This pincode already exists" },
        { status: 409 }
      );
    }

    const newPincode = await prisma.serviceablePincode.create({
      data: {
        pincode,
        city: city || null,
        state: state || null,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Pincode added successfully",
      pincode: newPincode,
    });
  } catch (error) {
    console.error("Pincode POST error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to add pincode" },
      { status: 500 }
    );
  }
}
