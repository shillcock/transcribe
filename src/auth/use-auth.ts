import { useContext } from "react";
import { AuthContext } from "./auth-context";

/**
 * Hook to access authentication state and methods
 * Must be used within an AuthProvider
 *
 * @throws {Error} If used outside of AuthProvider
 * @returns Authentication context value
 */
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
