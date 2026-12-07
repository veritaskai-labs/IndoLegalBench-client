/**
 * Security headers for every page, from the OWASP ZAP baseline (26 Oct and 7 Dec 2026).
 * OWASP A05 Security Misconfiguration. Used by next.config.ts.
 *
 * The CSP only holds directives that cannot break the app:
 * - no default-src/script-src: Next.js inline scripts would need a per-request nonce from
 *   proxy.ts and every page rendered dynamically. That is the next step, not this one.
 * - no form-action: the logout form POSTs to the API origin, which redirects to the IdP.
 */

export type SecurityHeader = { key: string; value: string };

const CONTENT_SECURITY_POLICY = ["frame-ancestors 'none'", "base-uri 'self'", "object-src 'none'"].join("; ");

export const SECURITY_HEADERS: readonly SecurityHeader[] = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  // Older browsers ignore frame-ancestors; this covers them.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/** The shape next.config.ts `headers()` expects: one rule for every route. */
export function securityHeaderRoutes(): { source: string; headers: SecurityHeader[] }[] {
  return [{ source: "/:path*", headers: SECURITY_HEADERS.map((h) => ({ ...h })) }];
}
