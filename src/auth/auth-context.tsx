import {
  createContext,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { pb, refreshAuth } from "../lib/pb/client";
import type { UsersResponse } from "../types/pocketbase";
import { scheduleRefresh } from "./jwt";
import { parsePbError } from "./pb-error";

type AuthContextValue = {
  /** Current authenticated user, or null if not authenticated */
  user: UsersResponse | null;
  /** Current auth token, or null if not authenticated */
  token: string | null;
  /** Whether the user is currently authenticated */
  isAuthenticated: boolean;
  /** Whether an auth operation is in progress */
  isLoading: boolean;
  /** Login with email and password */
  login: (email: string, password: string) => Promise<void>;
  /** Register a new user account */
  register: (email: string, password: string) => Promise<void>;
  /** Logout and clear auth state */
  logout: () => void;
  /** Manually refresh the auth token */
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<UsersResponse | null>(
    pb.authStore.record as UsersResponse | null
  );
  const [token, setToken] = useState<string | null>(pb.authStore.token || null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
  }, []);

  const armRefreshTimer = useCallback(() => {
    clearTimer();

    if (!(pb.authStore.isValid && pb.authStore.token)) {
      return;
    }

    const delay = scheduleRefresh(pb.authStore.token);
    if (delay != null && delay > 0) {
      refreshTimerRef.current = setTimeout(async () => {
        try {
          await refreshAuth();
        } catch {
          // Swallow error; 401 handled by authStore onChange
        }
      }, delay);
    }
  }, [clearTimer]);

  // Subscribe to PocketBase auth changes and schedule refresh
  useEffect(() => {
    const unsubscribe = pb.authStore.onChange((_token, record) => {
      setToken(_token || null);
      setUser((record as UsersResponse) ?? null);
      armRefreshTimer();
    }, true); // fireImmediately = true

    // Re-arm on visibility/network changes
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        armRefreshTimer();
      }
    };
    const onOnline = () => armRefreshTimer();

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);

    return () => {
      unsubscribe();
      clearTimer();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
    };
  }, [armRefreshTimer, clearTimer]);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      await pb.collection("users").authWithPassword(email, password);
      // onChange handler updates state + schedules refresh
    } catch (e) {
      throw parsePbError(e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      await pb.collection("users").create({
        email,
        password,
        passwordConfirm: password,
      });

      // Auto-login after registration
      await pb.collection("users").authWithPassword(email, password);
    } catch (e) {
      throw parsePbError(e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    clearTimer();
    pb.authStore.clear();
  }, [clearTimer]);

  const refresh = useCallback(async () => {
    try {
      await refreshAuth();
    } catch (e) {
      throw parsePbError(e);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: !!token,
      isLoading,
      login,
      register,
      logout,
      refresh,
    }),
    [user, token, isLoading, login, register, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { AuthContext };
