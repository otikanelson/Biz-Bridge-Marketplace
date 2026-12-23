// Holds the logged-in user and every auth action the UI needs.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import * as authApi from "../api/auth";
import { getToken, setToken } from "../api/client";

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
};

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [meta, setMeta] = useState({
    demoLoginEnabled: false,
    mailProvider: "demo",
    emailVerification: "required",
  });

  const startSession = useCallback((token, user) => {
    setToken(token);
    setCurrentUser(user);
    setAuthError(null);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setCurrentUser(null);
    setAuthError(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!getToken()) {
      setCurrentUser(null);
      return null;
    }
    try {
      const { user } = await authApi.getMe();
      setCurrentUser(user);
      return user;
    } catch (err) {
      if (err.status === 401) logout();
      return null;
    }
  }, [logout]);

  // On load: restore the session and find out which auth features the server has enabled.
  useEffect(() => {
    authApi
      .fetchAuthMeta()
      .then(setMeta)
      .catch(() => {});
    refreshUser().finally(() => setLoading(false));
  }, [refreshUser]);

  // Expired or revoked token anywhere in the app → log out quietly.
  useEffect(() => {
    const onExpired = () => logout();
    window.addEventListener("bizzbridge:session-expired", onExpired);
    return () =>
      window.removeEventListener("bizzbridge:session-expired", onExpired);
  }, [logout]);

  // Each action returns { success, user?, message?, code? } so forms can show errors inline.
  const run = useCallback(
    async (fn) => {
      setAuthError(null);
      try {
        const res = await fn();
        startSession(res.token, res.user);
        return {
          success: true,
          user: res.user,
          verificationSent: res.verificationSent,
        };
      } catch (err) {
        setAuthError(err.message);
        return { success: false, message: err.message, code: err.code };
      }
    },
    [startSession],
  );

  const value = useMemo(
    () => ({
      currentUser,
      isAuthenticated: !!currentUser,
      userType: currentUser?.role || null,
      isDemo: !!currentUser?.isDemo,
      isEmailVerified: !!currentUser?.isEmailVerified,
      loading,
      authError,
      clearAuthError: () => setAuthError(null),
      demoLoginEnabled: !!meta.demoLoginEnabled,
      mailProvider: meta.mailProvider,
      emailVerificationRequired: meta.emailVerification !== "off",
      login: (credentials) => run(() => authApi.login(credentials)),
      demoLogin: () => run(() => authApi.demoLogin()),
      registerNewCustomer: (formData) =>
        run(() => authApi.registerCustomer(formData)),
      registerNewArtisan: (formData) =>
        run(() => authApi.registerArtisan(formData)),
      setCurrentUser,
      refreshUser,
      logout,
      getDisplayName: () =>
        currentUser?.fullName ||
        currentUser?.businessName ||
        currentUser?.contactName ||
        currentUser?.username ||
        "there",
    }),
    [currentUser, loading, authError, meta, run, refreshUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthContext;
