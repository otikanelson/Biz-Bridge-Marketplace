// Sign in, or open the shared demo customer account with one click.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, MousePointerClick } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import useScrollToTop from "../../hooks/useScrollToTop";
import SimpleHeader from "../layout/SimpleHeader";
import Footer from "../layout/Footer";
import Button from "../ui/Button";

const field =
  "w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-400";

export default function Login() {
  useScrollToTop();
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    typeof location.state?.from === "string" ? location.state.from : null;
  const {
    isAuthenticated,
    loading,
    login,
    demoLogin,
    demoLoginEnabled,
    authError,
    clearAuthError,
  } = useAuth();

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(null); // 'login' | 'demo'
  const [fieldError, setFieldError] = useState("");
  const checkedInitialSession = useRef(false);

  // Someone who is already logged in doesn't need this page.
  useEffect(() => {
    if (loading || checkedInitialSession.current) return;
    checkedInitialSession.current = true;
    if (isAuthenticated) navigate(from || "/dashboard", { replace: true });
  }, [loading, isAuthenticated, from, navigate]);

  useEffect(() => clearAuthError, [clearAuthError]);

  const submit = async (e) => {
    e.preventDefault();
    if (!/\S+@\S+\.\S+/.test(form.email))
      return setFieldError("Enter a valid email address.");
    if (!form.password) return setFieldError("Enter your password.");
    setFieldError("");
    setBusy("login");
    const res = await login({
      email: form.email.trim(),
      password: form.password,
    });
    setBusy(null);
    if (res.success) navigate(from || "/dashboard", { replace: true });
  };

  const tryDemo = async () => {
    setBusy("demo");
    const res = await demoLogin();
    setBusy(null);
    if (res.success) navigate(from || "/services", { replace: true });
  };

  const error = fieldError || authError;

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <SimpleHeader activePage="login" />
      <main className="flex-1 px-4 pt-28 pb-12">
        <div className="max-w-sm mx-auto">
          <div className="bg-white border border-gray-200 rounded-xl p-6 sm:p-7">
            <h1 className="text-2xl font-semibold text-gray-900">Sign in</h1>

            {error && (
              <p
                role="alert"
                className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
              >
                {error}
              </p>
            )}

            <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-800 mb-1"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, email: e.target.value }))
                  }
                  className={field}
                />
              </div>
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-800 mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={form.password}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, password: e.target.value }))
                    }
                    className={`${field} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-gray-800"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ?
                      <EyeOff className="w-5 h-5" />
                    : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <Button
                type="submit"
                variant="primary"
                className="w-full py-2.5"
                loading={busy === "login"}
              >
                Sign in
              </Button>
            </form>

            {demoLoginEnabled && (
              <>
                <div className="flex items-center gap-3 my-6 text-xs text-gray-500">
                  <span className="flex-1 h-px bg-gray-200" /> Just looking
                  around? <span className="flex-1 h-px bg-gray-200" />
                </div>
                <Button
                  variant="dark"
                  className="w-full py-2.5"
                  loading={busy === "demo"}
                  onClick={tryDemo}
                >
                  <MousePointerClick className="w-4 h-4" /> Try as a customer
                </Button>
                <p className="text-xs text-gray-500 text-center mt-2">
                  No sign-up · shared demo account that resets daily
                </p>
              </>
            )}
          </div>

          <div className="mt-6 text-center text-sm text-gray-600">
            New to bizzbridge?
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link
                to="/signup?type=customer"
                className="bg-white border border-gray-300 rounded-lg py-2 hover:bg-gray-50"
              >
                Create customer account
              </Link>
              <Link
                to="/signup?type=artisan"
                className="bg-white border border-gray-300 rounded-lg py-2 hover:bg-gray-50"
              >
                List your services
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer variant="simple" />
    </div>
  );
}
