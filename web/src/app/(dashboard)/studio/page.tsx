"use client";

import React, { useState } from "react";
import { Sparkles, Send, Lightbulb } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useRouter } from "next/navigation";

export default function CreatorStudioPage() {
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("flirty, mysterious, and VIP");
  const [caption, setCaption] = useState("");
  const [teaserText, setTeaserText] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [isExclusive, setIsExclusive] = useState(true);
  const [ppvPrice, setPpvPrice] = useState<string>("");
  const [ideas, setIdeas] = useState<any[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);

  async function handleGenerateDraft() {
    if (!topic.trim()) return;
    setAiLoading(true);
    try {
      const data = await apiFetch("/ai/draft", {
        method: "POST",
        body: JSON.stringify({
          topic,
          tone,
          isPPV: Number(ppvPrice) > 0,
        }),
      });
      setCaption(data.caption || "");
      setTeaserText(data.teaserText || "");
      if (data.suggestedPpvPrice > 0 && !ppvPrice) {
        setPpvPrice(String(data.suggestedPpvPrice));
      }
    } finally {
      setAiLoading(false);
    }
  }

  async function handleGetIdeas() {
    setAiLoading(true);
    try {
      const data = await apiFetch("/ai/ideas", {
        method: "POST",
        body: JSON.stringify({ niche: topic || "exclusive lifestyle & behind-the-scenes" }),
      });
      setIdeas(data.ideas || []);
    } finally {
      setAiLoading(false);
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setPublishing(true);
    try {
      await apiFetch("/posts", {
        method: "POST",
        body: JSON.stringify({
          caption,
          teaserText,
          mediaUrl,
          isExclusive,
          ppvPrice: ppvPrice ? Number(ppvPrice) : null,
        }),
      });
      router.push("/feed");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white flex items-center gap-2.5">
          <Sparkles className="w-7 h-7 text-rose-400" />
          Velvet AI Creator Studio
        </h1>
        <p className="text-zinc-400 mt-1">
          Draft high-converting posts, paywall teasers, and PPV pricing with AI.
        </p>
      </div>

      <div className="p-6 rounded-2xl bg-gradient-to-br from-rose-950/40 via-zinc-900 to-purple-950/40 border border-rose-500/30 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-rose-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> AI Post & Teaser Generator
          </span>
          <button
            type="button"
            onClick={handleGetIdeas}
            disabled={aiLoading}
            className="text-xs flex items-center gap-1.5 text-purple-300 hover:text-white transition"
          >
            <Lightbulb className="w-4 h-4" /> Brainstorm 5 Ideas
          </button>
        </div>

        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Describe your post idea (e.g., Late night photoshoot behind-the-scenes set)..."
          className="w-full p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500"
        />

        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            placeholder="Tone (e.g., playful, VIP, bold)"
            className="flex-1 min-w-[200px] p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
          />
          <button
            type="button"
            onClick={handleGenerateDraft}
            disabled={aiLoading || !topic.trim()}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-semibold text-sm transition"
          >
            {aiLoading ? "Generating..." : "Write with Velvet AI"}
          </button>
        </div>

        {ideas.length > 0 && (
          <div className="pt-3 grid gap-2">
            {ideas.map((idea, idx) => (
              <div
                key={idx}
                onClick={() => setTopic(`${idea.title}: ${idea.hook}`)}
                className="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 hover:border-rose-500/50 cursor-pointer transition"
              >
                <div className="flex justify-between text-xs text-rose-400 font-medium">
                  <span>{idea.title}</span>
                  <span>{idea.format}</span>
                </div>
                <p className="text-xs text-zinc-400 mt-1">{idea.hook}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={handlePublish} className="space-y-5 bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">
            Unlocked Post Caption
          </label>
          <textarea
            rows={4}
            required
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Full caption visible after unlocking..."
            className="w-full p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">
            Paywall Teaser Text (Shown before unlock)
          </label>
          <input
            type="text"
            value={teaserText}
            onChange={(e) => setTeaserText(e.target.value)}
            placeholder="Hook non-subscribers to unlock..."
            className="w-full p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">
            Media URL (Image)
          </label>
          <input
            type="url"
            value={mediaUrl}
            onChange={(e) => setMediaUrl(e.target.value)}
            placeholder="https://..."
            className="w-full p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-2">
          <label className="flex items-center gap-2.5 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={isExclusive}
              onChange={(e) => setIsExclusive(e.target.checked)}
              className="w-4 h-4 rounded bg-zinc-950 border-zinc-800"
            />
            Subscribers Only
          </label>

          <div className="flex items-center gap-2">
            <label className="text-sm text-zinc-300">PPV Price ($):</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={ppvPrice}
              onChange={(e) => setPpvPrice(e.target.value)}
              placeholder="0 (Free for subs)"
              className="w-36 p-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={publishing}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-600 to-purple-600 hover:opacity-90 text-white font-semibold flex items-center justify-center gap-2 transition"
        >
          <Send className="w-4 h-4" />
          {publishing ? "Publishing..." : "Publish to Velvet"}
        </button>
      </form>
    </div>
  );
}
