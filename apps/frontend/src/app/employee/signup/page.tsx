
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthLayout from "../../../components/auth/AuthLayout";
import { toast } from "sonner";

export default function EmployeeSignup() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [designation, setDesignation] = useState("");
  const [department, setDepartment] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (
      !username.trim() ||
      !email.trim() ||
      !designation.trim() ||
      !department.trim() ||
      !password ||
      !confirmPassword
    ) {
      toast.warning("Please fill in all required fields.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/auth/signup`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username,
            email,
            designation,
            department,
            password,
            confirmPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "Registration failed. Please try again.";

        toast.error(message);
        return;
      }

      toast.success(data.message || "Account created successfully!");

      router.replace("/employee/login");

    } catch (error) {
      console.error("Signup error:", error);
      toast.error("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Join WorkSphere and manage your work efficiently."
    >
      <form className="space-y-4" onSubmit={handleSignup}>

        {/* Username */}
        <div>
          <label className="mb-2 block font-medium text-gray-700">
            Username
          </label>
          <input
            type="text"
            placeholder="Enter username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-full border border-gray-300 px-4 py-3 outline-none focus:border-[#2452b5]"
          />
        </div>

        {/* Email */}
        <div>
          <label className="mb-2 block font-medium text-gray-700">
            Email Address
          </label>
          <input
            type="email"
            placeholder="email@example.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-full border border-gray-300 px-4 py-3 outline-none focus:border-[#2452b5]"
          />
        </div>

        {/* Designation */}
       <select
  required
  value={designation}
  onChange={(e) => setDesignation(e.target.value)}
  className="w-full rounded-full border border-gray-300 px-4 py-3 outline-none focus:border-[#2452b5]"
>
  <option value="">Select Designation</option>
  <option value="Intern">Intern</option>
  <option value="Junior Developer">Junior Developer</option>
  <option value="Software Developer">Software Developer</option>
  <option value="Senior Developer">Senior Developer</option>
  <option value="Team Lead">Team Lead</option>
  <option value="Project Manager">Project Manager</option>
  <option value="HR Executive">HR Executive</option>
  <option value="HR Manager">HR Manager</option>
  <option value="UI/UX Designer">UI/UX Designer</option>
  <option value="QA Engineer">QA Engineer</option>
  <option value="DevOps Engineer">DevOps Engineer</option>
</select>

        {/* Department */}
       <select
  required
  value={department}
  onChange={(e) => setDepartment(e.target.value)}
  className="w-full rounded-full border border-gray-300 px-4 py-3 outline-none focus:border-[#2452b5]"
>
  <option value="">Select Department</option>
  <option value="Technology">Technology</option>
  <option value="HR">HR</option>
  <option value="Finance">Finance</option>
  <option value="Marketing">Marketing</option>
  <option value="Sales">Sales</option>
  <option value="Design">Design</option>
</select>
        {/* Password */}
        <div>
          <label className="mb-2 block font-medium text-gray-700">
            Password
          </label>
          <input
            type="password"
            placeholder="Create password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-full border border-gray-300 px-4 py-3 outline-none focus:border-[#2452b5]"
          />
        </div>

        {/* Confirm Password */}
        <div>
          <label className="mb-2 block font-medium text-gray-700">
            Confirm Password
          </label>
          <input
            type="password"
            placeholder="Confirm password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-full border border-gray-300 px-4 py-3 outline-none focus:border-[#2452b5]"
          />
        </div>

        {/* Register Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-[#2452d1] py-3 font-semibold text-white transition hover:bg-[#1943b5] disabled:opacity-60"
        >
          {loading ? "Creating Account..." : "Create Account"}
        </button>

        {/* Login Link */}
        <p className="text-center text-sm text-gray-600">
          Already have an account?{" "}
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
