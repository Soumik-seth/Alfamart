
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

type RazorpayPayment = {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
};

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Please login to verify your payment.",
        },
        { status: 401 }
      );
    }

    // 2. Check Razorpay credentials
    const keyId = process.env.RAZORPAY_KEY_ID;
    const secret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !secret) {
      return NextResponse.json(
        {
          success: false,
          message: "Razorpay credentials are missing.",
        },
        { status: 500 }
      );
    }

    // 3. Read payment details
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = await request.json();

    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string" ||
      !razorpay_order_id.trim() ||
      !razorpay_payment_id.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid payment details.",
        },
        { status: 400 }
      );
    }

    // 4. Validate signature format
    if (!/^[a-fA-F0-9]{64}$/.test(razorpay_signature)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid payment signature format.",
        },
        { status: 400 }
      );
    }

    // 5. Generate expected signature
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;

    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(body)
      .digest("hex");

    // 6. Compare signatures safely
    const expected = Buffer.from(expectedSignature, "hex");
    const received = Buffer.from(razorpay_signature, "hex");

    const isAuthentic =
      expected.length === received.length &&
      crypto.timingSafeEqual(expected, received);

    if (!isAuthentic) {
      return NextResponse.json(
        {
          success: false,
          message: "Payment signature verification failed.",
        },
        { status: 400 }
      );
    }

    // 7. Find order belonging to the logged-in user
    const order = await prisma.order.findFirst({
      where: {
        razorpayOrderId: razorpay_order_id,
        userId: user.id,
        paymentMethod: "RAZORPAY",
      },
    });

    if (!order) {
      return NextResponse.json(
        {
          success: false,
          message: "Order not found.",
        },
        { status: 404 }
      );
    }

    // 8. Fetch payment details directly from Razorpay
    const razorpayResponse = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(
        razorpay_payment_id
      )}`,
      {
        method: "GET",
        headers: {
          Authorization:
            "Basic " +
            Buffer.from(`${keyId}:${secret}`).toString("base64"),
        },
        cache: "no-store",
      }
    );

    if (!razorpayResponse.ok) {
      console.error(
        "Razorpay payment fetch failed:",
        razorpayResponse.status
      );

      return NextResponse.json(
        {
          success: false,
          message: "Unable to confirm payment with Razorpay.",
        },
        { status: 502 }
      );
    }

    const payment =
      (await razorpayResponse.json()) as RazorpayPayment;

    // 9. Verify payment belongs to this Razorpay order
    if (
      payment.order_id !== razorpay_order_id ||
      payment.id !== razorpay_payment_id
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Payment does not match this order.",
        },
        { status: 400 }
      );
    }

    // 10. Verify amount and currency
    const expectedAmount = Math.round(
      Number(order.totalAmount.toString()) * 100
    );

    if (
      payment.amount !== expectedAmount ||
      payment.currency !== "INR"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Payment amount or currency does not match.",
        },
        { status: 400 }
      );
    }

    // 11. Only captured payments can be marked PAID
    if (payment.status !== "captured") {
      return NextResponse.json(
        {
          success: false,
          message: `Payment is not captured yet. Current status: ${payment.status}`,
        },
        { status: 409 }
      );
    }

    // 12. Update database safely and handle repeated requests
    const updatedOrder = await prisma.$transaction(async (tx) => {
      const currentOrder = await tx.order.findFirst({
        where: {
          id: order.id,
          userId: user.id,
        },
      });

      if (!currentOrder) {
        throw new Error("ORDER_NOT_FOUND");
      }

      // Same payment already verified
      if (
        currentOrder.paymentStatus === "PAID" &&
        currentOrder.razorpayPaymentId === razorpay_payment_id
      ) {
        return currentOrder;
      }

      // Do not overwrite a different successful payment
      if (currentOrder.paymentStatus === "PAID") {
        throw new Error("ORDER_ALREADY_PAID");
      }

      return await tx.order.update({
        where: {
          id: currentOrder.id,
        },
        data: {
          paymentStatus: "PAID",
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
        },
      });
    });

    // 13. Send success response
    return NextResponse.json({
      success: true,
      message: "Payment verified and order updated successfully.",
      order: {
        id: updatedOrder.id,
        orderNumber: updatedOrder.orderNumber,
        paymentStatus: updatedOrder.paymentStatus,
        paymentId: updatedOrder.razorpayPaymentId,
      },
    });

  } catch (error) {
    console.error("Payment verification error:", error);

    if (error instanceof Error) {
      if (error.message === "ORDER_NOT_FOUND") {
        return NextResponse.json(
          {
            success: false,
            message: "Order not found.",
          },
          { status: 404 }
        );
      }

      if (error.message === "ORDER_ALREADY_PAID") {
        return NextResponse.json(
          {
            success: false,
            message: "This order has already been paid using another payment.",
          },
          { status: 409 }
        );
      }
    }

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong during payment verification.",
      },
      { status: 500 }
    );
  }
}
