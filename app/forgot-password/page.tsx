
"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "./ForgotPassword.css";

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    const normalizedEmail = email.trim().toLowerCase();

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: normalizedEmail,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to send OTP.");
        return;
      }

      // OTP request successful: move to verification page
      router.push(
        `/verify-otp?email=${encodeURIComponent(normalizedEmail)}`
      );
    } catch (error) {
      console.error("Forgot password error:", error);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="forgot-page">
      <div className="forgot-card">

        <Link href="/" className="forgot-logo">
          ALFA MART
          <span>ORGANIC & MORE...</span>
        </Link>

        <div className="forgot-icon">🔐</div>

        <h1>Forgot Password?</h1>

        <p className="forgot-subtitle">
          Don't worry! Enter your registered email address.
          We'll send you a 4-digit OTP to reset your password.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="forgot-field">
            <label htmlFor="email">Email Address</label>

            <input
              id="email"
              type="email"
              placeholder="Enter your registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          {error && (
            <p className="forgot-error">{error}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Sending OTP..." : "Send OTP"}
          </button>
        </form>

        <p className="forgot-login">
          Remember your password?{" "}
          <Link href="/login">Login</Link>
        </p>

        <Link href="/" className="forgot-back">
          ← Back to Home
        </Link>

      </div>
    </main>
  );
}
