
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#fffdf7] flex flex-col">
      
      {/* Navbar */}
      <nav className="flex items-center justify-between px-8 py-5 border-b border-[#eee9dc] bg-white">
        <h1 className="text-2xl font-bold text-gray-900">
          Work<span className="text-[#e6b52f]">Sphere</span>
        </h1>

        <span className="text-sm text-gray-500">
          Workforce Management Platform
        </span>
      </nav>

      {/* Main Section */}
      <section className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="max-w-4xl w-full text-center">

          <div className="inline-block bg-[#fff5d6] text-[#9a7414] px-4 py-2 rounded-full text-sm font-medium mb-6">
            Welcome to WorkSphere
          </div>

          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-5">
            Manage Your Work,
            <span className="text-[#e6b52f]"> Smarter.</span>
          </h2>

          <p className="text-gray-500 text-lg max-w-xl mx-auto mb-12">
            A centralized platform to manage employees, projects,
            tasks and organizational workflows.
          </p>

          {/* Portal Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

            {/* Employee Portal */}
            <div className="bg-white border border-[#eee9dc] rounded-2xl p-8 shadow-sm hover:shadow-lg transition">
              <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-[#fff5d6] flex items-center justify-center text-3xl">
                👨‍💻
              </div>

              <h3 className="text-2xl font-bold text-gray-900 mb-3">
                Employee Portal
              </h3>

              <p className="text-gray-500 mb-7">
                Access your workspace, manage daily tasks,
                track projects and collaborate with your team.
              </p>

              <div className="flex flex-col gap-3">
                <Link
                  href="/employee/login"
                  className="bg-[#f5c542] hover:bg-[#e6b52f] text-gray-900 font-semibold py-3 rounded-xl transition"
                >
                  Employee Login
                </Link>

                <Link
                  href="/employee/signup"
                  className="border border-[#eee9dc] hover:bg-[#fff5d6] text-gray-800 font-semibold py-3 rounded-xl transition"
                >
                  Create Employee Account
                </Link>
              </div>
            </div>

            {/* Admin Portal */}
            <div className="bg-white border border-[#eee9dc] rounded-2xl p-8 shadow-sm hover:shadow-lg transition">
              <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-[#fff5d6] flex items-center justify-center text-3xl">
                🛡️
              </div>

              <h3 className="text-2xl font-bold text-gray-900 mb-3">
                Admin Portal
              </h3>

              <p className="text-gray-500 mb-7">
                Access administrative controls to manage
                employees, departments, projects and analytics.
              </p>

              <div className="flex flex-col gap-3">
                <Link
                  href="/admin"
                  className="bg-[#f5c542] hover:bg-[#e6b52f] text-gray-900 font-semibold py-3 rounded-xl transition"
                >
                  Admin Login
                </Link>

                <p className="text-sm text-gray-400 mt-1">
                  Authorized administrators only
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="text-center py-5 border-t border-[#eee9dc] text-sm text-gray-400 bg-white">
        © 2026 WorkSphere. All rights reserved.
      </footer>

    </main>
  );
}
