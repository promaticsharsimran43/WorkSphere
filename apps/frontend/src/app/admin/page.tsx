
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AuthLayout from "../../components1/auth/AuthLayout";
import { toast } from "sonner";

export default function AdminLogin() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!email.trim() || !password) {
      toast.warning("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "Admin login failed.";

        toast.error(message);
        return;
      }

      // Only ADMIN accounts can access this portal
      if (data.user?.role !== "ADMIN") {
        toast.error("Access denied. Admin credentials required.");
        return;
      }

      sessionStorage.setItem("access_token", data.access_token);
      sessionStorage.setItem("refresh_token", data.refresh_token);
      sessionStorage.setItem("user", JSON.stringify(data.user));

      toast.success("Admin login successful!");

      router.replace("/admin/dashboard");

    } catch (error) {
      console.error("Admin login error:", error);
      toast.error("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Admin Portal"
      subtitle="Sign in to manage WorkSphere."
    >
      <form className="space-y-5" onSubmit={handleLogin}>

        <div>
          <label className="mb-2 block font-medium text-gray-700">
            Admin Email
          </label>

          <input
            type="email"
            placeholder="admin@example.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-full border border-gray-300 px-4 py-3 outline-none focus:border-[#2452b5]"
          />
        </div>

        <div>
          <label className="mb-2 block font-medium text-gray-700">
            Password
          </label>

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter admin password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-full border border-gray-300 px-4 py-3 pr-16 outline-none focus:border-[#2452b5]"
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-[#2452b5]"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-[#2452d1] py-3 font-semibold text-white transition hover:bg-[#1943b5] disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Admin Login"}
        </button>

        <p className="text-center text-sm text-gray-500">
          Authorized administrators only.
        </p>

      </form>
    </AuthLayout>
  );
}
