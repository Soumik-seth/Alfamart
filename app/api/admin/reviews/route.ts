
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { COOKIE_NAME, getUserFromToken } from "@/lib/auth";

async function checkAdmin(token?: string) {
  if (!token) return null;

  const user = await getUserFromToken(token);

  if (!user || user.role !== "ADMIN") return null;

  return user;
}

export async function GET(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;

  try {
    const admin = await checkAdmin(token);

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = 10;

    const where: any = {};

    if (status && ["PENDING", "APPROVED", "REJECTED"].includes(status)) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { comment: { contains: search, mode: "insensitive" } },
        { title: { contains: search, mode: "insensitive" } },
        { user: { name: { contains: search, mode: "insensitive" } } },
        { product: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [reviews, total, pending, approved, rejected] =
      await Promise.all([
        prisma.review.findMany({
          where,
          include: {
            user: {
              select: { id: true, name: true, email: true },
            },
            product: {
              select: { id: true, name: true, images: true },
            },
          },
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.review.count({ where }),
        prisma.review.count({ where: { status: "PENDING" } }),
        prisma.review.count({ where: { status: "APPROVED" } }),
        prisma.review.count({ where: { status: "REJECTED" } }),
      ]);

    return NextResponse.json({
      success: true,
      reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        pending,
        approved,
        rejected,
        total: pending + approved + rejected,
      },
    });
  } catch (error) {
    console.error("Admin reviews GET error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch reviews" },
      { status: 500 }
    );
  }
}
