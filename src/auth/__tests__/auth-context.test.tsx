import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { pb } from "../../lib/pb/client";
import { AuthProvider } from "../auth-context";
import { useAuth } from "../use-auth";

describe("AuthProvider", () => {
  beforeEach(() => {
    // Clear auth state before each test
    pb.authStore.clear();
  });

  it("should render children", () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    expect(result.current).toBeDefined();
  });

  it("should initialize with empty auth state", () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.isLoading).toBe(false);
  });

  it("should update state when authStore changes", async () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    // Simulate auth change
    const mockUser = {
      id: "test-id",
      email: "test@example.com",
      username: "testuser",
      verified: true,
      emailVisibility: false,
      collectionId: "users",
      collectionName: "users",
    };

    const mockToken = "mock.jwt.token";

    // Manually trigger authStore change
    pb.authStore.save(mockToken, mockUser);

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });

    expect(result.current.token).toBe(mockToken);
    expect(result.current.user).toEqual(mockUser);
  });

  it("should clear state on logout", async () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    // Set up authenticated state
    const mockUser = {
      id: "test-id",
      email: "test@example.com",
      username: "testuser",
      verified: true,
      emailVisibility: false,
      collectionId: "users",
      collectionName: "users",
    };
    pb.authStore.save("mock.token", mockUser);

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });

    // Logout
    result.current.logout();

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(false);
    });

    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
  });

  it("should provide stable function references", () => {
    const { result, rerender } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    const initialFunctions = {
      login: result.current.login,
      register: result.current.register,
      logout: result.current.logout,
      refresh: result.current.refresh,
    };

    rerender();

    expect(result.current.login).toBe(initialFunctions.login);
    expect(result.current.register).toBe(initialFunctions.register);
    expect(result.current.logout).toBe(initialFunctions.logout);
    expect(result.current.refresh).toBe(initialFunctions.refresh);
  });
});
