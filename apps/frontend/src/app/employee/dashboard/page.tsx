"use client";

import Link from "next/link";

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-[#FFFDF7] text-[#292929] p-6 md:p-10">

      {/* Header */}
      <header className="flex flex-wrap justify-between items-center gap-4 mb-10">
        <div>
          <h1 className="text-3xl font-bold">
            WorkSphere
          </h1>
          <p className="text-gray-500 mt-1">
            Your Employee Workspace
          </p>
        </div>

        <div className="bg-[#F5C518] rounded-full px-5 py-2 font-semibold">
          Employee Portal
        </div>
      </header>

      {/* Welcome Section */}
      <section className="bg-white border border-[#eee9dc] rounded-2xl p-8 shadow-sm mb-8">
        <h2 className="text-2xl md:text-3xl font-bold">
          Welcome to WorkSphere!
        </h2>

        <p className="text-gray-500 mt-3">
          Your login was successful. Manage your workspace
          and stay connected with your team.
        </p>
      </section>

      {/* Dashboard Cards */}
      <section>
        <h2 className="text-xl font-bold mb-5">
          Your Workspace
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">

          {/* Messages Card */}
          <Link
            href="/employee/messages"
            className="group bg-white border border-[#eee9dc] rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-[#F5C518] transition-all"
          >
            <div className="w-14 h-14 bg-[#FFF1B8] rounded-xl flex items-center justify-center text-2xl mb-5">
              💬
            </div>

            <h3 className="text-lg font-bold">
              Messages
            </h3>

            <p className="text-sm text-gray-500 mt-2">
              Chat with your colleagues and stay connected
              with your team.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 bg-[#F5C518] px-5 py-2.5 rounded-lg font-semibold text-sm group-hover:bg-[#e8b900] transition-colors">
              Open Messages →
            </div>
          </Link>

          {/* Profile Card */}
          <Link
            href="/employee/profile"
            className="bg-white border border-[#eee9dc] rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-[#F5C518] transition-all"
          >
            <div className="w-14 h-14 bg-[#FFF1B8] rounded-xl flex items-center justify-center text-2xl mb-5">
              👤
            </div>

            <h3 className="text-lg font-bold">
              My Profile
            </h3>

            <p className="text-sm text-gray-500 mt-2">
              View and manage your employee profile.
            </p>
          </Link>

          {/* Workspace Card */}
          <div className="bg-white border border-[#eee9dc] rounded-2xl p-6 shadow-sm">
            <div className="w-14 h-14 bg-[#FFF1B8] rounded-xl flex items-center justify-center text-2xl mb-5">
              🏢
            </div>

            <h3 className="text-lg font-bold">
              Workspace
            </h3>

            <p className="text-sm text-gray-500 mt-2">
              Your employee workspace and company activities.
            </p>
          </div>

        </div>
      </section>

      {/* Footer */}
      <footer className="mt-12 border-t border-[#eee9dc] pt-5 text-center text-sm text-gray-400">
        © 2026 WorkSphere. All rights reserved.
      </footer>

    </main>
  );
}