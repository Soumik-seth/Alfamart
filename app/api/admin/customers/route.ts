
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromToken, COOKIE_NAME } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    // Admin authentication
    const token = request.cookies.get(COOKIE_NAME)?.value;
    const admin = await getUserFromToken(token);

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (admin.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Admin access required" },
        { status: 403 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search")?.trim() || "";

    const page = Math.max(
      1,
      Number(searchParams.get("page")) || 1
    );

    const limit = 10;
    const skip = (page - 1) * limit;

    const where = {
      role: "CUSTOMER" as const,
      ...(search
        ? {
            OR: [
              {
                name: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                email: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    };

    const [customers, totalCustomers, totalOrders, revenue] =
      await Promise.all([
        prisma.user.findMany({
          where,
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
            orders: {
              select: {
                id: true,
                totalAmount: true,
                status: true,
                paymentStatus: true,
                customerPhone: true,
                createdAt: true,
              },
              orderBy: {
                createdAt: "desc",
              },
              take: 1,
            },
            _count: {
              select: {
                orders: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
          skip,
          take: limit,
        }),

        prisma.user.count({ where }),

        prisma.order.count({
          where: {
            user: { role: "CUSTOMER" },
          },
        }),

        prisma.order.aggregate({
          where: {
            status: "DELIVERED",
            paymentStatus: "PAID",
          },
          _sum: {
            totalAmount: true,
          },
        }),
      ]);

    const formattedCustomers = customers.map((customer) => ({
      id: customer.id,
      name: customer.name,
      email: customer.email,
      createdAt: customer.createdAt,
      phone: customer.orders[0]?.customerPhone || "Not available",
      totalOrders: customer._count.orders,
      lastOrder: customer.orders[0] || null,
    }));

    return NextResponse.json({
      success: true,
      customers: formattedCustomers,
      stats: {
        totalCustomers,
        totalOrders,
        totalRevenue: Number(revenue._sum.totalAmount || 0),
      },
      pagination: {
        page,
        limit,
        total: totalCustomers,
        totalPages: Math.ceil(totalCustomers / limit),
      },
    });
  } catch (error) {
    console.error("ADMIN CUSTOMERS GET ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch customers",
      },
      { status: 500 }
    );
  }
}
