"use client";

import { API_URL, API_NOT_CONFIGURED_MESSAGE } from "@/lib/api";

export function ApiConfigBanner() {
  if (API_URL) return null;

  return (
    <div
      role="alert"
      className="sticky top-0 z-50 bg-red-900 border-b border-red-700 px-4 py-3 text-center text-sm text-red-100"
    >
      <strong>Setup needed:</strong> {API_NOT_CONFIGURED_MESSAGE}
    </div>
  );
}
