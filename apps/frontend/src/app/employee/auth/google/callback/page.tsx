"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function GoogleCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const started = useRef(false);
  const [message, setMessage] = useState("Completing Google sign-in...");

  useEffect(() => {
    // Prevent duplicate exchange requests during React development checks
    if (started.current) return;

    const code = searchParams.get("code");

    if (!code) {
      setMessage("Google login failed. Authentication code is missing.");
      return;
    }

    started.current = true;

    // Remove the temporary code from the visible browser URL
    window.history.replaceState(
      null,
      "",
      "/auth/google/callback"
    );

    const exchangeCode = async () => {
      try {
        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

        const response = await fetch(
          `${apiUrl}/auth/google/exchange`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ code }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Google authentication failed."
          );
        }

        // Store WorkSphere authentication details
        sessionStorage.setItem("access_token", data.access_token);
        sessionStorage.setItem("refresh_token", data.refresh_token);
        sessionStorage.setItem("user", JSON.stringify(data.user));

        setMessage("Login successful. Redirecting...");

        // Redirect according to the user's role
        if (data.user.role === "ADMIN") {
          router.replace("/admin/dashboard");
        } else {
          router.replace("/employee/dashboard");
        }
      } catch (error) {
        console.error("Google login error:", error);

        setMessage(
          error instanceof Error
            ? error.message
            : "Something went wrong during Google login."
        );
      }
    };

    exchangeCode();
  }, [searchParams, router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow-md">
        <div className="mb-5 flex justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-yellow-500" />
        </div>

        <h1 className="mb-3 text-xl font-semibold text-gray-800">
          Google Sign-In
        </h1>

        <p className="text-sm text-gray-600">{message}</p>

        {message !== "Completing Google sign-in..." &&
          message !== "Login successful. Redirecting..." && (
            <button
              onClick={() => router.replace("/employee/login")}
              className="mt-6 rounded-lg bg-yellow-500 px-5 py-2 font-medium text-white hover:bg-yellow-600"
            >
              Back to Login
            </button>
          )}
      </div>
    </main>
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center">
          Completing Google sign-in...
        </main>
      }
    >
      <GoogleCallbackContent />
    </Suspense>
  );
}