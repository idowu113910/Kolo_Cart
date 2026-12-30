import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { IoArrowBackSharp } from "react-icons/io5";
import { BsEyeFill, BsEyeSlashFill } from "react-icons/bs";
import { FcGoogle } from "react-icons/fc";

// The route that shows your verification page
const AFTER_SIGNUP_PATH = "/verify";

// Backend sign-up endpoint. VITE_API_URL (in .env) can be the server address
// alone or the full sign-up URL: the path below is used either way.
const API_URL = new URL(
  "/api/v1/auth/sign-up",
  import.meta.env.VITE_API_URL?.trim() ||
    "https://kolocart-backend.onrender.com",
).href;

// A sleeping server can take a while to wake up, so wait before giving up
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
    name: "fullName",
    label: "Full Name",
    type: "text",
    placeholder: "******  ****",
    autoComplete: "name",
  },
  {
    name: "email",
    label: "Email Address",
    type: "email",
    placeholder: "you@example.com",
    autoComplete: "email",
  },
  {
    name: "phone",
    label: "Phone Number",
    type: "tel",
    placeholder: "+234 ********",
    autoComplete: "tel",
  },
  {
    name: "password",
    label: "Password",
    type: "password",
    placeholder: "*********",
    autoComplete: "new-password",
  },
  {
    name: "confirmPassword",
    label: "Confirm Password",
    type: "password",
    placeholder: "*********",
    autoComplete: "new-password",
  },
] as const;

type FieldName = (typeof fields)[number]["name"];

// Basic shape check: something@something.something
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// What makes a correct password. Add or edit rules here and the checklist follows.
const passwordRules = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "One uppercase letter (A-Z)", test: (p: string) => /[A-Z]/.test(p) },
  { label: "One lowercase letter (a-z)", test: (p: string) => /[a-z]/.test(p) },
  { label: "One number (0-9)", test: (p: string) => /\d/.test(p) },
  {
    label: "One special character (e.g. @ # ! $ %)",
    test: (p: string) => /[^A-Za-z0-9]/.test(p),
  },
];

// Turns 0912..., 912... or 234912... into the +234912... format the server uses
const formatNumber = (phone: string) =>
  `+234${phone.replace(/^234/, "").replace(/^0/, "")}`;

// A Nigerian mobile number: +234, then 10 digits starting with 7, 8 or 9
const PHONE_PATTERN = /^\+234[789]\d{9}$/;

// What is sent to the backend. These names match the API docs for /sign-up.
const buildPayload = (v: Record<FieldName, string>) => ({
  fullName: v.fullName.trim(),
  email: v.email.toLowerCase(),
  number: formatNumber(v.phone),
  password: v.password,
});

// Returns the first non-empty string, used to find the server's error message
const firstText = (...candidates: unknown[]): string | undefined =>
  candidates.find((c): c is string => typeof c === "string" && c.trim() !== "");

// Pulls a readable error out of whatever shape the backend responds with
const getErrorMessage = (data: unknown): string => {
  const d = data as {
    message?: unknown;
    error?: unknown;
    errors?: { msg?: unknown; message?: unknown }[];
  } | null;

  return (
    firstText(
      d?.message,
      d?.error,
      d?.errors?.[0]?.msg,
      d?.errors?.[0]?.message,
    ) ?? "Sign up failed. Please try again."
  );
};

