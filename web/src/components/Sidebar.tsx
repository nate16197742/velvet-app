"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, Sparkles, LogOut, Home } from "lucide-react";
import { useAuth } from "./AuthProvider";

export function Sidebar({ user }: { user: { username: string; isCreator?: boolean } }) {
  const pathname = usePathname();
  const { logout } = useAuth();

  const navItems = [
    { label: "Feed", href: "/feed", icon: Home },
    ...(user.isCreator ? [{ label: "Velvet AI Studio", href: "/studio", icon: Sparkles }] : []),
  ];

  return (
    <aside className="fixed inset-y-0 left-0 w-64 bg-zinc-900 border-r border-zinc-800 hidden lg:flex flex-col justify-between p-6">
      <div>
        <div className="flex items-center gap-2.5 mb-10">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-600 to-purple-600 flex items-center justify-center">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-white">Velvet</span>
        </div>

        <nav className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition ${
                  active
                    ? "bg-rose-600/15 text-rose-400 border border-rose-500/30"
                    : "text-zinc-400 hover:text-white hover:bg-zinc-800/60"
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-6 border-t border-zinc-800 space-y-4">
        <div className="px-2">
          <p className="text-sm font-semibold text-white">@{user.username}</p>
          <p className="text-xs text-zinc-500">{user.isCreator ? "Creator Account" : "Member"}</p>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-zinc-400 hover:text-rose-400 hover:bg-zinc-800/60 transition"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
