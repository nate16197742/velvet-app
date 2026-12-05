"use client";

import React, { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isCreator, setIsCreator] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await apiFetch("/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, username, password, isCreator }),
      });
      router.push("/login?registered=true");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleRegister} className="space-y-5">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-white">Join Velvet</h1>
        <p className="text-zinc-400 mt-2">Create your account to continue</p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-950 border border-red-800 text-red-300 text-sm">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-zinc-300 mb-1.5">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full p-3 rounded-lg bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 focus:ring-2 focus:ring-rose-500"
          placeholder="you@example.com"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-300 mb-1.5">Username</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          className="w-full p-3 rounded-lg bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 focus:ring-2 focus:ring-rose-500"
          placeholder="your_handle"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-300 mb-1.5">Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full p-3 rounded-lg bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 focus:ring-2 focus:ring-rose-500"
          placeholder="••••••••"
        />
      </div>

      <div className="flex items-center space-x-3">
        <input
          type="checkbox"
          id="isCreator"
          checked={isCreator}
          onChange={(e) => setIsCreator(e.target.checked)}
          className="w-5 h-5 rounded border-zinc-800 bg-zinc-950 text-rose-600"
        />
        <label htmlFor="isCreator" className="text-sm text-zinc-300">
          I want to be a Content Creator
        </label>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-gradient-to-r from-rose-600 to-purple-600 hover:opacity-90 disabled:opacity-50 text-white font-semibold rounded-lg transition shadow-lg shadow-rose-600/25"
      >
        {loading ? "Registering..." : "Sign Up"}
      </button>

      <div className="text-center text-sm text-zinc-500 pt-4">
        Already have an account?{" "}
        <Link href="/login" className="text-rose-400 hover:text-rose-300 font-medium">
          Log In
        </Link>
      </div>
    </form>
  );
}
