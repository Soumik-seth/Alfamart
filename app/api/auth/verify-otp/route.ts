
import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { SignJWT } from "jose";
import { prisma } from "@/lib/prisma";

const hashOtp = (otp: string) => {
  return createHash("sha256").update(otp).digest("hex");
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const otp =
      typeof body.otp === "string"
        ? body.otp.trim()
        : "";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, message: "Invalid email address." },
        { status: 400 }
      );
    }

    if (!/^\d{4}$/.test(otp)) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid 4-digit OTP." },
        { status: 400 }
      );
    }

    const resetOtp = await prisma.passwordResetOtp.findFirst({
      where: {
        email,
        usedAt: null,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (!resetOtp) {
      return NextResponse.json(
        { success: false, message: "OTP not found. Please request a new OTP." },
        { status: 400 }
      );
    }

    if (resetOtp.expiresAt < new Date()) {
      await prisma.passwordResetOtp.update({
        where: { id: resetOtp.id },
        data: { usedAt: new Date() },
      });

      return NextResponse.json(
        { success: false, message: "OTP expired. Please request a new OTP." },
        { status: 400 }
      );
    }

    if (resetOtp.attempts >= 5) {
      await prisma.passwordResetOtp.update({
        where: { id: resetOtp.id },
        data: { usedAt: new Date() },
      });

      return NextResponse.json(
        { success: false, message: "Too many incorrect attempts. Please request a new OTP." },
        { status: 429 }
      );
    }

    const submittedHash = hashOtp(otp);

    if (submittedHash !== resetOtp.otpHash) {
      const updatedAttempts = resetOtp.attempts + 1;

      await prisma.passwordResetOtp.update({
        where: { id: resetOtp.id },
        data: {
          attempts: updatedAttempts,
          ...(updatedAttempts >= 5 ? { usedAt: new Date() } : {}),
        },
      });

      return NextResponse.json(
        {
          success: false,
          message:
            updatedAttempts >= 5
              ? "Too many incorrect attempts. Please request a new OTP."
              : `Incorrect OTP. ${5 - updatedAttempts} attempts remaining.`,
        },
        { status: updatedAttempts >= 5 ? 429 : 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unable to verify OTP." },
        { status: 400 }
      );
    }

    const secret = process.env.AUTH_SECRET;

    if (!secret) {
      throw new Error("AUTH_SECRET is missing from environment variables.");
    }

    // Mark OTP as used so it cannot be reused.
    await prisma.passwordResetOtp.update({
      where: { id: resetOtp.id },
      data: { usedAt: new Date() },
    });

    // Generate a short-lived password reset token.
    const resetToken = await new SignJWT({
      email,
      purpose: "password-reset",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime("10m")
      .sign(new TextEncoder().encode(secret));

    return NextResponse.json({
      success: true,
      message: "OTP verified successfully.",
      resetToken,
    });
  } catch (error) {
    console.error("Verify OTP API error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
