// Create a customer or artisan account. Same card style as the sign-in page.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  MousePointerClick,
  ShoppingBag,
  Store,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import useScrollToTop from "../../hooks/useScrollToTop";
import SimpleHeader from "../layout/SimpleHeader";
import Footer from "../layout/Footer";
import Button from "../ui/Button";

const LAGOS_LGAS = [
  "Agege",
  "Ajeromi-Ifelodun",
  "Alimosho",
  "Amuwo-Odofin",
  "Apapa",
  "Badagry",
  "Epe",
  "Eti-Osa",
  "Ibeju-Lekki",
  "Ifako-Ijaiye",
  "Ikeja",
  "Ikorodu",
  "Kosofe",
  "Lagos Island",
  "Lagos Mainland",
  "Mushin",
  "Ojo",
  "Oshodi-Isolo",
  "Shomolu",
  "Surulere",
];

const EMPTY = {
  customer: {
    fullName: "",
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
    profileImage: null,
  },
  artisan: {
    contactName: "",
    businessName: "",
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
    contactPhone: "",
    lga: "",
    profileImage: null,
  },
};

const typeFromSearch = (search) =>
  new URLSearchParams(search).get("type") === "artisan" ?
    "artisan"
  : "customer";

function validate(type, f) {
  const e = {};
  if (type === "customer" && !f.fullName.trim())
    e.fullName = "Enter your name.";
  if (type === "artisan") {
    if (!f.contactName.trim()) e.contactName = "Enter your name.";
    if (!f.businessName.trim()) e.businessName = "Enter your business name.";
    if (!/^[+\d][\d\s-]{9,19}$/.test(f.contactPhone.trim()))
      e.contactPhone = "Enter a valid phone number.";
    if (!f.lga) e.lga = "Choose your LGA.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(f.email.trim()))
    e.email = "Enter a valid email address.";
  if (!/^\S{3,30}$/.test(f.username.trim()))
    e.username = "3–30 characters, no spaces.";
  if (f.password.length < 6) e.password = "At least 6 characters.";
  else if (f.password !== f.confirmPassword)
    e.confirmPassword = "Passwords don’t match.";
  return e;
}

const inputClass = (hasError) =>
  `w-full border rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-400 ${
    hasError ? "border-red-400" : "border-gray-300"
  }`;

function Field({ id, label, hint, error, optional, children }) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-medium text-gray-800 mb-1"
      >
        {label}
        {optional && (
          <span className="font-normal text-gray-500"> (optional)</span>
        )}
      </label>
      {children}
      {error ?
        <p className="mt-1 text-xs text-red-700">{error}</p>
      : hint ?
        <p className="mt-1 text-xs text-gray-500">{hint}</p>
      : null}
    </div>
  );
}

function PasswordInput({ id, value, onChange, error, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        name={id}
        type={show ? "text" : "password"}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        className={`${inputClass(error)} pr-10`}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-gray-800"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ?
          <EyeOff className="w-5 h-5" />
        : <Eye className="w-5 h-5" />}
      </button>
    </div>
  );
}

function PhotoInput({ file, onChange }) {
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <label className="flex items-center gap-3 border border-dashed border-gray-300 rounded-lg px-3 py-2.5 cursor-pointer hover:bg-gray-50">
      {preview ?
        <img
          src={preview}
          alt=""
          className="w-10 h-10 rounded-full object-cover"
        />
      : <span className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
          <ImagePlus className="w-5 h-5" />
        </span>
      }
      <span className="text-sm text-gray-700 truncate">
        {file ? file.name : "Choose a photo"}
      </span>
      <input
        name="profileImage"
        type="file"
        accept="image/*"
        onChange={onChange}
        className="sr-only"
      />
    </label>
  );
}

