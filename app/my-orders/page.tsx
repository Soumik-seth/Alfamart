
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import "./MyOrders.css";

type OrderItem = {
  id: string;
  productId?: string;
  productName: string;
  productImage?: string | null;
  price: number;
  quantity: number;
  weight?: number | null;
  weightUnit?: string | null;
};

type OrderStatusHistory = {
  id: string;
  status: string;
  note: string | null;
  changedAt: string;
};

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  shippingCharge: number;
  discount: number;
  totalAmount: number;
  customerName: string;
  customerPhone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  createdAt: string;
  items: OrderItem[];
  statusHistory?: OrderStatusHistory[];
};

const TRACKING_STEPS = [
  {
    status: "PENDING",
    title: "Order Placed",
    shortTitle: "Placed",
    description: "Your order has been placed successfully.",
  },
  {
    status: "ACCEPTED",
    title: "Order Accepted",
    shortTitle: "Accepted",
    description: "Your order has been accepted by our team.",
  },
  {
    status: "SHIPPED",
    title: "Order Shipped",
    shortTitle: "Shipped",
    description: "Your order is on its way.",
  },
  {
    status: "DELIVERED",
    title: "Order Delivered",
    shortTitle: "Delivered",
    description: "Your order has been delivered successfully.",
  },
];

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(date: string) {
  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatPrice(price: number) {
  return `₹${Number(price || 0).toLocaleString("en-IN")}`;
}

function getStatusClass(status: string) {
  switch (status?.toUpperCase()) {
    case "DELIVERED":
      return "delivered";
    case "SHIPPED":
      return "shipped";
    case "ACCEPTED":
      return "accepted";
    case "REJECTED":
    case "CANCELLED":
      return "rejected";
    default:
      return "pending";
  }
}

function getPaymentClass(status: string) {
  switch (status?.toUpperCase()) {
    case "PAID":
      return "paid";
    case "FAILED":
    case "REFUNDED":
      return "failed";
    default:
      return "payment-pending";
  }
}

function OrderTracking({
  status,
  createdAt,
  statusHistory,
}: {
  status: string;
  createdAt: string;
  statusHistory?: OrderStatusHistory[];
}) {
  const normalizedStatus = status?.toUpperCase();

  const currentIndex = TRACKING_STEPS.findIndex(
    (step) => step.status === normalizedStatus
  );

  if (
    normalizedStatus === "REJECTED" ||
    normalizedStatus === "CANCELLED"
  ) {
    const terminalHistory = statusHistory?.find(
      (entry) => entry.status.toUpperCase() === normalizedStatus
    );

    return (
      <div className="order-tracking-terminal">
        <strong>
          {normalizedStatus === "REJECTED"
            ? "Order Rejected"
            : "Order Cancelled"}
        </strong>

        <p>
          {normalizedStatus === "REJECTED"
            ? "Unfortunately, your order has been rejected by our team."
            : "This order has been cancelled."}
        </p>

        {terminalHistory && (
          <span className="tracking-date">
            {formatDateTime(terminalHistory.changedAt)}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="order-tracking">
      <h3>Order Tracking</h3>

      <div className="tracking-steps">
        {TRACKING_STEPS.map((step, index) => {
          const completed = currentIndex >= index;
          const current = currentIndex === index;
          const isLast = index === TRACKING_STEPS.length - 1;

          // Find the actual timestamp for this tracking status
          const historyEntry = statusHistory?.find(
            (entry) => entry.status.toUpperCase() === step.status
          );

          // For older orders without a PENDING history entry,
          // use the actual order creation time only.
          const timestamp =
            historyEntry?.changedAt ||
            (step.status === "PENDING" ? createdAt : null);

          return (
            <div
              className={`tracking-step ${
                completed ? "completed" : ""
              } ${current ? "current" : ""}`}
              key={step.status}
            >
              <div className="tracking-indicator">
                <span className="tracking-dot">
                  {completed ? "✓" : ""}
                </span>

                {!isLast && <span className="tracking-line" />}
              </div>

              <div className="tracking-content">
                <strong>
                  <span className="title-full">{step.title}</span>
                  <span className="title-short">{step.shortTitle}</span>
                </strong>

                <p>{step.description}</p>

                {timestamp && completed && (
                  <span className="tracking-date">
                    {formatDateTime(timestamp)}
                  </span>
                )}

                {current && (
                  <span className="tracking-current-label">
                    Current Status
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function MyOrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchOrders() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/orders", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        if (response.status === 401) {
          router.push("/login");
          return;
        }

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load orders.");
        }

        if (active) {
          setOrders(data.orders || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchOrders();

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <>
      <Navbar />

      <main className="my-orders-page">
        <div className="my-orders-container">
          <div className="my-orders-heading">
            <span className="orders-eyebrow">ALFAMART ACCOUNT</span>
            <h1>My Orders</h1>
            <p>
              Track your orders and check your purchase details.
            </p>
          </div>

          {loading && (
            <div className="orders-message">
              <div className="orders-loader" />
              <p>Loading your orders...</p>
            </div>
          )}

          {!loading && error && (
            <div className="orders-message orders-error">
              <p>{error}</p>
              <button onClick={() => window.location.reload()}>
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && orders.length === 0 && (
            <div className="orders-empty">
              <div className="empty-order-icon">📦</div>
              <h2>No Orders Yet</h2>
              <p>
                You have not placed any orders yet. Explore our
                products and start shopping.
              </p>
              <button onClick={() => router.push("/shop")}>
                Explore Products
              </button>
            </div>
          )}

          {!loading &&
            !error &&
            orders.map((order) => (
              <article className="order-card" key={order.id}>
                <div className="order-card-header">
                  <div>
                    <span className="order-label">ORDER NUMBER</span>
                    <h2>#{order.orderNumber}</h2>
                    <p className="order-date">
                      Placed on {formatDate(order.createdAt)}
                    </p>
                  </div>

                  <div className="order-status-group">
                    <span
                      className={`order-status ${getStatusClass(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </span>

                    <span
                      className={`payment-status ${getPaymentClass(
                        order.paymentStatus
                      )}`}
                    >
                      Payment: {order.paymentStatus}
                    </span>
                  </div>
                </div>

                <div className="order-products">
                  <h3>Order Items</h3>

                  {order.items?.map((item) => (
                    <div className="order-product" key={item.id}>
                      <div className="order-product-image">
                        {item.productImage ? (
                          <img
                            src={item.productImage}
                            alt={item.productName}
                          />
                        ) : (
                          <span>🌿</span>
                        )}
                      </div>

                      <div className="order-product-info">
                        <h4>{item.productName}</h4>

                        {item.weight && (
                          <p>
                            {item.weight} {item.weightUnit || ""}
                          </p>
                        )}

                        <p>Quantity: {item.quantity}</p>
                      </div>

                      <strong className="order-product-price">
                        {formatPrice(item.price * item.quantity)}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="order-address-section">
                  <div className="order-address">
                    <h3>Delivery Address</h3>
                    <p>{order.customerName}</p>
                    <p>{order.customerPhone}</p>
                    <p>
                      {order.address}, {order.city}, {order.state} -{" "}
                      {order.pincode}
                    </p>
                  </div>

                  <div className="order-payment">
                    <h3>Payment Details</h3>

                    <p>
                      Payment Method:{" "}
                      <strong>{order.paymentMethod}</strong>
                    </p>

                    <p>
                      Subtotal:{" "}
                      <strong>{formatPrice(order.subtotal)}</strong>
                    </p>

                    <p>
                      Shipping:{" "}
                      <strong>
                        {formatPrice(order.shippingCharge)}
                      </strong>
                    </p>

                    <p>
                      Discount:{" "}
                      <strong>{formatPrice(order.discount)}</strong>
                    </p>

                    <div className="order-total">
                      <span>Total Amount</span>
                      <strong>{formatPrice(order.totalAmount)}</strong>
                    </div>
                  </div>
                </div>

                <OrderTracking
                  status={order.status}
                  createdAt={order.createdAt}
                  statusHistory={order.statusHistory}
                />
              </article>
            ))}
        </div>
      </main>

      <Footer />
    </>
  );
}
