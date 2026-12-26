import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { IoArrowBackSharp } from "react-icons/io5";
import { BsEyeFill, BsEyeSlashFill } from "react-icons/bs";
import { FcGoogle } from "react-icons/fc";
import { FaApple } from "react-icons/fa";

// Change this to the page users should land on after signing in
const HOME_PATH = "/location";

// Backend sign-in endpoint (same VITE_API_URL setup as the sign up page)
const API_URL = new URL(
  "/api/v1/auth/sign-in",
  import.meta.env.VITE_API_URL?.trim() ||
    "https://kolocart-backend.onrender.com",
).href;

// Where the login token and the profile are saved in the browser
const TOKEN_KEY = "token";
const USER_KEY = "kolocart_user"; // the account page reads this

const REQUEST_TIMEOUT_MS = 90_000;

// Google sign in starts on the backend (same VITE_API_URL setup)
const GOOGLE_URL = new URL(
  "/api/v1/auth/google",
  import.meta.env.VITE_API_URL?.trim() ||
    "https://kolocart-backend.onrender.com",
).href;

// A full page visit, not fetch, so the browser can follow Google's redirects
const continueWithGoogle = () => window.location.assign(GOOGLE_URL);

// The declarator: add, remove or reorder fields here and the form follows.
const fields = [
  {
    name: "email",
    label: "Email Address",
    type: "email",
    placeholder: "you@example.com",
    autoComplete: "email",
  },
  {
    name: "password",
    label: "Password",
    type: "password",
    placeholder: "*********",
    autoComplete: "current-password",
  },
] as const;

type FieldName = (typeof fields)[number]["name"];

// Matches the API docs. The email is lowercased exactly as sign up does it.
const buildPayload = (v: Record<FieldName, string>) => ({
  email: v.email.toLowerCase(),
  password: v.password,
});

// Returns the first non-empty string, used to find the server's messages
const firstText = (...candidates: unknown[]): string | undefined =>
  candidates.find((c): c is string => typeof c === "string" && c.trim() !== "");

type ServerUser = { fullName?: string; email?: string; number?: string };

type ServerResponse = {
  message?: unknown;
  error?: unknown;
  errors?: { msg?: unknown; message?: unknown }[];
  token?: unknown;
  accessToken?: unknown;
  user?: ServerUser;
  data?: { token?: unknown; accessToken?: unknown; user?: ServerUser };
} | null;

// Saves whatever the server says about the user, for the account page
const saveUser = (email: string, user?: ServerUser) => {
  try {
    const saved = JSON.parse(localStorage.getItem(USER_KEY) ?? "{}");
    // Never carry one person's details over to another account
    const previous = saved.email === email ? saved : {};
    localStorage.setItem(
      USER_KEY,
      JSON.stringify({
        ...previous,
        email,
        ...(user?.fullName && { fullName: user.fullName }),
        ...(user?.number && { phone: user.number }),
      }),
    );
  } catch {
    // storage unavailable: signing in still works
  }
};

// "Remember me" on: stays after the browser is closed.
// Off: cleared when the tab or browser is closed.
const saveToken = (token: string, remember: boolean) => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  } catch {
    // storage unavailable: the user just won't stay logged in
  }
};

