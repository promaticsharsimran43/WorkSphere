"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthLayout from "../../../components1/auth/AuthLayout";
import PasswordRequirements from "../../components/PasswordRequirement";
import EmailInput from "../../components/common/EmailInput";
import PasswordInput from "../../components/common/PasswordInput";
import { toast } from "sonner";
import { handleEnterToNextField } from "../../../utils/formKeyboard";
import FormInput from "../../components/common/FormInput";

import {
  validateUsername,
  validateEmail,
  validatePassword,
  validateConfirmPassword,
} from "../../../utils/validation";

type FieldName =
  | "username"
  | "email"
  | "designation"
  | "department"
  | "password"
  | "confirmPassword";

export default function EmployeeSignup() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [designation, setDesignation] = useState("");
  const [department, setDepartment] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [touched, setTouched] = useState<Record<FieldName, boolean>>({
    username: false,
    email: false,
    designation: false,
    department: false,
    password: false,
    confirmPassword: false,
  });

  const [loading, setLoading] = useState(false);

  const touchField = (field: FieldName) => {
    setTouched((previous) => ({
      ...previous,
      [field]: true,
    }));
  };

  const errors: Record<FieldName, string> = {
    username: validateUsername(username),
    email: validateEmail(email),
    designation: designation ? "" : "Please select a designation.",
    department: department ? "" : "Please select a department.",
    password: validatePassword(password),
    confirmPassword: validateConfirmPassword(
      password,
      confirmPassword
    ),
  };

  const isFormValid = Object.values(errors).every(
    (error) => error === ""
  );

  const fieldClass = (field: FieldName) => {
    const hasValue =
      field === "username"
        ? username.trim() !== ""
        : field === "email"
          ? email.trim() !== ""
          : field === "designation"
            ? designation !== ""
            : field === "department"
              ? department !== ""
              : field === "password"
                ? password !== ""
                : confirmPassword !== "";

    const base =
      "w-full rounded-full border px-4 py-3 outline-none transition-colors focus:border-[#2452b5]";

    if (!touched[field]) {
      return `${base} border-gray-300`;
    }

    if (errors[field]) {
      return `${base} border-red-500 focus:border-red-500`;
    }

    if (hasValue) {
      return `${base} border-green-500 focus:border-green-500`;
    }

    return `${base} border-gray-300`;
  };

  const renderError = (field: FieldName) => {
    if (!touched[field] || !errors[field]) return null;

    return (
      <p className="mt-1 ml-3 text-sm text-red-500">
        {errors[field]}
      </p>
    );
  };

  async function handleSignup(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!isFormValid) {
      toast.warning("Please correct all validation errors.");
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
      toast.error(
        "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Join WorkSphere and manage your work efficiently."
    >
      <form
        onSubmit={handleSignup}
        onKeyDown={handleEnterToNextField}
      >
        {/* Username */}
        <div>
          <label className="mb-2 block font-medium text-gray-700">
            Username
          </label>

         <FormInput
  name="username"
  value={username}
  onChange={(value) => {
    setUsername(value);
    touchField("username");
  }}
  onBlur={() => touchField("username")}
  placeholder="Enter username"
  className={fieldClass("username")}
  autoComplete="username"
/>

          {renderError("username")}
        </div>

        {/* Email */}
        <div>
          <label className="mb-2 block font-medium text-gray-700">
            Email Address
          </label>

          <EmailInput
            value={email}
            onChange={(value) => {
              setEmail(value);
              touchField("email");
            }}
            onBlur={() => touchField("email")}
            className={fieldClass("email")}
          />

          {renderError("email")}
        </div>

        {/* Designation */}
        <div>
          <label className="mb-2 block font-medium text-gray-700">
            Designation
          </label>

          <select
            name="designation"
            value={designation}
            onChange={(e) => {
              setDesignation(e.target.value);
              touchField("designation");
            }}
            onBlur={() => touchField("designation")}
            className={fieldClass("designation")}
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

          {renderError("designation")}
        </div>

        {/* Department */}
        <div>
          <label className="mb-2 block font-medium text-gray-700">
            Department
          </label>

          <select
            name="department"
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value);
              touchField("department");
            }}
            onBlur={() => touchField("department")}
            className={fieldClass("department")}
          >
            <option value="">Select Department</option>
            <option value="Technology">Technology</option>
            <option value="HR">HR</option>
            <option value="Finance">Finance</option>
            <option value="Marketing">Marketing</option>
            <option value="Sales">Sales</option>
            <option value="Design">Design</option>
          </select>

          {renderError("department")}
        </div>

        {/* Password */}
        <div>
          <label className="mb-2 block font-medium text-gray-700">
            Password
          </label>

          <PasswordInput
            name="password"
            value={password}
            onChange={(value) => {
              setPassword(value);
              touchField("password");

              if (confirmPassword) {
                touchField("confirmPassword");
              }
            }}
            onBlur={() => touchField("password")}
            placeholder="Create password"
            className={fieldClass("password")}
          />

          {renderError("password")}

          {touched.password && (
            <PasswordRequirements password={password} />
          )}
        </div>

        {/* Confirm Password */}
        <div>
          <label className="mb-2 block font-medium text-gray-700">
            Confirm Password
          </label>

          <PasswordInput
            name="confirmPassword"
            value={confirmPassword}
            onChange={(value) => {
              setConfirmPassword(value);
              touchField("confirmPassword");
            }}
            onBlur={() => touchField("confirmPassword")}
            placeholder="Confirm password"
            className={fieldClass("confirmPassword")}
          />

          {renderError("confirmPassword")}
        </div>

        {/* Register Button */}
        <button
          type="submit"
          disabled={!isFormValid || loading}
          className="w-full rounded-full bg-[#2452d1] py-3 font-semibold text-white transition hover:bg-[#1943b5] disabled:cursor-not-allowed disabled:opacity-50"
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