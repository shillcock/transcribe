import { describe, expect, it } from "vitest";
import { extractRedirectPath } from "../utils";

describe("extractRedirectPath", () => {
  it("should extract pathname from http:// URL", () => {
    expect(extractRedirectPath("http://example.com/dashboard")).toBe(
      "/dashboard"
    );
  });

  it("should extract pathname from https:// URL", () => {
    expect(extractRedirectPath("https://example.com/settings")).toBe(
      "/settings"
    );
  });

  it("should extract pathname from protocol-relative URL", () => {
    expect(extractRedirectPath("//example.com/login")).toBe("/login");
  });

  it("should return pathname as-is when already a pathname", () => {
    expect(extractRedirectPath("/dashboard")).toBe("/dashboard");
  });

  it("should return root pathname as-is", () => {
    expect(extractRedirectPath("/")).toBe("/");
  });

  it("should extract pathname from URL with query parameters", () => {
    expect(extractRedirectPath("http://example.com/path?foo=bar")).toBe(
      "/path"
    );
  });

  it("should extract pathname from URL with hash", () => {
    expect(extractRedirectPath("http://example.com/path#section")).toBe(
      "/path"
    );
  });

  it("should extract pathname from URL with both query and hash", () => {
    expect(extractRedirectPath("http://example.com/path?foo=bar#section")).toBe(
      "/path"
    );
  });

  it("should handle protocol-relative URL with query parameters", () => {
    expect(extractRedirectPath("//example.com/login?redirect=/dashboard")).toBe(
      "/login"
    );
  });

  it("should handle nested pathnames", () => {
    expect(extractRedirectPath("/admin/users/123")).toBe("/admin/users/123");
    expect(extractRedirectPath("http://example.com/admin/users/123")).toBe(
      "/admin/users/123"
    );
  });
});