const SignUp = () => {
  const navigate = useNavigate();
  const [values, setValues] = useState<Record<FieldName, string>>({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [agreed, setAgreed] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleChange = (name: FieldName, value: string) => {
    let cleaned = value;

    if (name === "phone") {
      // Phone accepts digits only (also cleans up pasted text)
      cleaned = value.replace(/\D/g, "");
    }

    if (name === "email" || name === "password" || name === "confirmPassword") {
      // Emails and passwords can't contain spaces
      cleaned = value.replace(/\s/g, "");
    }

    if (name === "fullName") {
      // No leading space and no double spaces
      cleaned = value.replace(/^\s+/, "").replace(/\s{2,}/g, " ");

      // A capital letter typed right after a lowercase letter starts the next
      // name, so add the space automatically (IdowuD -> Idowu D)
      cleaned = cleaned.replace(/([a-z])([A-Z])/g, "$1 $2");
    }

    setValues((prev) => ({ ...prev, [name]: cleaned }));
    setErrorMsg(""); // clear the server error as soon as the user edits
  };

  const emailIsValid = EMAIL_PATTERN.test(values.email);
  // Only complain after the user leaves the field, not while they are typing
  const showEmailError = emailTouched && values.email !== "" && !emailIsValid;
  const passwordsMatch = values.password === values.confirmPassword;
  const showMismatch = values.confirmPassword !== "" && !passwordsMatch;
  const passwordIsStrong = passwordRules.every((rule) =>
    rule.test(values.password),
  );

  // The button can be clicked as soon as every field has something in it
  const isFilled = Object.values(values).every((v) => v.trim() !== "");

  // What still needs fixing, shown when the button is clicked
  const getFormProblem = () => {
    if (!emailIsValid) return "Enter a valid email address.";
    if (!PHONE_PATTERN.test(formatNumber(values.phone)))
      return "Enter a valid phone number, like 08031234567.";
    if (!passwordIsStrong) return "Your password doesn't meet all the rules.";
    if (!passwordsMatch) return "Passwords do not match.";
    if (!agreed) return "Tick the box to accept the terms and privacy policy.";
    return "";
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault(); // stop the browser reloading the page
    if (!isFilled || isSubmitting) return; // ignore repeat taps

    const problem = getFormProblem();
    if (problem) {
      setErrorMsg(problem);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload(values)),
        signal: controller.signal,
      });

      // The body may be empty or not JSON, so don't let parsing crash the flow
      const data = await res.json().catch(() => null);

      // A sign up is already waiting for its code, so go and enter it
      if (res.status === 409 && /pending/i.test(getErrorMessage(data))) {
        navigate(AFTER_SIGNUP_PATH, {
          state: { email: values.email.toLowerCase() },
        });
        return;
      }

      if (!res.ok) {
        setErrorMsg(getErrorMessage(data));
        return;
      }

      // Remember the details so the account page can show them
      const { fullName, email, number } = buildPayload(values);
      try {
        localStorage.setItem(
          "kolocart_user",
          JSON.stringify({ fullName, email, phone: number }),
        );
      } catch {
        // storage unavailable: the account was still created
      }

      // Hand the email to the verification page
      navigate(AFTER_SIGNUP_PATH, {
        state: { email: values.email.toLowerCase() },
      });
    } catch {
      setErrorMsg(
        controller.signal.aborted
          ? "The server took too long to respond. Your account may already exist, so try signing in before you sign up again."
          : "Couldn't reach the server. Check your connection and try again.",
      );
    } finally {
      clearTimeout(timeout);
      setIsSubmitting(false);
    }
  };

  const canSubmit = isFilled && !isSubmitting;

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
            Create Account
          </h1>
          <p className="text-[14px] font-normal text-[#2C3E50] md:text-[16px]">
            Let's get you started
          </p>
        </div>

        {/* Card: always right under the header */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-4 flex w-full flex-col rounded-lg border border-[#D9D9D9] bg-white px-4 py-6 min-[360px]:px-6 sm:p-8 lg:p-10"
        >
          {/* Fields: one column on phones and tablets, two on large screens */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-x-6 lg:gap-y-5">
            {fields.map((field) => {
              const isPasswordField =
                field.name === "password" || field.name === "confirmPassword";
              const isVisible =
                field.name === "password" ? showPassword : showConfirmPassword;
              const hasError =
                (field.name === "email" && showEmailError) ||
                (field.name === "confirmPassword" && showMismatch);
              const inputId = `signup-${field.name}`;

              return (
                <div
                  key={field.name}
                  className={`min-w-0 ${
                    field.name === "fullName" ? "lg:col-span-2" : ""
                  }`}
                >
                  <label
                    htmlFor={inputId}
                    className="mb-2 block text-[14px] font-medium text-[#1E1E1E]"
                  >
                    {field.label}
                  </label>
                  <div className="relative">
                    <input
                      id={inputId}
                      name={field.name}
                      type={isPasswordField && isVisible ? "text" : field.type}
                      inputMode={field.name === "phone" ? "numeric" : undefined}
                      autoComplete={field.autoComplete}
                      autoCapitalize={
                        field.name === "fullName" ? "words" : "none"
                      }
                      spellCheck={false}
                      placeholder={field.placeholder}
                      value={values[field.name]}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      onBlur={
                        field.name === "email"
                          ? () => setEmailTouched(true)
                          : undefined
                      }
                      aria-invalid={hasError}
                      className={`h-11 w-full min-w-0 rounded-md border px-4 text-[16px] font-normal text-[#1A2B4C] placeholder:text-[#B3B3B3] focus:outline-none ${
                        hasError
                          ? "border-[#E74C3C]"
                          : "border-[#D9D9D9] focus:border-[#1A2B4C]"
                      } ${isPasswordField ? "pr-11" : ""}`}
                    />
                    {isPasswordField && (
                      <button
                        type="button"
                        onClick={() =>
                          field.name === "password"
                            ? setShowPassword((prev) => !prev)
                            : setShowConfirmPassword((prev) => !prev)
                        }
                        aria-label={
                          isVisible ? "Hide password" : "Show password"
                        }
                        className="absolute top-0 right-0 flex h-11 w-11 cursor-pointer items-center justify-center text-[#7F8C8D]"
                      >
                        {isVisible ? (
                          <BsEyeFill className="h-5 w-5" />
                        ) : (
                          <BsEyeSlashFill className="h-5 w-5" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Email error */}
                  {field.name === "email" && showEmailError && (
                    <p className="mt-2 text-[12px] font-normal break-words text-[#E74C3C]">
                      Enter a valid email address, like you@example.com
                    </p>
                  )}

                  {/* Password rules checklist */}
                  {field.name === "password" && (
                    <ul className="mt-2 flex flex-col gap-0.5">
                      {passwordRules.map((rule) => {
                        const met = rule.test(values.password);
                        return (
                          <li
                            key={rule.label}
                            className={`text-[12px] font-normal ${
                              met ? "text-[#27AE60]" : "text-[#7F8C8D]"
                            }`}
                          >
                            {met ? "✓" : "•"} {rule.label}
                          </li>
                        );
                      })}
                      <li className="text-[12px] font-normal text-[#7F8C8D]">
                        • No spaces allowed
                      </li>
                    </ul>
                  )}

                  {/* Mismatch error */}
                  {field.name === "confirmPassword" && showMismatch && (
                    <p className="mt-2 text-[12px] font-normal text-[#E74C3C]">
                      Passwords do not match
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Actions stay a comfortable width on wide screens */}
          <div className="mx-auto w-full max-w-sm">
            {/* Terms checkbox */}
            <label className="mt-5 flex cursor-pointer items-start gap-2 text-[14px] font-normal text-[#1E1E1E]">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => {
                  setAgreed(e.target.checked);
                  setErrorMsg("");
                }}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#1A2B4C]"
              />
              I agree to the terms &amp; conditions and the privacy policy
            </label>

            {/* Create Account button */}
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
              {isSubmitting ? "Creating account..." : "Create Account"}
            </button>

            {/* Form or server error (missing terms, email already used, no connection...) */}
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
            <button
              type="button"
              onClick={continueWithGoogle}
              className="mt-4 mb-4 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#1A2B4C] bg-white px-3 py-2 text-[16px] font-semibold text-[#1A2B4C]"
            >
              <FcGoogle className="h-6 w-6 shrink-0" />
              Continue with Google
            </button>

            {/* Bottom link */}
            <p className="mt-2 text-center text-[16px] font-semibold text-[#1A2B4C]">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="cursor-pointer font-semibold whitespace-nowrap"
              >
                Sign In
              </button>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SignUp;
