
"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import {
  ArrowLeft,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { useCart } from "../../context/CartContext";

import "../../cartcomponentscss/CheckoutPage.css";

type PaymentMethod = "COD" | "RAZORPAY";

export default function CheckoutPage() {
  const router = useRouter();

  const { cartItems, cartTotal, removeFromCart } = useCart();

  const [loading, setLoading] = useState(false);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("COD");

  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    customerName: "",
    customerPhone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const clearCart = () => {
    cartItems.forEach((item) => {
      removeFromCart(item.id);
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");

      if (!cartItems.length) {
        throw new Error("Your cart is empty.");
      }

      const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

      if (paymentMethod === "RAZORPAY") {
        const RazorpayCheckout = window.Razorpay;

        if (!scriptLoaded || !RazorpayCheckout) {
          throw new Error(
            "Payment gateway is still loading. Please try again."
          );
        }

        if (!keyId) {
          throw new Error("Razorpay Key ID is missing.");
        }
      }

      const orderPayload = {
        ...formData,
        paymentMethod,
        items: cartItems.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        })),
      };

      // Create order in backend
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderPayload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to create order.");
      }

      // COD payment
      if (paymentMethod === "COD") {
        clearCart();

        alert(
          `Order placed successfully! Order Number: ${
            data.order?.orderNumber || data.order?.id
          }`
        );

        router.push("/");
        return;
      }

      // Validate Razorpay order details
      if (!data.razorpay?.orderId || !data.razorpay?.amount) {
        throw new Error("Razorpay order details are missing.");
      }

      const RazorpayCheckout = window.Razorpay;

      if (!RazorpayCheckout) {
        throw new Error("Razorpay Checkout is not loaded.");
      }

      // Configure Razorpay Checkout
      const razorpay = new RazorpayCheckout({
        key: data.razorpay.keyId || keyId!,
        amount: Number(data.razorpay.amount),
        currency: data.razorpay.currency || "INR",
        name: "AlfaMart",
        description: "AlfaMart Order Payment",
        order_id: data.razorpay.orderId,

        prefill: {
          name: formData.customerName,
          contact: formData.customerPhone,
        },

        notes: {
          orderId: data.order.id,
        },

        handler: async (paymentResponse) => {
          try {
            setLoading(true);
            setError("");

            // Verify payment with backend
            const verifyResponse = await fetch(
              "/api/payment/verify",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify(paymentResponse),
              }
            );

            const result = await verifyResponse.json();

            if (!verifyResponse.ok || !result.success) {
              setError(
                result.message || "Payment verification failed."
              );
              return;
            }

            // Payment verified and database updated
            if (result.order?.paymentStatus !== "PAID") {
              setError(
                "Payment verification is incomplete. Please contact support."
              );
              return;
            }

            // Clear cart only after successful verification
            clearCart();

            // Show confirmation
            alert(
              `Payment successful! Your order has been confirmed.\nOrder Number: ${
                result.order?.orderNumber ||
                data.order?.orderNumber ||
                data.order?.id
              }`
            );

            // Redirect to homepage
            router.push("/");

          } catch (verificationError) {
            console.error(
              "Payment verification error:",
              verificationError
            );

            setError(
              "Unable to verify payment. Please contact support."
            );
          } finally {
            setLoading(false);
          }
        },

        modal: {
          ondismiss: () => {
            setLoading(false);
            setError("Payment window was closed.");
          },
        },

        theme: {
          color: "#246B3B",
        },
      });

      // Open Razorpay Checkout
      razorpay.open();

    } catch (submitError) {
      console.error("Checkout error:", submitError);

      setError(
        submitError instanceof Error
          ? submitError.message
          : "Something went wrong."
      );

      setLoading(false);
    }
  };

  // Empty cart screen
  if (!cartItems.length) {
    return (
      <>
        <Navbar />

        <main className="checkout-empty">
          <ShoppingBag size={55} />

          <h2>Your cart is empty</h2>

          <p>Add some products before checkout.</p>

          <Link href="/shop" className="checkout-back-btn">
            Continue Shopping
          </Link>
        </main>

        <Footer />
      </>
    );
  }

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setScriptLoaded(true)}
        onError={() => {
          setScriptLoaded(false);
          setError("Unable to load Razorpay Checkout.");
        }}
      />

      <Navbar />

      <main className="checkout-page">
        <div className="checkout-container">

          {/* Breadcrumb */}
          <div className="checkout-breadcrumb">
            <Link href="/cart">
              <ArrowLeft size={15} />
              Back to Cart
            </Link>
          </div>

          {/* Heading */}
          <div className="checkout-heading">
            <p className="checkout-eyebrow">
              COMPLETE YOUR PURCHASE
            </p>

            <h1>Checkout</h1>

            <p>
              Enter your delivery details to place your order.
            </p>
          </div>

          <div className="checkout-layout">

            {/* Checkout Form */}
            <section className="checkout-form-section">

              <div className="checkout-card">

                <div className="checkout-section-heading">
                  <Truck size={24} />

                  <div>
                    <h2>Delivery Information</h2>
                    <p>Where should we deliver your order?</p>
                  </div>
                </div>

                <form onSubmit={handleSubmit}>

                  <div className="checkout-form-grid">

                    <div className="checkout-field">
                      <label>Full Name</label>

                      <input
                        type="text"
                        name="customerName"
                        value={formData.customerName}
                        onChange={handleChange}
                        placeholder="Enter your full name"
                        required
                      />
                    </div>

                    <div className="checkout-field">
                      <label>Phone Number</label>

                      <input
                        type="tel"
                        name="customerPhone"
                        value={formData.customerPhone}
                        onChange={handleChange}
                        placeholder="Enter phone number"
                        required
                        pattern="[0-9]{10,15}"
                      />
                    </div>

                    <div className="checkout-field full-width">
                      <label>Full Address</label>

                      <textarea
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        placeholder="House number, street, area"
                        required
                        rows={3}
                      />
                    </div>

                    <div className="checkout-field">
                      <label>City</label>

                      <input
                        type="text"
                        name="city"
                        value={formData.city}
                        onChange={handleChange}
                        placeholder="Enter city"
                        required
                      />
                    </div>

                    <div className="checkout-field">
                      <label>State</label>

                      <input
                        type="text"
                        name="state"
                        value={formData.state}
                        onChange={handleChange}
                        placeholder="Enter state"
                        required
                      />
                    </div>

                    <div className="checkout-field">
                      <label>Pincode</label>

                      <input
                        type="text"
                        name="pincode"
                        value={formData.pincode}
                        onChange={handleChange}
                        placeholder="6-digit pincode"
                        required
                        pattern="[0-9]{6}"
                        maxLength={6}
                      />
                    </div>

                  </div>

                  {/* Payment Method */}
                  <div className="checkout-payment-section">

                    <div className="checkout-section-heading">
                      <ShieldCheck size={24} />

                      <div>
                        <h2>Payment Method</h2>
                        <p>Select your preferred payment method.</p>
                      </div>
                    </div>

                    <label
                      className={`payment-option ${
                        paymentMethod === "COD" ? "selected" : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="COD"
                        checked={paymentMethod === "COD"}
                        onChange={() => setPaymentMethod("COD")}
                      />

                      <div>
                        <strong>Cash on Delivery</strong>
                        <p>Pay when your order arrives.</p>
                      </div>

                      <span className="payment-tag">AVAILABLE</span>
                    </label>

                    <label
                      className={`payment-option ${
                        paymentMethod === "RAZORPAY" ? "selected" : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="RAZORPAY"
                        checked={paymentMethod === "RAZORPAY"}
                        onChange={() =>
                          setPaymentMethod("RAZORPAY")
                        }
                      />

                      <div>
                        <strong>Online Payment</strong>
                        <p>Pay securely using Razorpay.</p>
                      </div>

                      <span className="payment-tag">
                        RAZORPAY
                      </span>
                    </label>

                  </div>

                  {/* Error */}
                  {error && (
                    <div className="checkout-error">
                      {error}
                    </div>
                  )}

                  {/* Submit */}
                  <button
                    type="submit"
                    className="place-order-btn"
                    disabled={
                      loading ||
                      (paymentMethod === "RAZORPAY" && !scriptLoaded)
                    }
                  >
                    {loading
                      ? "Please wait..."
                      : paymentMethod === "COD"
                        ? "Place Order"
                        : !scriptLoaded
                          ? "Loading Payment..."
                          : "Proceed to Payment"}
                  </button>

                  <p className="checkout-secure-note">
                    <ShieldCheck size={15} />
                    Secure and safe checkout
                  </p>

                </form>
              </div>
            </section>

            {/* Order Summary */}
            <aside className="checkout-summary">

              <h2>Order Summary</h2>

              <div className="checkout-products">

                {cartItems.map((item) => (
                  <div
                    className="checkout-product"
                    key={item.id}
                  >
                    <div className="checkout-product-info">
                      <strong>{item.name}</strong>

                      <span>
                        {item.weight} × {item.quantity}
                      </span>
                    </div>

                    <strong>
                      ₹{(item.price * item.quantity).toFixed(2)}
                    </strong>
                  </div>
                ))}

              </div>

              <div className="checkout-summary-row">
                <span>Subtotal</span>

                <strong>
                  ₹{Number(cartTotal).toFixed(2)}
                </strong>
              </div>

              <div className="checkout-summary-row">
                <span>Shipping</span>

                <strong>Calculated at checkout</strong>
              </div>

              <div className="checkout-summary-divider" />

              <div className="checkout-summary-total">
                <span>Cart Total</span>

                <strong>
                  ₹{Number(cartTotal).toFixed(2)}
                </strong>
              </div>

              <p className="checkout-shipping-note">
                Shipping charges, if applicable, will be
                calculated at checkout.
              </p>

              <div className="checkout-summary-divider" />

              <Link
                href="/cart"
                className="checkout-edit-cart"
              >
                <ArrowLeft size={15} />
                Edit Cart
              </Link>

              <div className="checkout-summary-row">
                <span>
                  <ShieldCheck size={15} /> Secure Checkout
                </span>
              </div>

              <div className="checkout-summary-row">
                <span>
                  <Truck size={15} /> Reliable Delivery
                </span>
              </div>

            </aside>

          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
