
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please login first." },
        { status: 401 }
      );
    }

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Admin access required." },
        { status: 403 }
      );
    }

    const policies = await prisma.policy.findMany({
      orderBy: {
        updatedAt: "desc",
      },
    });

    return NextResponse.json({ policies });
  } catch (error) {
    console.error("GET policies error:", error);

    return NextResponse.json(
      { message: "Failed to fetch policies." },
      { status: 500 }
    );
  }
}
