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

// A complete address: name@domain.ending
const EMAIL_PATTERN =
  /^[A-Za-z0-9_%+'-]+(\.[A-Za-z0-9_%+'-]+)*@([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;

// Drops anything that can't be part of an email, whether typed or pasted
const cleanEmail = (raw: string) => {
  const [local, ...rest] = raw
    .replace(/[^A-Za-z0-9._%+'@-]/g, "")
    .replace(/\.{2,}/g, ".")
    .split("@");
  const name = local.replace(/^\./, "");
  if (rest.length === 0) return name;

  // Only one "@", and fewer characters are allowed after it
  const domain = rest
    .join("")
    .replace(/[^A-Za-z0-9.-]/g, "")
    .replace(/\.{2,}/g, ".")
    .replace(/^[.-]+/, "");

  // "@" can't be the first thing typed
  return name || domain ? `${name}@${domain}` : "";
};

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

// Both social buttons share one style
const SOCIAL_BUTTON =
  "flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#1A2B4C] bg-white px-3 py-2 text-[16px] font-semibold text-[#1A2B4C]";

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
  const [emailTouched, setEmailTouched] = useState(false);

  const handleChange = (name: FieldName, value: string) => {
    // Email keeps only email characters. Passwords can't contain spaces.
    const cleaned =
      name === "email" ? cleanEmail(value) : value.replace(/\s/g, "");
    setValues((prev) => ({ ...prev, [name]: cleaned }));
    setErrorMsg("");
  };

  const emailIsValid = EMAIL_PATTERN.test(values.email);
  // Only complain after the user leaves the field, not while they are typing
  const showEmailError = emailTouched && values.email !== "" && !emailIsValid;
  const canSubmit = emailIsValid && values.password !== "" && !isSubmitting;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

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
    <div className="flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#FAFAFA] px-3 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] min-[360px]:px-6 min-[360px]:pt-6 md:py-10">
      {/* m-auto centres the page when there is room, and scrolls when there isn't */}
      <div className="m-auto w-full max-w-md lg:max-w-3xl">
        {/* Header */}
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="-ml-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-[#1D1B20] focus-visible:outline-2 focus-visible:outline-[#1A2B4C]"
        >
          <IoArrowBackSharp className="h-6 w-6" />
        </button>

        <div className="mt-2 flex flex-col gap-1.25">
          <h1 className="text-[20px] font-semibold text-[#1A2B4C] md:text-[26px]">
            Welcome Back
          </h1>
          <p className="text-[14px] font-normal text-[#2C3E50] md:text-[16px]">
            Sign in to continue to KoloCart
          </p>
        </div>

        {/* Card: always right under the header */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-4 flex w-full flex-col rounded-lg border border-[#D9D9D9] bg-white px-4 py-6 min-[360px]:px-6 sm:p-8 lg:p-10"
        >
          {/* Fields: one column on phones and tablets, two on large screens */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-x-6">
            {fields.map((field) => (
              <div key={field.name} className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3">
                  <label
                    htmlFor={`signin-${field.name}`}
                    className="text-[14px] font-medium text-[#1E1E1E]"
                  >
                    {field.label}
                  </label>
                  {field.name === "password" && (
                    <button
                      type="button"
                      className="cursor-pointer text-[12px] font-medium text-[#1E1E1E]"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id={`signin-${field.name}`}
                    name={field.name}
                    // "text" lets every keystroke be filtered reliably
                    type={
                      field.name === "password" && !showPassword
                        ? "password"
                        : "text"
                    }
                    inputMode={field.name === "email" ? "email" : undefined}
                    autoComplete={field.autoComplete}
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder={field.placeholder}
                    value={values[field.name]}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    onBlur={
                      field.name === "email"
                        ? () => setEmailTouched(true)
                        : undefined
                    }
                    aria-invalid={field.name === "email" && showEmailError}
                    className={`h-11 w-full min-w-0 rounded-md border px-4 text-[16px] font-normal text-[#1A2B4C] placeholder:text-[#B3B3B3] focus:outline-none ${
                      field.name === "email" && showEmailError
                        ? "border-[#E74C3C]"
                        : "border-[#D9D9D9] focus:border-[#1A2B4C]"
                    } ${field.name === "password" ? "pr-11" : ""}`}
                  />
                  {field.name === "password" && (
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute top-0 right-0 flex h-11 w-11 cursor-pointer items-center justify-center text-[#7F8C8D]"
                    >
                      {showPassword ? (
                        <BsEyeFill className="h-5 w-5" />
                      ) : (
                        <BsEyeSlashFill className="h-5 w-5" />
                      )}
                    </button>
                  )}
                </div>
                {field.name === "email" && showEmailError && (
                  <p className="mt-2 text-[12px] font-normal text-[#E74C3C]">
                    Enter a valid email address, like you@example.com
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Actions stay a comfortable width on wide screens */}
          <div className="mx-auto w-full max-w-sm">
            {/* Remember me */}
            <label className="mt-5 flex cursor-pointer items-center gap-2 text-[14px] font-normal text-[#1E1E1E]">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 shrink-0 accent-[#1A2B4C]"
              />
              Remember me
            </label>

            {/* Sign In button */}
            <button
              type="submit"
              disabled={!canSubmit}
              aria-busy={isSubmitting}
              className={`mt-8 min-h-12 w-full rounded-lg p-3 text-[16px] font-semibold text-white ${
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
                className="mt-3 text-center text-[12px] font-normal break-words text-[#E74C3C]"
              >
                {errorMsg}
              </p>
            )}

            <p className="mt-4 text-center text-[16px] font-semibold text-[#2C3E50]">
              OR
            </p>

            {/* Social buttons */}
            <div className="mt-4 mb-4 flex flex-col gap-3">
              <button
                type="button"
                onClick={continueWithGoogle}
                className={SOCIAL_BUTTON}
              >
                <FcGoogle className="h-6 w-6 shrink-0" />
                Continue with Google
              </button>
              <button type="button" className={SOCIAL_BUTTON}>
                <FaApple className="h-6 w-6 shrink-0 text-black" />
                Continue with Apple
              </button>
            </div>

            {/* Bottom link */}
            <p className="mt-2 text-center text-[16px] font-semibold text-[#1A2B4C]">
              Don't have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("/signup")}
                className="cursor-pointer font-semibold whitespace-nowrap"
              >
                Sign up
              </button>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SignIn;
