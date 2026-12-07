import { afterEach, describe, expect, it, vi } from "vitest";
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

  describe("output mode", () => {
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.resetModules();
    });

    it("builds a standalone server for the Docker image", async () => {
      vi.stubEnv("VERCEL", "");
      vi.resetModules();
      const { default: config } = await import("../next.config");
      expect(config.output).toBe("standalone");
    });

    it("leaves the output to Vercel there, and still sends the headers", async () => {
      vi.stubEnv("VERCEL", "1");
      vi.resetModules();
      const { default: config } = await import("../next.config");
      expect(config.output).toBeUndefined();
      expect(await config.headers?.()).toEqual(securityHeaderRoutes());
    });
  });
});
