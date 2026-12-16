function trimSlash(url: string): string {
  return url.replace(/\/$/, "");
}

/** Public app origin for browser / request-scoped clients. */
export function getAppOrigin(requestOrigin?: string): string {
  if (requestOrigin) return trimSlash(requestOrigin);
  if (typeof window !== "undefined") return window.location.origin;
  return trimSlash(
    process.env.NEXT_PUBLIC_APP_ORIGIN ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000"),
  );
}

/**
 * Nest API base (`…/api`).
 * - Production: `NEXT_PUBLIC_API_URL` (e.g. https://api.example.com/api)
 * - Local + tunnel: same-origin `/backend/api` rewrite → :3001
 */
export function getApiUrl(requestOrigin?: string): string {
  const hosted = process.env.NEXT_PUBLIC_API_URL;
  if (hosted) return trimSlash(hosted);
  return `${getAppOrigin(requestOrigin)}/backend/api`;
}
