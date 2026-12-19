
"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import AuthLayout from "../../../components1/auth/AuthLayout";
import PasswordInput from "@/app/components/common/PasswordInput";
import PasswordRequirements from "../../components/PasswordRequirement";
import {
  validatePassword,
  validateConfirmPassword,
} from "../../../utils/validation";
import { toast } from "sonner";

function ResetPasswordForm() {
  const searchParams = useSearchParams();

  // Get reset token from URL
  const token = searchParams.get("token") || "";

  // Form values
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Track touched fields
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [confirmPasswordTouched, setConfirmPasswordTouched] =
    useState(false);

  // Request states
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  // Validation
  const passwordError = validatePassword(password);

  const confirmPasswordError = validateConfirmPassword(
    password,
    confirmPassword
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setPasswordTouched(true);
    setConfirmPasswordTouched(true);
    setError("");

    if (!token) {
      setError("Invalid or missing password reset link.");
      return;
    }

    if (passwordError || confirmPasswordError || loading) {
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/auth/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token,
            password,
            confirmPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.message === "string"
            ? data.message
            : "Unable to reset password. Please try again."
        );
      }

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");

      toast.success("Password reset successful!");
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.";

      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Create a new password for your account."
    >
      {!token ? (
        <div className="text-center">
          <p className="text-red-500 mb-5">
            Invalid or missing password reset link.
          </p>

          <Link
            href="/employee/forgot-password"
            className="text-yellow-600 font-semibold hover:underline"
          >
            Request a new reset link
          </Link>
        </div>
      ) : success ? (
        <div className="text-center">
          <p className="text-green-600 font-medium mb-5">
            Your password has been reset successfully.
          </p>

          <Link
            href="/employee/login"
            className="block w-full bg-yellow-400 hover:bg-yellow-500 p-3 rounded-lg font-semibold"
          >
            Go to Login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          {/* New Password */}
          <div className="mb-5">
            <label
              htmlFor="password"
              className="block mb-2 font-medium"
            >
              New Password
            </label>

            <PasswordInput
              id="password"
              name="password"
              value={password}
              placeholder="Enter new password"
              autoComplete="new-password"
              disabled={loading}
              onChange={(value) => {
                setPassword(value);
                setPasswordTouched(true);
                setError("");
              }}
              onBlur={() => setPasswordTouched(true)}
            />

            {password.length > 0 && (
              <PasswordRequirements password={password} />
            )}

            {passwordTouched && passwordError && (
              <p className="text-red-500 text-sm mt-2">
                {passwordError}
              </p>
            )}
          </div>

          {/* Confirm Password */}
          <div className="mb-5">
            <label
              htmlFor="confirmPassword"
              className="block mb-2 font-medium"
            >
              Confirm New Password
            </label>

            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              value={confirmPassword}
              placeholder="Confirm new password"
              autoComplete="new-password"
              disabled={loading}
              onChange={(value) => {
                setConfirmPassword(value);
                setConfirmPasswordTouched(true);
                setError("");
              }}
              onBlur={() => setConfirmPasswordTouched(true)}
            />

            {confirmPasswordTouched && confirmPasswordError && (
              <p className="text-red-500 text-sm mt-2">
                {confirmPasswordError}
              </p>
            )}

            {confirmPasswordTouched &&
              confirmPassword.length > 0 &&
              !confirmPasswordError && (
                <p className="text-green-600 text-sm mt-2">
                  Passwords match.
                </p>
              )}
          </div>

          {/* Backend error */}
          {error && (
            <p className="text-red-500 text-sm mb-4">
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={
              loading ||
              !password ||
              !confirmPassword ||
              !!passwordError ||
              !!confirmPasswordError
            }
            className="w-full bg-yellow-400 hover:bg-yellow-500 disabled:bg-gray-300 disabled:cursor-not-allowed p-3 rounded-lg font-semibold"
          >
            {loading ? "Resetting Password..." : "Reset Password"}
          </button>

          <p className="text-center mt-5 text-sm text-gray-600">
            Remember your password?{" "}
            <Link
              href="/employee/login"
              className="text-yellow-600 font-semibold hover:underline"
            >
              Login
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          Loading...
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
