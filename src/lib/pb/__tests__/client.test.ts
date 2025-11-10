import { describe, expect, it } from "vitest";
import { env } from "../../../env";
import { pb, refreshAuth } from "../client";

describe("PocketBase Client", () => {
  it("should create a PocketBase instance", () => {
    expect(pb).toBeDefined();
    expect(pb.baseUrl).toBe(env.VITE_PB_URL);
  });

  it("should have a typed collection method", () => {
    const usersCollection = pb.collection("users");
    expect(usersCollection).toBeDefined();
  });

  it("should have authStore available", () => {
    expect(pb.authStore).toBeDefined();
    expect(typeof pb.authStore.isValid).toBe("boolean");
  });

  it("refreshAuth should not throw when not authenticated", async () => {
    // When not authenticated, refreshAuth should return early without error
    await expect(refreshAuth()).resolves.toBeUndefined();
  });
});
