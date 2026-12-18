
import React from "react";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export default function AuthLayout({
  title,
  subtitle,
  children,
}: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">

        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-[#2452b5]">
            WorkSphere
          </h1>

          <h2 className="mt-5 text-2xl font-semibold text-gray-800">
            {title}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {subtitle}
          </p>
        </div>

        {children}

      </div>
    </main>
  );
}
