"use client";

import { useAuth } from "@/components/AuthProvider";
import { Sidebar } from "@/components/Sidebar";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return <div className="min-h-screen bg-zinc-950 animate-pulse" />;
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col lg:flex-row">
      <Sidebar user={user} />

      {/* Mobile Top Nav */}
      <header className="lg:hidden flex items-center justify-between px-5 py-4 bg-zinc-900 border-b border-zinc-800">
        <span className="font-bold text-lg text-white">Velvet</span>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/feed" className="text-zinc-300 hover:text-white">
            Feed
          </Link>
          {user.isCreator && (
            <Link href="/studio" className="text-rose-400 font-medium">
              AI Studio
            </Link>
          )}
          <button onClick={logout} className="text-zinc-500 hover:text-white">
            Logout
          </button>
        </div>
      </header>

      <main className="flex-1 lg:pl-64">
        <div className="p-6 md:p-10 max-w-4xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
