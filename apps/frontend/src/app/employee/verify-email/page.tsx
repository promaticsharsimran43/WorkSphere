
"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import AuthLayout from "../../../components1/auth/AuthLayout";
import { toast } from "sonner";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [status, setStatus] = useState<
    "loading" | "success" | "error"
  >("loading");

  const [message, setMessage] = useState(
    "Verifying your email address..."
  );

  const hasVerified = useRef(false);

  useEffect(() => {
    const verifyEmail = async () => {
      
        const token = searchParams.get("token");
        console.log("Verification URL:", window.location.href);
console.log("Verification token:", token);

if (!token) {
  setStatus("error");
  setMessage("Verification token is missing.");
  return;
}

// Remove token from browser address bar
window.history.replaceState(
  null,
  "",
  "/employee/verify-email"
);

      if (hasVerified.current) return;
      hasVerified.current = true;

      try {
        const API_URL =
          process.env.NEXT_PUBLIC_API_URL ||
          "http://localhost:3001";

        const response = await fetch(
          `${API_URL}/auth/verify-email?token=${encodeURIComponent(token)}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Email verification failed."
          );
        }

        setStatus("success");
        setMessage(
          data.message || "Your email has been verified successfully!"
        );

        toast.success("Email verified successfully!");
      } catch (error) {
        setStatus("error");

        const errorMessage =
          error instanceof Error
            ? error.message
            : "Something went wrong.";

        setMessage(errorMessage);
        toast.error(errorMessage);
      }
    };

    verifyEmail();
  }, [searchParams]);

  return (
    <AuthLayout
  title="Verify Your Email"
  subtitle="We're confirming your email address."
>

      <div className="flex flex-col items-center text-center gap-5 p-6">

        {status === "loading" && (
          <>
            <div className="h-12 w-12 rounded-full border-4 border-yellow-400 border-t-transparent animate-spin" />

            <h2 className="text-xl font-semibold">
              Verifying Email
            </h2>
          </>
        )}

        {status === "success" && (
          <>
            <div className="text-5xl text-green-500">✓</div>

            <h2 className="text-2xl font-bold">
              Email Verified!
            </h2>
          </>
        )}

        {status === "error" && (
          <>
            <div className="text-5xl text-red-500">✕</div>

            <h2 className="text-2xl font-bold">
              Verification Failed
            </h2>
          </>
        )}

        <p className="text-gray-600">
          {message}
        </p>

        {status !== "loading" && (
          <button
            onClick={() =>
              router.push("/employee/login")
            }
            className="bg-yellow-400 hover:bg-yellow-500 text-black font-semibold px-6 py-3 rounded-lg transition"
          >
            Go to Employee Login
          </button>
        )}

      </div>
    </AuthLayout>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div>Loading verification page...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
