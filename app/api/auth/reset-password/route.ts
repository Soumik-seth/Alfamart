
import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const token =
      typeof body.token === "string" ? body.token : "";

    const password =
      typeof body.password === "string" ? body.password : "";

    if (!email || !token || !password) {
      return NextResponse.json(
        { success: false, message: "All fields are required." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, message: "Invalid email address." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        {
          success: false,
          message: "Password must be at least 8 characters long.",
        },
        { status: 400 }
      );
    }

    const secret = process.env.AUTH_SECRET;

    if (!secret) {
      throw new Error("AUTH_SECRET is missing.");
    }

    // Verify password reset token
    let payload;

    try {
      const verified = await jwtVerify(
        token,
        new TextEncoder().encode(secret),
        {
          algorithms: ["HS256"],
        }
      );

      payload = verified.payload;
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Reset link is invalid or expired. Please verify your OTP again.",
        },
        { status: 401 }
      );
    }

    if (
      payload.purpose !== "password-reset" ||
      payload.email !== email ||
      !payload.sub ||
      !payload.iat
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid password reset request." },
        { status: 401 }
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        id: payload.sub,
        email,
      },
      select: {
        id: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Account not found." },
        { status: 404 }
      );
    }

    // Prevent reusing a reset token after a password change.
    const tokenIssuedAt = payload.iat * 1000;

    if (user.updatedAt.getTime() > tokenIssuedAt + 999) {
      return NextResponse.json(
        {
          success: false,
          message: "This reset link has already been used. Please verify your OTP again.",
        },
        { status: 401 }
      );
    }

    // Hash the new password
    const passwordHash = await hash(password, 12);

    // Update only if the account has not changed since token issuance.
    const updateResult = await prisma.user.updateMany({
      where: {
        id: user.id,
        email,
        updatedAt: {
          lte: new Date(tokenIssuedAt + 999),
        },
      },
      data: {
        passwordHash,
      },
    });

    if (updateResult.count !== 1) {
      return NextResponse.json(
        {
          success: false,
          message: "This reset link is no longer valid. Please verify your OTP again.",
        },
        { status: 401 }
      );
    }

    // Invalidate any remaining unused OTPs for this email.
    await prisma.passwordResetOtp.updateMany({
      where: {
        email,
        usedAt: null,
      },
      data: {
        usedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Password reset successfully. Please login with your new password.",
    });
  } catch (error) {
    console.error("Reset password API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong. Please try again.",
      },
      { status: 500 }
    );
  }
}
