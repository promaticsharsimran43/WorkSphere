
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthLayout from "../../../components1/auth/AuthLayout";
import { toast } from "sonner";

export default function VerifyPhonePage() {
  const router = useRouter();

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Read phone number from signup redirect URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const phoneNumber = params.get("phone");

    if (phoneNumber) {
      setPhone(phoneNumber);
    }
  }, []);

  // Resend OTP cooldown.
  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = setTimeout(() => {
      setCooldown((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [cooldown]);

  // Verify OTP.
  async function handleVerify(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!phone) {
      toast.error("Phone number is missing. Please sign up again.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      toast.error("Please enter a valid 6-digit OTP.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/auth/verify-phone-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            phone,
            otp,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "OTP verification failed.";

        toast.error(message);
        return;
      }

      toast.success(
        data.message || "Phone number verified successfully!"
      );

      router.replace("/employee/login");
    } catch (error) {
      console.error("Phone verification error:", error);
      toast.error("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // Resend OTP.
  async function handleResendOtp() {
    if (!phone) {
      toast.error("Phone number is missing. Please sign up again.");
      return;
    }

    if (cooldown > 0) return;

    setResending(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/auth/resend-phone-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            phone,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "Unable to resend OTP.";

        toast.error(message);
        return;
      }

      toast.success(data.message || "OTP sent successfully!");
      setOtp("");
      setCooldown(30);
    } catch (error) {
      console.error("Resend OTP error:", error);
      toast.error("Unable to connect to the server. Please try again.");
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout
      title="Verify Phone Number"
      subtitle="Enter the verification code sent to your mobile number."
    >
      <form onSubmit={handleVerify} className="space-y-5">
        {/* Phone Number */}
        <div>
          <label className="mb-2 block font-medium text-gray-700">
            Registered Phone Number
          </label>

          <input
            type="text"
            value={phone}
            readOnly
            className="w-full rounded-full border border-gray-300 bg-gray-100 px-4 py-3 text-gray-600 outline-none"
          />
        </div>

        {/* OTP */}
        <div>
          <label className="mb-2 block font-medium text-gray-700">
            Enter 6-Digit OTP
          </label>

          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={otp}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, "");
              setOtp(value);
            }}
            placeholder="Enter OTP"
            className="w-full rounded-full border border-gray-300 px-4 py-3 text-center text-xl tracking-[0.5em] outline-none transition focus:border-[#2452b5]"
          />
        </div>

        {/* Verify Button */}
        <button
          type="submit"
          disabled={loading || !phone || otp.length !== 6}
          className="w-full rounded-full bg-[#2452d1] py-3 font-semibold text-white transition hover:bg-[#1943b5] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Verifying..." : "Verify Phone Number"}
        </button>

        {/* Resend OTP */}
        <div className="text-center">
          <p className="mb-2 text-sm text-gray-600">
            Didn't receive the OTP?
          </p>

          <button
            type="button"
            onClick={handleResendOtp}
            disabled={resending || cooldown > 0 || !phone}
            className="font-semibold text-[#2452b5] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
          >
            {resending
              ? "Sending..."
              : cooldown > 0
                ? `Resend OTP in ${cooldown}s`
                : "Resend OTP"}
          </button>
        </div>

        {/* Login Link */}
        <p className="text-center text-sm text-gray-600">
          Already verified?{" "}
          <Link
            href="/employee/login"
            className="font-semibold text-[#2452b5] hover:underline"
          >
            Login
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