export default function Signup() {
  useScrollToTop();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    isAuthenticated,
    loading,
    registerNewCustomer,
    registerNewArtisan,
    authError,
    clearAuthError,
    demoLoginEnabled,
    demoLogin,
  } = useAuth();

  const [type, setType] = useState(() => typeFromSearch(location.search));
  const [forms, setForms] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null); // 'signup' | 'demo'
  const [done, setDone] = useState(false);
  const checkedInitialSession = useRef(false);

  // Someone who is already logged in doesn't need this page (checked once, after the session loads).
  useEffect(() => {
    if (loading || checkedInitialSession.current) return;
    checkedInitialSession.current = true;
    if (isAuthenticated) navigate("/dashboard", { replace: true });
  }, [loading, isAuthenticated, navigate]);

  useEffect(() => setType(typeFromSearch(location.search)), [location.search]);
  useEffect(() => clearAuthError, [clearAuthError]);

  const form = forms[type];

  const switchType = (next) => {
    if (next === type) return;
    setErrors({});
    clearAuthError();
    navigate(`/signup?type=${next}`, { replace: true });
  };

  const onChange = (e) => {
    const { name, value, files } = e.target;
    setForms((all) => ({
      ...all,
      [type]: { ...all[type], [name]: files ? files[0] || null : value },
    }));
    if (errors[name]) setErrors((errs) => ({ ...errs, [name]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(type, form);
    setErrors(found);
    if (Object.keys(found).length) return;

    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (key === "confirmPassword" || value === null || value === "") return;
      data.append(key, typeof value === "string" ? value.trim() : value);
    });

    setBusy("signup");
    const result =
      type === "artisan" ?
        await registerNewArtisan(data)
      : await registerNewCustomer(data);
    setBusy(null);
    if (!result.success) return;

    setDone(true);
    const next = result.user?.isEmailVerified ? "/dashboard" : "/verify-email";
    setTimeout(() => navigate(next, { replace: true }), 900);
  };

  const tryDemo = async () => {
    setBusy("demo");
    const result = await demoLogin();
    setBusy(null);
    if (result.success) navigate("/services", { replace: true });
  };

  const isArtisan = type === "artisan";

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <SimpleHeader activePage={type} />
      <main className="flex-1 px-4 pt-28 pb-12">
        <div className={`mx-auto ${isArtisan ? "max-w-lg" : "max-w-sm"}`}>
          <div className="bg-white border border-gray-200 rounded-xl p-6 sm:p-7">
            {done ?
              <div className="text-center py-6" role="status">
                <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto" />
                <h1 className="mt-3 text-xl font-semibold text-gray-900">
                  Account created
                </h1>
                <p className="mt-1 text-sm text-gray-600">
                  Taking you to the next step…
                </p>
              </div>
            : <>
                <h1 className="text-2xl font-semibold text-gray-900">
                  Create account
                </h1>

                <div
                  className="mt-4 grid grid-cols-2 gap-1 p-1 bg-gray-100 rounded-lg"
                  role="tablist"
                  aria-label="Account type"
                >
                  {[
                    {
                      key: "customer",
                      label: "I need a service",
                      Icon: ShoppingBag,
                    },
                    { key: "artisan", label: "I offer services", Icon: Store },
                  ].map(({ key, label, Icon }) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={type === key}
                      onClick={() => switchType(key)}
                      className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-sm font-medium transition ${
                        type === key ?
                          "bg-white shadow-sm text-gray-900"
                        : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      <Icon className="w-4 h-4" /> {label}
                    </button>
                  ))}
                </div>

                {authError && (
                  <p
                    role="alert"
                    className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
                  >
                    {authError}
                  </p>
                )}

                <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
                  {isArtisan ?
                    <>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <Field
                          id="contactName"
                          label="Your name"
                          error={errors.contactName}
                        >
                          <input
                            id="contactName"
                            name="contactName"
                            autoComplete="name"
                            value={form.contactName}
                            onChange={onChange}
                            className={inputClass(errors.contactName)}
                          />
                        </Field>
                        <Field
                          id="businessName"
                          label="Business name"
                          error={errors.businessName}
                        >
                          <input
                            id="businessName"
                            name="businessName"
                            autoComplete="organization"
                            value={form.businessName}
                            onChange={onChange}
                            className={inputClass(errors.businessName)}
                          />
                        </Field>
                        <Field
                          id="contactPhone"
                          label="Phone number"
                          error={errors.contactPhone}
                        >
                          <input
                            id="contactPhone"
                            name="contactPhone"
                            type="tel"
                            autoComplete="tel"
                            placeholder="0803 123 4567"
                            value={form.contactPhone}
                            onChange={onChange}
                            className={inputClass(errors.contactPhone)}
                          />
                        </Field>
                        <Field
                          id="lga"
                          label="Local government area"
                          error={errors.lga}
                        >
                          <select
                            id="lga"
                            name="lga"
                            value={form.lga}
                            onChange={onChange}
                            className={`${inputClass(errors.lga)} bg-white`}
                          >
                            <option value="">Select…</option>
                            {LAGOS_LGAS.map((lga) => (
                              <option key={lga} value={lga}>
                                {lga}
                              </option>
                            ))}
                          </select>
                        </Field>
                      </div>
                      <hr className="border-gray-200" />
                    </>
                  : <Field
                      id="fullName"
                      label="Your name"
                      error={errors.fullName}
                    >
                      <input
                        id="fullName"
                        name="fullName"
                        autoComplete="name"
                        value={form.fullName}
                        onChange={onChange}
                        className={inputClass(errors.fullName)}
                      />
                    </Field>
                  }

                  <div
                    className={
                      isArtisan ? "grid sm:grid-cols-2 gap-4" : "space-y-4"
                    }
                  >
                    <Field id="email" label="Email" error={errors.email}>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        value={form.email}
                        onChange={onChange}
                        className={inputClass(errors.email)}
                      />
                    </Field>
                    <Field
                      id="username"
                      label="Username"
                      error={errors.username}
                    >
                      <input
                        id="username"
                        name="username"
                        autoComplete="username"
                        value={form.username}
                        onChange={onChange}
                        className={inputClass(errors.username)}
                      />
                    </Field>
                    <Field
                      id="password"
                      label="Password"
                      hint="At least 6 characters."
                      error={errors.password}
                    >
                      <PasswordInput
                        id="password"
                        autoComplete="new-password"
                        value={form.password}
                        onChange={onChange}
                        error={errors.password}
                      />
                    </Field>
                    <Field
                      id="confirmPassword"
                      label="Confirm password"
                      error={errors.confirmPassword}
                    >
                      <PasswordInput
                        id="confirmPassword"
                        autoComplete="new-password"
                        value={form.confirmPassword}
                        onChange={onChange}
                        error={errors.confirmPassword}
                      />
                    </Field>
                  </div>

                  <Field
                    id="profileImage"
                    label={
                      isArtisan ? "Logo or profile photo" : "Profile photo"
                    }
                    optional
                  >
                    <PhotoInput file={form.profileImage} onChange={onChange} />
                  </Field>

                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full py-2.5"
                    loading={busy === "signup"}
                  >
                    {isArtisan ? "Create seller account" : "Create account"}
                  </Button>
                  <p className="text-xs text-gray-500">
                    We’ll send a 6-digit code to confirm your email. bizzbridge
                    is an open-source demo, so please don’t use sensitive
                    personal details.
                  </p>
                </form>

                {demoLoginEnabled && !isArtisan && (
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
                      <MousePointerClick className="w-4 h-4" /> Try as a
                      customer
                    </Button>
                  </>
                )}
              </>
            }
          </div>

          {!done && (
            <p className="mt-6 text-center text-sm text-gray-600">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-medium text-sky-700 hover:text-red-700 hover:underline"
              >
                Sign in
              </Link>
            </p>
          )}
        </div>
      </main>
      <Footer variant="simple" />
    </div>
  );
}
