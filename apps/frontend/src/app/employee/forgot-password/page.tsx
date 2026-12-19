
"use client";

import { useState } from "react";
import Link from "next/link";
import AuthLayout from "../../../components1/auth/AuthLayout";
import EmailInput from "../../components/common/EmailInput";
import { toast } from "sonner";
import { validateEmail } from "../../../utils/validation";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const emailError = validateEmail(email);
  const emailValid = emailError === "";

  const showEmailError =
    emailTouched && email.length > 0 && !emailValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setEmailTouched(true);
    setMessage("");

    if (!emailValid || loading) return;

    try {
      setLoading(true);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/auth/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.message === "string"
            ? data.message
            : "Something went wrong. Please try again."
        );
      }

      const successMessage =
        "If your account exists, a password reset link has been sent.";

      setMessage(successMessage);
      setEmail("");
      setEmailTouched(false);

      toast.success("Password reset request submitted", {
        description: successMessage,
      });
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot Password?"
      subtitle="Enter your registered email address to reset your password."
    >
      <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-md">
        <form onSubmit={handleSubmit} noValidate>
          <label
            htmlFor="email"
            className="block mb-2 font-medium"
          >
            Email Address
          </label>

          <EmailInput
            id="email"
            name="email"
            value={email}
            placeholder="Enter your email"
            disabled={loading}
            onChange={(value) => {
              setEmail(value);
              setEmailTouched(true);
              setMessage("");
            }}
            onBlur={() => setEmailTouched(true)}
            className="w-full border rounded-lg p-3 outline-none focus:ring-2 focus:ring-yellow-400 disabled:bg-gray-100"
          />

          {showEmailError && (
            <p className="text-red-500 text-sm mt-2">
              Please enter a valid email address.
            </p>
          )}

          {emailTouched && emailValid && (
            <p className="text-green-600 text-sm mt-2">
              Valid email address.
            </p>
          )}

          {message && (
            <p className="text-green-600 text-sm mt-3">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={!emailValid || loading}
            className="w-full mt-6 bg-yellow-400 hover:bg-yellow-500 disabled:bg-gray-300 disabled:cursor-not-allowed p-3 rounded-lg font-semibold"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <p className="text-center text-sm mt-6 text-gray-600">
          Remember your password?{" "}
          <Link
            href="/employee/login"
            className="text-yellow-600 font-semibold hover:underline"
          >
            Login
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