const SignIn = () => {
  const navigate = useNavigate();
  const [values, setValues] = useState<Record<FieldName, string>>({
    email: "",
    password: "",
  });
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleChange = (name: FieldName, value: string) => {
    // No spaces, the same rule as sign up
    setValues((prev) => ({ ...prev, [name]: value.replace(/\s/g, "") }));
    setErrorMsg("");
  };

  const isFilled = values.email !== "" && values.password !== "";
  const canSubmit = isFilled && !isSubmitting;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email)) {
      setErrorMsg("Enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const payload = buildPayload(values);
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include", // lets the browser keep the session cookie
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const data: ServerResponse = await res.json().catch(() => null);

      if (!res.ok) {
        setErrorMsg(
          firstText(
            data?.message,
            data?.error,
            data?.errors?.[0]?.msg,
            data?.errors?.[0]?.message,
          ) ?? "Sign in failed. Please try again.",
        );
        return;
      }

      const token = firstText(
        data?.token,
        data?.accessToken,
        data?.data?.token,
        data?.data?.accessToken,
      );
      if (token) saveToken(token, remember);
      saveUser(payload.email, data?.user ?? data?.data?.user);

      navigate(HOME_PATH);
    } catch {
      setErrorMsg(
        "Couldn't reach the server. Check your connection and try again.",
      );
    } finally {
      clearTimeout(timeout);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#FAFAFA] px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] min-[360px]:px-6 min-[360px]:pt-6">
      <div className="mx-auto w-full max-w-87.5">
        {/* Header */}
        <IoArrowBackSharp
          onClick={() => navigate(-1)}
          className="h-6 w-6 cursor-pointer text-[#1D1B20]"
        />

        <div className="mt-6 flex flex-col gap-1.25">
          <h5 className="text-[20px] font-semibold text-[#1A2B4C]">
            Welcome Back
          </h5>
          <p className="text-[14px] font-normal text-[#2C3E50]">
            Sign in to continue to KoloCart
          </p>
        </div>

        {/* Card: always right under the header */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-4 flex min-h-151.25 w-full flex-col border border-[#D9D9D9] bg-white px-4 pt-8 pb-10 min-[360px]:px-6"
        >
          {/* Fields mapped from the declarator */}
          <div className="flex flex-col gap-4">
            {fields.map((field) => (
              <div key={field.name}>
                <div className="mb-2 flex items-end justify-between">
                  <label
                    htmlFor={`signin-${field.name}`}
                    className="text-[14px] font-medium text-[#1E1E1E]"
                  >
                    {field.label}
                  </label>
                  {field.name === "password" && (
                    <span className="cursor-pointer text-[11px] font-medium text-[#1E1E1E]">
                      Forgot password?
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    id={`signin-${field.name}`}
                    name={field.name}
                    type={
                      field.name === "password" && showPassword
                        ? "text"
                        : field.type
                    }
                    autoComplete={field.autoComplete}
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder={field.placeholder}
                    value={values[field.name]}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    className={`h-[40px] w-full min-w-0 rounded-md border border-[#D9D9D9] px-4 py-3 text-[16px] font-normal text-[#1A2B4C] placeholder:text-[#B3B3B3] focus:border-[#1A2B4C] focus:outline-none ${
                      field.name === "password" ? "pr-11" : ""
                    }`}
                  />
                  {field.name === "password" && (
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#7F8C8D]"
                    >
                      {showPassword ? (
                        <BsEyeFill className="h-5 w-5" />
                      ) : (
                        <BsEyeSlashFill className="h-5 w-5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Remember me */}
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-[13px] text-[#1A2B4C]">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#1A2B4C]"
            />
            Remember me
          </label>

          {/* Sign In button */}
          <button
            type="submit"
            disabled={!canSubmit}
            aria-busy={isSubmitting}
            className={`mt-6 h-11 w-full rounded-md text-[14px] font-medium text-white ${
              canSubmit
                ? "cursor-pointer bg-[#1A2B4C]"
                : "cursor-not-allowed bg-[#1A2B4C]/60"
            }`}
          >
            {isSubmitting ? "Signing in..." : "Sign In"}
          </button>

          {/* Server error (wrong details, no connection...) */}
          {errorMsg && (
            <p
              role="alert"
              className="mt-3 text-center text-[12px] font-normal text-[#E74C3C]"
            >
              {errorMsg}
            </p>
          )}

          <p className="mt-5 text-center text-[16px] font-semibold text-[#2C3E50]">
            OR
          </p>

          {/* Social buttons */}
          <button
            type="button"
            onClick={continueWithGoogle}
            className="mt-5 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#1A2B4C] bg-white text-[16px] font-semibold text-[#1A2B4C]"
          >
            <FcGoogle className="h-6 w-6" />
            Continue with Google
          </button>
          <button
            type="button"
            className="mt-3 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#1A2B4C] bg-white text-[16px] font-semibold text-[#1A2B4C]"
          >
            <FaApple className="h-6 w-6 text-black" />
            Continue with Apple
          </button>

          {/* Bottom link, pushed to the bottom of the card */}
          <p className="mt-auto pt-6 text-center text-[16px] font-semibold text-[#1A2B4C]">
            Don't have an account?{" "}
            <span
              onClick={() => navigate("/signup")}
              className="cursor-pointer text-[16px] font-semibold"
            >
              Sign up
            </span>
          </p>
        </form>
      </div>
    </div>
  );
};

export default SignIn;
