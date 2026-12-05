"use client";

import Link from "next/link";
import { Flame, Sparkles, Coins, ShieldCheck } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col justify-between">
      <header className="max-w-6xl w-full mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-600 to-purple-600 flex items-center justify-center">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight">Velvet</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-300 hover:text-white transition"
          >
            Log In
          </Link>
          <Link
            href="/register"
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-rose-600 to-purple-600 hover:opacity-90 transition"
          >
            Join Velvet
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-16 text-center space-y-8">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
          <Sparkles className="w-3.5 h-3.5" /> Built-in AI Creator Studio + Global Crypto Unlocks
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
          Monetize Your VIP Content{" "}
          <span className="bg-gradient-to-r from-rose-400 to-purple-400 bg-clip-text text-transparent">
            Without Limits.
          </span>
        </h1>

        <p className="text-lg text-zinc-400 max-w-2xl mx-auto">
          Launch monthly subscriptions and Pay-Per-View drops in minutes. Fans can unlock with USDC,
          BTC, ETH, or SOL—no credit card required.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link
            href="/register"
            className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-purple-600 hover:opacity-90 font-semibold text-base shadow-lg shadow-rose-600/25 transition"
          >
            Start Creating Free
          </Link>
          <Link
            href="/login"
            className="px-8 py-3.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 font-semibold text-base transition"
          >
            Member Sign In
          </Link>
        </div>

        <div className="grid sm:grid-cols-3 gap-5 pt-12 text-left">
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
            <Coins className="w-6 h-6 text-rose-400" />
            <h3 className="font-semibold text-white">Crypto Ready</h3>
            <p className="text-sm text-zinc-400">
              Accept USDC, USDT, Bitcoin, Ethereum, and Solana globally with instant post unlocks.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
            <Sparkles className="w-6 h-6 text-purple-400" />
            <h3 className="font-semibold text-white">Velvet AI Studio</h3>
            <p className="text-sm text-zinc-400">
              Auto-write high-converting captions, paywall teasers, and PPV pricing ideas.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <h3 className="font-semibold text-white">True Paywall Gating</h3>
            <p className="text-sm text-zinc-400">
              Server-side media protection ensures exclusive drops stay locked until paid.
            </p>
          </div>
        </div>
      </main>

      <footer className="py-6 text-center text-xs text-zinc-600">
        © {new Date().getFullYear()} Velvet Creator Platform
      </footer>
    </div>
  );
}
