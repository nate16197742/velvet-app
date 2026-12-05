"use client";

import React, { useState } from "react";
import { Lock, Heart, Coins, CreditCard } from "lucide-react";
import { apiFetch } from "@/lib/api";

export function FeedCard({ post, onUpdate }: { post: any; onUpdate: () => void }) {
  const [loadingMethod, setLoadingMethod] = useState<"crypto" | "card" | null>(null);
  const [coin, setCoin] = useState("usdcbase");

  async function handleCryptoCheckout() {
    setLoadingMethod("crypto");
    try {
      const isPPV = Boolean(post.ppvPrice);
      const data = await apiFetch("/crypto/checkout", {
        method: "POST",
        body: JSON.stringify({
          paymentType: isPPV ? "PPV" : "SUB",
          targetId: isPPV ? post.id : post.creator.id,
          amountUsd: isPPV ? post.ppvPrice : post.creator.subscriptionPrice,
          currency: coin,
          title: isPPV ? `Unlock @${post.creator.username} PPV` : `Subscribe to @${post.creator.username}`,
        }),
      });

      if (data.mode === "SANDBOX") {
        await apiFetch(`/crypto/sandbox-confirm/${data.orderId}`, { method: "POST" });
        onUpdate();
      } else if (data.checkoutUrl) {
        window.open(data.checkoutUrl, "_blank");
      }
    } finally {
      setLoadingMethod(null);
    }
  }

  async function handleCardCheckout() {
    setLoadingMethod("card");
    try {
      const isPPV = Boolean(post.ppvPrice);
      const data = await apiFetch("/card/checkout", {
        method: "POST",
        body: JSON.stringify({
          paymentType: isPPV ? "PPV" : "SUB",
          targetId: isPPV ? post.id : post.creator.id,
          amountUsd: isPPV ? post.ppvPrice : post.creator.subscriptionPrice,
          title: isPPV ? `Unlock @${post.creator.username} PPV` : `Subscribe to @${post.creator.username}`,
        }),
      });

      if (data.mode === "SANDBOX") {
        await apiFetch(`/card/sandbox-confirm/${data.orderId}`, { method: "POST" });
        onUpdate();
      } else if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    } finally {
      setLoadingMethod(null);
    }
  }

  async function handleLike() {
    await apiFetch(`/posts/${post.id}/like`, { method: "POST" });
    onUpdate();
  }

  return (
    <article className="rounded-2xl bg-zinc-900 border border-zinc-800 overflow-hidden">
      <div className="p-5 flex items-center justify-between border-b border-zinc-800/80">
        <div>
          <p className="font-semibold text-white">@{post.creator.username}</p>
          <p className="text-xs text-zinc-500">{new Date(post.createdAt).toLocaleDateString()}</p>
        </div>
        {post.ppvPrice ? (
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
            PPV ${post.ppvPrice}
          </span>
        ) : post.isExclusive ? (
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-rose-500/15 text-rose-300 border border-rose-500/30">
            Subscribers Only
          </span>
        ) : null}
      </div>

      <div className="p-5 space-y-4">
        <p className="text-zinc-200 whitespace-pre-line">{post.caption}</p>

        {post.isLocked ? (
          <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-7 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-600/20 text-rose-400 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <p className="font-semibold text-white">Unlock with Credit Card or Crypto</p>
              <p className="text-sm text-zinc-400 mt-1">
                {post.ppvPrice
                  ? `Pay $${post.ppvPrice} via Card, USDC, BTC, ETH, or SOL`
                  : `30-Day VIP Pass to @${post.creator.username} for $${post.creator.subscriptionPrice}`}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center gap-3">
              {/* Credit Card Payment Button */}
              <button
                disabled={loadingMethod !== null}
                onClick={handleCardCheckout}
                className="w-full max-w-xs px-6 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                <CreditCard className="w-4 h-4" />
                {loadingMethod === "card"
                  ? "Opening Card Checkout..."
                  : post.ppvPrice
                  ? `Pay $${post.ppvPrice} with Card`
                  : `Subscribe $${post.creator.subscriptionPrice}/mo (Card)`}
              </button>

              {/* Crypto Payment Controls */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <select
                  value={coin}
                  onChange={(e) => setCoin(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-white"
                >
                  <option value="usdcbase">USDC (Base - Low Fee)</option>
                  <option value="usdttrc20">USDT (TRC20)</option>
                  <option value="btc">Bitcoin (BTC)</option>
                  <option value="eth">Ethereum (ETH)</option>
                  <option value="sol">Solana (SOL)</option>
                </select>

                <button
                  disabled={loadingMethod !== null}
                  onClick={handleCryptoCheckout}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-purple-600 hover:opacity-90 text-white font-semibold text-sm flex items-center gap-2 transition disabled:opacity-50"
                >
                  <Coins className="w-4 h-4" />
                  {loadingMethod === "crypto"
                    ? "Creating Invoice..."
                    : post.ppvPrice
                    ? `Pay $${post.ppvPrice} Crypto`
                    : `Subscribe $${post.creator.subscriptionPrice}/mo`}
                </button>
              </div>
            </div>
          </div>
        ) : (
          post.mediaUrl && (
            <img
              src={post.mediaUrl}
              alt="Post media"
              className="w-full max-h-[520px] object-cover rounded-xl border border-zinc-800"
            />
          )
        )}

        <div className="pt-2 flex items-center gap-4 text-zinc-400">
          <button
            onClick={handleLike}
            className={`flex items-center gap-1.5 text-sm transition ${
              post.isLiked ? "text-rose-500" : "hover:text-white"
            }`}
          >
            <Heart className={`w-5 h-5 ${post.isLiked ? "fill-rose-500" : ""}`} />
            {post.likeCount}
          </button>
        </div>
      </div>
    </article>
  );
}
