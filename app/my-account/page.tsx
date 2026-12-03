
"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import Link from "next/link";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

import "../../componentscss/MyAccount.css";

type User = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  createdAt: string;
};

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  total: number;
  createdAt: string;
  items: {
    id: string;
    productName: string;
    productImage?: string | null;
    price: number;
    quantity: number;
    weight?: number | null;
    weightUnit?: string | null;
  }[];
};

export default function MyAccountPage() {
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Load Account Details and Orders
  useEffect(() => {
    async function loadAccount() {
      try {
        const [accountResponse, ordersResponse] = await Promise.all([
          fetch("/api/account"),
          fetch("/api/orders"),
        ]);

        const accountData = await accountResponse.json();
        const ordersData = await ordersResponse.json();

        if (accountResponse.status === 401) {
          window.location.href = "/login";
          return;
        }

        if (!accountResponse.ok || !accountData.success) {
          throw new Error(
            accountData.message || "Unable to load account"
          );
        }

        setUser(accountData.user);

        setForm({
          name: accountData.user.name || "",
          email: accountData.user.email || "",
          phone: accountData.user.phone || "",
        });

        if (ordersResponse.ok && ordersData.success) {
          setOrders(ordersData.orders || []);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    }

    loadAccount();
  }, []);

  // Profile Input Handler
  const handleProfileChange = (
    e: ChangeEvent<HTMLInputElement>
  ) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Password Input Handler
  const handlePasswordChange = (
    e: ChangeEvent<HTMLInputElement>
  ) => {
    setPasswordForm({
      ...passwordForm,
      [e.target.name]: e.target.value,
    });
  };

  // Update Profile
  const handleProfileSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to update profile"
        );
      }

      setUser(data.user);

      setForm({
        name: data.user.name,
        email: data.user.email,
        phone: data.user.phone || "",
      });

      setMessage("Profile updated successfully!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  };

  // Change Password
  const handlePasswordSubmit = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setChangingPassword(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/account/password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(passwordForm),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to change password"
        );
      }

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setMessage("Password changed successfully!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setChangingPassword(false);
    }
  };

  // Date Format
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  // Loading State
  if (loading) {
    return (
      <>
        <Navbar />
        <div className="account-loading">
          Loading your account...
        </div>
        <Footer />
      </>
    );
  }

  // User Not Found
  if (!user) {
    return (
      <>
        <Navbar />

        <div className="account-loading">
          {error || "Unable to load your account."}
          <Link href="/login">Login</Link>
        </div>

        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="account-page">
        <div className="account-container">

          {/* Page Heading */}
          <div className="account-heading">
            <span>MY ACCOUNT</span>

            <h1>Welcome, {user.name}</h1>

            <p>
              Manage your profile and view your orders.
            </p>
          </div>

          {/* Success and Error Messages */}
          {message && (
            <div className="account-success">
              {message}
            </div>
          )}

          {error && (
            <div className="account-error">
              {error}
            </div>
          )}

          {/* Profile Information */}
          <section className="account-card">
            <div className="account-card-heading">
              <div>
                <span className="account-eyebrow">
                  PERSONAL DETAILS
                </span>

                <h2>Profile Information</h2>
              </div>
            </div>

            <form onSubmit={handleProfileSubmit}>
              <div className="account-form-grid">

                <div className="account-field">
                  <label htmlFor="account-name">
                    Full Name
                  </label>

                  <input
                    id="account-name"
                    name="name"
                    value={form.name}
                    onChange={handleProfileChange}
                    placeholder="Enter your name"
                    required
                  />
                </div>

                <div className="account-field">
                  <label htmlFor="account-email">
                    Email Address
                  </label>

                  <input
                    id="account-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleProfileChange}
                    placeholder="Enter your email"
                    required
                  />
                </div>

                <div className="account-field">
                  <label htmlFor="account-phone">
                    Phone Number
                  </label>

                  <input
                    id="account-phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleProfileChange}
                    placeholder="Enter your phone number"
                  />
                </div>

              </div>

              <button
                type="submit"
                className="account-primary-btn"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </section>

          {/* Change Password */}
          <section className="account-card">
            <div className="account-card-heading">
              <div>
                <span className="account-eyebrow">
                  SECURITY
                </span>

                <h2>Change Password</h2>
              </div>
            </div>

            <form onSubmit={handlePasswordSubmit}>
              <div className="account-form-grid">

                <div className="account-field">
                  <label htmlFor="current-password">
                    Current Password
                  </label>

                  <input
                    id="current-password"
                    name="currentPassword"
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={handlePasswordChange}
                    placeholder="Enter current password"
                    required
                  />
                </div>

                <div className="account-field">
                  <label htmlFor="new-password">
                    New Password
                  </label>

                  <input
                    id="new-password"
                    name="newPassword"
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={handlePasswordChange}
                    placeholder="Minimum 8 characters"
                    minLength={8}
                    required
                  />
                </div>

                <div className="account-field">
                  <label htmlFor="confirm-password">
                    Confirm New Password
                  </label>

                  <input
                    id="confirm-password"
                    name="confirmPassword"
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={handlePasswordChange}
                    placeholder="Confirm new password"
                    minLength={8}
                    required
                  />
                </div>

              </div>

              <button
                type="submit"
                className="account-primary-btn"
                disabled={changingPassword}
              >
                {changingPassword
                  ? "Updating..."
                  : "Update Password"}
              </button>
            </form>
          </section>

          {/* Account Details */}
          <section className="account-card account-details-card">
            <div>
              <span className="account-eyebrow">
                ACCOUNT DETAILS
              </span>

              <h2>Account Information</h2>
            </div>

            <div className="account-detail-row">
              <span>Account Name</span>
              <strong>{user.name}</strong>
            </div>

            <div className="account-detail-row">
              <span>Email</span>
              <strong>{user.email}</strong>
            </div>

            <div className="account-detail-row">
              <span>Member Since</span>
              <strong>{formatDate(user.createdAt)}</strong>
            </div>
          </section>

          {/* Order History */}
          <section className="account-card account-orders-card">
            <div className="account-card-heading">
              <div>
                <span className="account-eyebrow">
                  YOUR PURCHASES
                </span>

                <h2>Order History</h2>
              </div>

              <Link
                href="/my-orders"
                className="account-view-all"
              >
                View All Orders
              </Link>
            </div>

            {orders.length === 0 ? (
              <div className="account-empty-orders">
                <h3>No orders yet</h3>

                <p>
                  Your orders will appear here after your first purchase.
                </p>

                <Link href="/shop">
                  Explore Products
                </Link>
              </div>
            ) : (
              <div className="account-order-list">
                {orders.map((order) => (
                  <div
                    className="account-order"
                    key={order.id}
                  >
                    <div className="account-order-top">
                      <div>
                        <span>ORDER NUMBER</span>
                        <strong>{order.orderNumber}</strong>
                      </div>

                      <span
                        className={`account-order-status ${order.status.toLowerCase()}`}
                      >
                        {order.status.replaceAll("_", " ")}
                      </span>
                    </div>

                    <div className="account-order-products">
                      {order.items.map((item) => (
                        <div
                          className="account-order-product"
                          key={item.id}
                        >
                          <span>{item.productName}</span>
                          <span>Qty: {item.quantity}</span>
                        </div>
                      ))}
                    </div>

                    <div className="account-order-bottom">
                      <span>
                        {formatDate(order.createdAt)}
                      </span>

                      <strong>
                        ₹{Number(order.total).toLocaleString("en-IN")}
                      </strong>
                    </div>

                    <div className="account-order-payment">
                      <span>
                        Payment:{" "}
                        {order.paymentMethod.replaceAll("_", " ")}
                      </span>

                      <span>
                        {order.paymentStatus.replaceAll("_", " ")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

        </div>
      </main>

      <Footer />
    </>
  );
}
