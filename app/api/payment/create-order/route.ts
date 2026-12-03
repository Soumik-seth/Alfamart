
import { NextResponse } from "next/server";
import Razorpay from "razorpay";

export async function POST() {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          success: false,
          message: "Razorpay API keys are missing",
        },
        { status: 500 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    // Temporary test amount: ₹1 = 100 paise
    const order = await razorpay.orders.create({
      amount: 100,
      currency: "INR",
      receipt: `alfamart_test_${Date.now()}`,
    });

    return NextResponse.json({
      success: true,
      message: "Razorpay order created successfully",
      order,
      keyId,
    });
  } catch (error) {
    console.error("Razorpay order creation error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create Razorpay order",
      },
      { status: 500 }
    );
  }
}
