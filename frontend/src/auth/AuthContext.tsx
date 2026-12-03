import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError } from "../api/client";
import { api, apiClient } from "../api/instance";
import type { LoginInput, RegisterInput, User } from "../api/types";
import { queryKeys } from "../features/queries";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error";

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  /** True after a protected request returned 401 (cookie expired or revoked). */
  sessionExpired: boolean;
  login(input: LoginInput): Promise<User>;
  register(input: RegisterInput): Promise<User>;
  logout(): Promise<void>;
  retry(): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Session state lives on the server (HTTP-only cookie). The browser only asks
 * "who am I?" (GET /auth/me) on load, so a page refresh keeps you signed in
 * without any token ever being readable by JavaScript or stored in localStorage.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [sessionExpired, setSessionExpired] = useState(false);

  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: async (): Promise<User | null> => {
      try {
        return (await api.auth.me()).user;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true
  });

  const { refetch } = meQuery;

  let status: AuthStatus;
  if (meQuery.data !== undefined) status = meQuery.data ? "authenticated" : "unauthenticated";
  else if (meQuery.isError) status = "error";
  else status = "loading";

  const clearUserData = useCallback(() => {
    queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== queryKeys.me[0] });
  }, [queryClient]);

  // Any protected request that comes back 401 means the session is gone.
  useEffect(() => {
    apiClient.setUnauthorizedHandler(() => {
      setSessionExpired(true);
      queryClient.setQueryData(queryKeys.me, null);
    });
    return () => apiClient.setUnauthorizedHandler(undefined);
  }, [queryClient]);

  // Never leave one user's cached data around for the next person on this browser.
  useEffect(() => {
    if (status === "unauthenticated") clearUserData();
  }, [status, clearUserData]);

  const login = useCallback(
    async (input: LoginInput) => {
      const { user } = await api.auth.login(input);
      setSessionExpired(false);
      clearUserData();
      queryClient.setQueryData(queryKeys.me, user);
      return user;
    },
    [queryClient, clearUserData]
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const { user } = await api.auth.register(input);
      setSessionExpired(false);
      clearUserData();
      queryClient.setQueryData(queryKeys.me, user);
      return user;
    },
    [queryClient, clearUserData]
  );

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } catch (error) {
      // A 401 just means the session was already gone.
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
    setSessionExpired(false);
    queryClient.setQueryData(queryKeys.me, null);
  }, [queryClient]);

  const retry = useCallback(() => {
    void refetch();
  }, [refetch]);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user: meQuery.data ?? null, sessionExpired, login, register, logout, retry }),
    [status, meQuery.data, sessionExpired, login, register, logout, retry]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
