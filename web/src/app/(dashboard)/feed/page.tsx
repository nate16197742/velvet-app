"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { FeedCard } from "@/components/FeedCard";

export default function FeedPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadFeed() {
    setError(null);
    try {
      const data = await apiFetch<{ posts: any[] }>("/posts/feed");
      setPosts(data.posts);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFeed();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-white">Your Feed</h1>
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-64 rounded-xl bg-zinc-900 border border-zinc-800 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white mb-8">Your Feed</h1>

      {error && (
        <div className="p-4 rounded-xl bg-red-950 border border-red-800 text-red-300">
          Failed to load feed: {error}
        </div>
      )}

      {posts.length === 0 && !error && (
        <div className="p-12 text-center rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-500 space-y-3">
          <p className="text-xl font-medium">Your feed is empty.</p>
          <p>Subscribe to creators or make your first post in Velvet AI Studio!</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8">
        {posts.map((post) => (
          <FeedCard key={post.id} post={post} onUpdate={loadFeed} />
        ))}
      </div>
    </div>
  );
}
