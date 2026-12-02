
import { NextRequest, NextResponse } from "next/server";
import { randomInt, createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { sendOtpEmail } from "@/lib/mailer";

// Hash OTP before saving it in the database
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

    // Validate email
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter a valid email address.",
        },
        { status: 400 }
      );
    }

    // Check whether user exists
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    const successMessage =
      "If an account exists with this email, an OTP will be sent.";

    // Do not reveal whether an email is registered
    if (!user) {
      return NextResponse.json({
        success: true,
        message: successMessage,
      });
    }

    const now = new Date();

    // Check recent OTP request (60-second cooldown)
    const recentOtp = await prisma.passwordResetOtp.findFirst({
      where: {
        email,
        createdAt: {
          gt: new Date(now.getTime() - 60 * 1000),
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (recentOtp) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Please wait 60 seconds before requesting another OTP.",
        },
        { status: 429 }
      );
    }

    // Generate a secure 4-digit OTP
    const otp = randomInt(1000, 10000).toString();
    const otpHash = hashOtp(otp);

    // Invalidate previous unused OTPs
    await prisma.passwordResetOtp.updateMany({
      where: {
        email,
        usedAt: null,
      },
      data: {
        usedAt: now,
      },
    });

    // Save hashed OTP in database (valid for 5 minutes)
    await prisma.passwordResetOtp.create({
      data: {
        email,
        otpHash,
        expiresAt: new Date(now.getTime() + 5 * 60 * 1000),
      },
    });

    // Send OTP through Gmail
    try {
      await sendOtpEmail(email, otp);
    } catch (emailError) {
      console.error("Forgot password email error:", emailError);

      // Invalidate OTP if email sending fails
      await prisma.passwordResetOtp.updateMany({
        where: {
          email,
          otpHash,
          usedAt: null,
        },
        data: {
          usedAt: new Date(),
        },
      });

      return NextResponse.json(
        {
          success: false,
          message: "Unable to send OTP. Please try again later.",
        },
        { status: 500 }
      );
    }

    // Success response
    return NextResponse.json({
      success: true,
      message: successMessage,
    });
  } catch (error) {
    console.error("Forgot password API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong. Please try again.",
      },
      { status: 500 }
    );
  }
}
