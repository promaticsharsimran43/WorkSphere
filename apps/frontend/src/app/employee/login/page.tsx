
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthLayout from "../../../components1/auth/AuthLayout";
import { toast } from "sonner";

import { useFormValidation } from "../../../hooks/useFormValidation";
import { validateEmail } from "../../../utils/validation";
import { handleEnterToNextField } from "../../../utils/formKeyboard";

import EmailInput from "@/app/components/common/EmailInput";
import PasswordInput from "@/app/components/common/PasswordInput";

export default function EmployeeLogin() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [showResendVerification, setShowResendVerification] =
    useState(false);
  const [resending, setResending] = useState(false);



  const {
    values,
    errors,
    touched,
    isValid,
    setFieldValue,
    setFieldTouched,
  } = useFormValidation(
    {
      email: "",
      password: "",
    },
    {
      email: (value) => validateEmail(value),
      password: (value) =>
        value.trim() ? "" : "Password is required.",
    }
  );

      const handleGoogleLogin = () => {
  window.location.href = `${
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
  }/auth/google`;
};

  const fieldClass = (field: "email" | "password") => {
    const base =
      "w-full rounded-full border px-4 py-3 outline-none transition-colors focus:border-[#2452b5]";

    if (!touched[field]) {
      return `${base} border-gray-300`;
    }

    if (errors[field]) {
      return `${base} border-red-500 focus:border-red-500`;
    }

    return `${base} border-green-500 focus:border-green-500`;
  };

  // Resend email verification
  const handleResendVerification = async () => {
    if (!values.email.trim()) {
      toast.error("Please enter your email address.");
      return;
    }

    setResending(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/auth/resend-verification`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: values.email,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "Unable to resend verification email.";

        throw new Error(message);
      }

      toast.success(
        data.message || "Verification email sent successfully."
      );

    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setResending(false);
    }
  };

  async function handleLogin(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!isValid) {
      setFieldTouched("email");
      setFieldTouched("password");
      toast.warning("Please correct the validation errors.");
      return;
    }

    setLoading(true);
    setShowResendVerification(false);



    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: values.email,
            password: values.password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "Login failed. Please try again.";

        // Detect email verification errors
        const normalizedMessage = message.toLowerCase();

        const isEmailNotVerified =
          /email.*(not verified|unverified)|verify.*email|email.*verification/i.test(
            normalizedMessage
          );

        if (isEmailNotVerified) {
          setShowResendVerification(true);
        }

        toast.error(message);
        return;
      }

      sessionStorage.setItem("access_token", data.access_token);
      sessionStorage.setItem("refresh_token", data.refresh_token);
      sessionStorage.setItem("user", JSON.stringify(data.user));

      toast.success(data.message || "Login successful!");

      if (data.user.role === "ADMIN") {
        router.replace("/admin/dashboard");
      } else {
        router.replace("/employee/dashboard");
      }

    } catch (error) {
      console.error("Login error:", error);

      toast.error(
        "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome back!"
      subtitle="Keep all your credentials safe."
    >
      <form
        className="space-y-5"
        onSubmit={handleLogin}
        onKeyDown={handleEnterToNextField}
      >

        {/* Email */}
        <div>
          <label className="mb-2 block text-gray-700 font-medium">
            Email Address
          </label>

          <EmailInput
            id="email"
            name="email"
            value={values.email}
            onChange={(value) => {
              setFieldValue("email", value);
              setShowResendVerification(false);
            }}
            onBlur={() => setFieldTouched("email")}
            placeholder="email@example.com"
            className={fieldClass("email")}
          />

          {touched.email && errors.email && (
            <p className="mt-1 ml-3 text-sm text-red-500">
              {errors.email}
            </p>
          )}
        </div>

        {/* Password */}
        <div>
          <div className="mb-2 flex justify-between items-center">
            <label
              htmlFor="password"
              className="text-gray-700 font-medium"
            >
              Password
            </label>

            <Link
              href="/employee/forgot-password"
              className="text-sm text-[#2452b5] hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          <PasswordInput
            id="password"
            name="password"
            value={values.password}
            onChange={(value) =>
              setFieldValue("password", value)
            }
            onBlur={() => setFieldTouched("password")}
            placeholder="Your password"
            autoComplete="current-password"
            className={`${fieldClass("password")} pr-14`}
          />

          {touched.password && errors.password && (
            <p className="mt-1 ml-3 text-sm text-red-500">
              {errors.password}
            </p>
          )}
        </div>

        {/* Login Button */}
        <button
          type="submit"
          disabled={!isValid || loading}
          className="w-full rounded-full bg-[#2452d1] py-3 font-semibold text-white transition hover:bg-[#1943b5] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        {/* Resend Verification Button */}
        {showResendVerification && (
          <div className="text-center">
            <p className="mb-2 text-sm text-gray-600">
              Your email address is not verified yet.
            </p>

            <button
              type="button"
              onClick={handleResendVerification}
              disabled={resending}
              className="text-sm font-semibold text-[#2452b5] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resending
                ? "Sending verification email..."
                : "Resend Verification Email"}
            </button>
          </div>
        )}

        {/* Divider */}
        <div className="flex items-center gap-4">
          <div className="h-px flex-1 bg-gray-200" />
          <span className="text-sm text-gray-400">OR</span>
          <div className="h-px flex-1 bg-gray-200" />
        </div>

        {/* Google Login */}
<button
  type="button"
  onClick={() => {
    window.location.href = `${
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
    }/auth/google`;
  }}
  className="flex w-full items-center justify-center gap-3 rounded-full border border-gray-300 py-3 font-medium text-gray-700 transition hover:bg-gray-50 active:scale-[0.99]"
>
  <svg
    width="20"
    height="20"
    viewBox="0 0 48 48"
    aria-hidden="true"
  >
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.25 5.62c4.23-3.91 6.67-9.67 6.67-17.27z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.55 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.47 0 11.92-2.13 15.9-5.81l-7.25-5.62c-2.01 1.35-4.6 2.15-8.65 2.15-6.26 0-11.57-4.22-13.46-9.94l-7.98 6.19C6.51 43.62 14.62 48 24 48z"
    />
  </svg>

  Continue with Google
</button>
      </form>
    </AuthLayout>
  );
}
