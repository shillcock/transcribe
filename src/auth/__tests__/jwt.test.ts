import { describe, expect, it } from "vitest";
import { decodeJwtExp, scheduleRefresh } from "../jwt";

describe("JWT Utilities", () => {
  describe("decodeJwtExp", () => {
    it("should extract expiration from valid JWT", () => {
      // JWT with exp: 1704067200 (2024-01-01 00:00:00 UTC)
      const token =
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjE3MDQwNjcyMDB9.test";
      const exp = decodeJwtExp(token);
      expect(exp).toBe(1_704_067_200);
    });

    it("should return null for invalid JWT", () => {
      expect(decodeJwtExp("invalid")).toBe(null);
      expect(decodeJwtExp("")).toBe(null);
      expect(decodeJwtExp("not.a.jwt")).toBe(null);
    });

    it("should return null for JWT without exp claim", () => {
      // JWT without exp field
      const token =
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyIjoidGVzdCJ9.test";
      const exp = decodeJwtExp(token);
      expect(exp).toBe(null);
    });
  });

  describe("scheduleRefresh", () => {
    it("should calculate positive delay for future expiration", () => {
      // Create a token that expires in 5 minutes
      const futureExp = Math.floor(Date.now() / 1000) + 300; // +5 minutes
      const payload = btoa(JSON.stringify({ exp: futureExp }));
      const token = `header.${payload}.signature`;

      const delay = scheduleRefresh(token, 60);
      expect(delay).toBeGreaterThan(0);
      // Should be ~240 seconds (300 - 60 skew) in milliseconds
      expect(delay).toBeLessThanOrEqual(240 * 1000);
      expect(delay).toBeGreaterThan(230 * 1000); // Allow some timing variance
    });

    it("should return 0 for expired token", () => {
      // Create a token that expired 5 minutes ago
      const pastExp = Math.floor(Date.now() / 1000) - 300;
      const payload = btoa(JSON.stringify({ exp: pastExp }));
      const token = `header.${payload}.signature`;

      const delay = scheduleRefresh(token);
      expect(delay).toBe(0);
    });

    it("should return null for invalid token", () => {
      expect(scheduleRefresh("invalid")).toBe(null);
    });

    it("should apply custom skew", () => {
      const futureExp = Math.floor(Date.now() / 1000) + 300;
      const payload = btoa(JSON.stringify({ exp: futureExp }));
      const token = `header.${payload}.signature`;

      const delay120 = scheduleRefresh(token, 120);
      const delay60 = scheduleRefresh(token, 60);

      // Higher skew should result in shorter delay
      expect(delay120).toBeLessThan(delay60 ?? 0);
    });
  });
});
