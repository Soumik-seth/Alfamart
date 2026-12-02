
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const policy = await prisma.policy.findFirst({
      where: {
        slug,
        status: "PUBLISHED",
      },
      select: {
        id: true,
        title: true,
        slug: true,
        content: true,
        updatedAt: true,
      },
    });

    if (!policy) {
      return NextResponse.json(
        { error: "Policy not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, policy });
  } catch (error) {
    console.error("Public policy API error:", error);

    return NextResponse.json(
      { error: "Failed to fetch policy" },
      { status: 500 }
    );
  }
}
