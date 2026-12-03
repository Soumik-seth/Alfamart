
"use client";

import { useState } from "react";
import Script from "next/script";

export default function PaymentTestPage() {
  const [loading, setLoading] = useState(false);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [message, setMessage] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<
    "idle" | "success" | "error"
  >("idle");

  const handlePayment = async () => {
    try {
      setLoading(true);
      setMessage("");
      setPaymentStatus("idle");

      if (!scriptLoaded || !window.Razorpay) {
        throw new Error("Razorpay Checkout is not loaded yet.");
      }

      const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

      if (!keyId) {
        throw new Error("Razorpay Key ID is missing.");
      }

      // Step 1: Create Razorpay order
      const response = await fetch("/api/payment/create-order", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Order creation failed.");
      }

      // Step 2: Configure Razorpay Checkout
      const options = {
        key: keyId,
        amount: Number(data.order.amount),
        currency: data.order.currency,
        name: "AlfaMart",
        description: "AlfaMart Test Payment",
        order_id: data.order.id,

        prefill: {
          name: "",
          email: "",
          contact: "",
        },

        // Step 3: Verify payment on backend
        handler: async (paymentResponse: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          try {
            setLoading(true);
            setMessage("Verifying your payment...");

            const verifyResponse = await fetch("/api/payment/verify", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(paymentResponse),
            });

            const result = await verifyResponse.json();

            if (!verifyResponse.ok || !result.success) {
              setPaymentStatus("error");
              setMessage(
                result.message || "Payment verification failed."
              );
              return;
            }

            setPaymentStatus("success");
            setMessage(
              "Payment verified successfully! Thank you for shopping with AlfaMart."
            );

            console.log("Verified payment:", result);
          } catch (error) {
            console.error("Verification error:", error);

            setPaymentStatus("error");
            setMessage(
              "Unable to verify payment. Please contact support."
            );
          } finally {
            setLoading(false);
          }
        },

        modal: {
          ondismiss: () => {
            setLoading(false);
            setMessage("Payment window closed.");
            setPaymentStatus("idle");
          },
        },

        theme: {
          color: "#246B3B",
        },
      };

      // Step 4: Open Razorpay Checkout
      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      console.error("Payment error:", error);

      setPaymentStatus("error");

      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );

      setLoading(false);
    }
  };

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setScriptLoaded(true)}
        onError={() => {
          setMessage("Unable to load Razorpay Checkout.");
          setPaymentStatus("error");
        }}
      />

      <main className="min-h-screen bg-[#F8F5E9] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8 text-center">
          <h1 className="text-3xl font-bold text-[#246B3B]">
            AlfaMart
          </h1>

          <p className="text-gray-500 mt-2">
            Razorpay Test Payment
          </p>

          <div className="my-8">
            <p className="text-gray-500 text-sm">
              Test Amount
            </p>

            <h2 className="text-4xl font-bold text-[#174B2C] mt-2">
              ₹1.00
            </h2>
          </div>

          <button
            onClick={handlePayment}
            disabled={loading || !scriptLoaded}
            className="w-full bg-[#246B3B] hover:bg-[#174B2C] disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition"
          >
            {loading
              ? "Please wait..."
              : !scriptLoaded
                ? "Loading Payment..."
                : "Pay Now"}
          </button>

          {message && (
            <div
              className={`mt-5 p-3 rounded-lg text-sm break-words ${
                paymentStatus === "success"
                  ? "bg-green-100 text-green-800"
                  : paymentStatus === "error"
                    ? "bg-red-100 text-red-700"
                    : "bg-gray-100 text-gray-700"
              }`}
            >
              {message}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
