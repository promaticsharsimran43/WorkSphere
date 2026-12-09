
import type { ReactNode } from "react";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function AuthLayout({
  title,
  subtitle,
  children,
}: AuthLayoutProps) {
  return (
    <main className="min-h-screen bg-[#ffda45] p-1.5">
      <div className="min-h-[calc(100vh-12px)] rounded-xl border-2 border-[#302817] flex items-center justify-center px-6 py-12">

        <div className="grid w-full max-w-[1120px] grid-cols-1 items-center gap-12 lg:grid-cols-[1fr_466px] lg:gap-20">

          {/* Left Branding Section */}
          <section className="flex flex-col items-center lg:items-start lg:pl-10">

            <h1 className="text-5xl md:text-6xl font-extrabold leading-tight text-[#2452b5]">
              WorkSphere
              <br />
              Manager
            </h1>

            <div className="mt-10 rounded-full border border-[#c4a942] px-3 py-2 text-sm font-semibold text-[#51451e]">
              Manage all your tasks in one place!
            </div>

            {/* Purple Decorative Circle */}
            <div className="mt-14 ml-0 lg:ml-28 h-[116px] w-[116px] rounded-full bg-gradient-to-br from-[#b34eaa] via-[#6737bd] to-[#3324c9] shadow-inner" />

          </section>

          {/* Right Authentication Card */}
          <section className="w-full max-w-[466px] justify-self-center rounded-xl bg-white px-8 py-12 shadow-[0_8px_18px_rgba(0,0,0,0.28)] sm:px-12">

            <div className="mb-10 text-center">
              <h2 className="text-3xl font-semibold text-[#2452b5]">
                {title}
              </h2>

              <p className="mt-1 text-gray-500">
                {subtitle}
              </p>
            </div>

            {children}

          </section>

        </div>
      </div>
    </main>
  );
}
