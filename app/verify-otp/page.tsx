
"use client";

import { useState, FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import "./VerifyOtp.css";

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const email = searchParams.get("email") || "";

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!/^\d{4}$/.test(otp)) {
      setError("Please enter a valid 4-digit OTP");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, otp }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Invalid OTP");
        return;
      }

      router.push(
        `/reset-password?email=${encodeURIComponent(email)}&token=${encodeURIComponent(data.resetToken)}`
      );
    } catch (error) {
      console.error("OTP verification error:", error);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="verify-otp-page">
      <div className="verify-otp-card">

        <Link href="/" className="verify-otp-logo">
          ALFA MART
          <span>ORGANIC & MORE...</span>
        </Link>

        <div className="verify-otp-icon">✉️</div>

        <h1>Verify OTP</h1>

        <p>
          Enter the 4-digit verification code sent to
          <strong> {email || "your email"}</strong>
        </p>

        <form onSubmit={handleVerify}>
          <label htmlFor="otp">Enter 4-Digit OTP</label>

          <input
            id="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={4}
            placeholder="0000"
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 4))
            }
            required
          />

          {error && <p className="verify-otp-error">{error}</p>}

          <button type="submit" disabled={loading || !email}>
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
        </form>

        <Link href="/forgot-password" className="verify-otp-back">
          ← Back
        </Link>

      </div>
    </main>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<main className="verify-otp-page">Loading...</main>}>
      <VerifyOtpContent />
    </Suspense>
  );
}
