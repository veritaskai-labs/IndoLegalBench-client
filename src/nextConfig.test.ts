import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";
import { securityHeaderRoutes } from "./lib/securityHeaders";

describe("next.config", () => {
  it("does not announce the framework (ZAP 10037 X-Powered-By)", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it("sends the security headers on every route", async () => {
    expect(await nextConfig.headers?.()).toEqual(securityHeaderRoutes());
  });

  it("keeps the existing redirects", async () => {
    const redirects = await nextConfig.redirects?.();
    expect(redirects?.map((r) => r.source)).toEqual(["/admin/ai-products", "/reports/session/:id*"]);
  });
});
