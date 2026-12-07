import { describe, expect, it } from "vitest";
import { SECURITY_HEADERS, securityHeaderRoutes } from "./securityHeaders";

// ZAP baseline on local staging, 7 Dec 2026 (d877d22): CSP not set, anti-clickjacking missing,
// X-Content-Type-Options missing, Permissions-Policy not set, X-Powered-By: Next.js.

function header(key: string): string | undefined {
  return SECURITY_HEADERS.find((h) => h.key === key)?.value;
}

function cspDirectives(): Map<string, string> {
  const policy = header("Content-Security-Policy") ?? "";
  return new Map(
    policy
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const [name, ...values] = part.split(" ");
        return [name, values.join(" ")] as const;
      }),
  );
}

describe("SECURITY_HEADERS", () => {
  it("sends the exact values from the ZAP patch plan", () => {
    expect(header("X-Frame-Options")).toBe("DENY");
    expect(header("X-Content-Type-Options")).toBe("nosniff");
    expect(header("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(header("Permissions-Policy")).toBe("camera=(), microphone=(), geolocation=()");
  });

  it("lists every header once, case-insensitively, with a non-empty value", () => {
    const keys = SECURITY_HEADERS.map((h) => h.key.toLowerCase());
    expect(new Set(keys).size).toBe(keys.length);
    expect(SECURITY_HEADERS).toHaveLength(5);
    for (const h of SECURITY_HEADERS) expect(h.value.trim()).not.toBe("");
  });

  it("CSP blocks framing, base tag hijack and plugins", () => {
    const csp = cspDirectives();
    expect(csp.get("frame-ancestors")).toBe("'none'");
    expect(csp.get("base-uri")).toBe("'self'");
    expect(csp.get("object-src")).toBe("'none'");
  });

  it("CSP leaves scripts and form targets alone (inline Next scripts, logout POST to the API)", () => {
    const csp = cspDirectives();
    expect(csp.has("default-src")).toBe(false);
    expect(csp.has("script-src")).toBe(false);
    expect(csp.has("form-action")).toBe(false);
  });
});

describe("securityHeaderRoutes", () => {
  it("applies the headers to every route with one rule", () => {
    expect(securityHeaderRoutes()).toEqual([{ source: "/:path*", headers: SECURITY_HEADERS }]);
  });

  it("returns a copy, so a caller cannot change the shared list", () => {
    const routes = securityHeaderRoutes();
    routes[0].headers.push({ key: "X-Test", value: "1" });
    expect(SECURITY_HEADERS).toHaveLength(5);
  });
});
