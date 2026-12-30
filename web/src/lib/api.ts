const rawApiUrl = (process.env.NEXT_PUBLIC_API_URL || "").trim().replace(/\/+$/, "");

// Local development falls back to the local backend. Production builds (such as
// GitHub Pages) must set NEXT_PUBLIC_API_URL / the VELVET_API_URL repo variable.
export const API_URL =
  rawApiUrl || (process.env.NODE_ENV === "development" ? "http://127.0.0.1:4002" : "");

export const API_NOT_CONFIGURED_MESSAGE =
  "The Velvet API address is missing. This site was built without VELVET_API_URL. " +
  "In GitHub, go to Settings > Secrets and variables > Actions > Variables, set VELVET_API_URL to your public backend URL, " +
  "then run the \"Deploy Velvet Web to GitHub Pages\" workflow again.";

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  if (!API_URL) {
    throw new Error(API_NOT_CONFIGURED_MESSAGE);
  }

  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      `Cannot reach the Velvet API at ${API_URL}. Check that the backend is running and that it accepts requests from this site.`
    );
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}
