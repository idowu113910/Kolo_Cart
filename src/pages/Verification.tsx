import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { IoArrowBackSharp, IoBackspaceOutline } from "react-icons/io5";

// Change this to the page users should land on after verifying
const AFTER_VERIFY_PATH = "/home";
// Change this if your sign up page uses a different path
const SIGN_UP_PATH = "/signup";

// Works whether VITE_API_URL is the server address alone or a full endpoint URL
const VERIFY_URL = new URL(
  "/api/v1/auth/verify-email",
  import.meta.env.VITE_API_URL?.trim() ||
    "https://kolocart-backend.onrender.com",
).href;

const RESEND_URL = new URL("/api/v1/auth/resend-email-otp", VERIFY_URL).href;

// What is sent to the backend. Rename "otp" here if your backend expects "code" etc.
const buildPayload = (email: string, code: string) => ({ email, otp: code });

const OTP_LENGTH = 6;
const RESEND_SECONDS = 45;
const REQUEST_TIMEOUT_MS = 90_000;
const emptyOtp = () => Array<string>(OTP_LENGTH).fill("");

// Keypad layout: digit + the small letters shown under it
const keys = [
  ["1", ""],
  ["2", "ABC"],
  ["3", "DEF"],
  ["4", "GHI"],
  ["5", "JKL"],
  ["6", "MNO"],
  ["7", "PQRS"],
  ["8", "TUV"],
  ["9", "WXYZ"],
];

const OtpVerification = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Email passed from the sign up page
  const email: string = location.state?.email ?? "";

  const [otp, setOtp] = useState<string[]>(emptyOtp);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [notice, setNotice] = useState("");
  const [isResending, setIsResending] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const busy = useRef(false); // stops the same code being sent twice

  // Without an email there is nothing to verify, so go back to sign up
  useEffect(() => {
    if (!email) navigate(SIGN_UP_PATH, { replace: true });
    else inputs.current[0]?.focus();
  }, [email, navigate]);

  // Countdown for "Resend Code"
  useEffect(() => {
    if (seconds === 0) return;
    const id = setTimeout(() => setSeconds((prev) => prev - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);

  const verify = async (code: string) => {
    if (busy.current || !email) return;
    busy.current = true;
    setIsVerifying(true);
    setErrorMsg("");
    setNotice("");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(VERIFY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload(email, code)),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || data?.success === false) {
        setErrorMsg(
          data?.message || data?.error || "That code didn't work. Try again.",
        );
        setOtp(emptyOtp());
        inputs.current[0]?.focus();
        return;
      }

      navigate(AFTER_VERIFY_PATH, { replace: true });
    } catch {
      setErrorMsg("Couldn't reach the server. Tap Verify to try again.");
    } finally {
      clearTimeout(timeout);
      busy.current = false;
      setIsVerifying(false);
    }
  };

  // Every change goes through here: save it, and verify once all boxes are full
  const updateOtp = (next: string[]) => {
    if (busy.current) return;
    setOtp(next);
    setErrorMsg("");
    if (next.every((d) => d !== "")) verify(next.join(""));
  };

  // Spreads several digits (paste or SMS/email autofill) across the boxes
  const fillAll = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!digits) return;
    updateOtp(emptyOtp().map((_, i) => digits[i] ?? ""));
    inputs.current[Math.min(digits.length, OTP_LENGTH - 1)]?.focus();
  };

  const setDigit = (index: number, digit: string) =>
    updateOtp(otp.map((d, i) => (i === index ? digit : d)));

  const handleChange = (index: number, value: string) => {
    const digits = value.replace(/\D/g, "");
    if (digits.length >= OTP_LENGTH) return fillAll(digits);
    const digit = digits.slice(-1);
    setDigit(index, digit);
    if (digit && index < OTP_LENGTH - 1) inputs.current[index + 1]?.focus();
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      e.preventDefault();
      setDigit(index - 1, "");
      inputs.current[index - 1]?.focus();
    }
  };

  // Keypad: fills the first empty box
  const handleKeypadPress = (digit: string) => {
    const index = otp.indexOf("");
    if (index === -1) return;
    setDigit(index, digit);
    inputs.current[Math.min(index + 1, OTP_LENGTH - 1)]?.focus();
  };

  // Keypad: clears the last filled box
  const handleKeypadBackspace = () => {
    const firstEmpty = otp.indexOf("");
    const index = (firstEmpty === -1 ? OTP_LENGTH : firstEmpty) - 1;
    if (index < 0) return;
    setDigit(index, "");
    inputs.current[index]?.focus();
  };

  const handleResend = async () => {
    if (seconds > 0 || busy.current || !email) return;
    busy.current = true; // no typing or second tap while the request is running
    setIsResending(true);
    setErrorMsg("");
    setNotice("");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(RESEND_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || data?.success === false) {
        setErrorMsg(
          data?.message ||
            data?.error ||
            "Couldn't resend the code. Try again.",
        );
        return;
      }

      setOtp(emptyOtp());
      setSeconds(RESEND_SECONDS);
      setNotice("A new code has been sent to your email.");
      inputs.current[0]?.focus();
    } catch {
      setErrorMsg("Couldn't reach the server. Try resending again.");
    } finally {
      clearTimeout(timeout);
      busy.current = false;
      setIsResending(false);
    }
  };

  const isComplete = otp.every((d) => d !== "");
  const keyClass =
    "h-11 rounded-md bg-white shadow-[0_1px_0_rgba(0,0,0,0.25)] flex flex-col items-center justify-center cursor-pointer active:bg-[#E6E6E6]";

  return (
    // A column: the keypad sits at the bottom without ever covering the content
    <div className="flex min-h-dvh w-full flex-col bg-[#FAFAFA]">
      <div className="mx-auto w-full max-w-md px-4 pt-6 pb-8 min-[360px]:px-6">
        <button
          type="button"
          onClick={() => navigate(SIGN_UP_PATH)}
          aria-label="Go back"
          className="-ml-2 flex h-10 w-10 cursor-pointer items-center justify-center"
        >
          <IoArrowBackSharp className="h-6 w-6 text-[#1D1B20]" />
        </button>

        <div className="mt-2 flex flex-col gap-1.25">
          <h1 className="text-[20px] font-semibold text-[#1A2B4C] md:text-[26px]">
            Verify your email
          </h1>
          <p className="text-[14px] text-[#2C3E50] md:text-[16px]">
            Enter the 6 digit code sent to
          </p>
          <p className="text-[16px] font-semibold break-all text-[#1A2B4C]">
            {email}
          </p>
        </div>

        {/* OTP boxes */}
        <div className="mx-auto mt-10 flex max-w-87.5 items-center justify-between gap-1.5 min-[360px]:gap-2">
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputs.current[index] = el;
              }}
              type="text"
              inputMode="none"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              value={digit}
              readOnly={isVerifying}
              onFocus={(e) => e.target.select()}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={(e) => {
                e.preventDefault();
                fillAll(e.clipboardData.getData("text"));
              }}
              aria-label={`Digit ${index + 1}`}
              className={`h-12 max-w-11 min-w-0 flex-1 rounded-md border bg-[#E6E6E6] text-center text-[20px] font-semibold text-[#1A2B4C] focus:border-[#1A2B4C] focus:outline-none ${
                digit ? "border-[#1A2B4C]" : "border-transparent"
              }`}
            />
          ))}
        </div>

        {isVerifying && (
          <p className="mt-4 text-center text-[14px] text-[#2C3E50]">
            Verifying...
          </p>
        )}
        {errorMsg && (
          <p
            role="alert"
            className="mt-4 text-center text-[12px] text-[#E74C3C]"
          >
            {errorMsg}
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="mt-4 text-center text-[12px] text-[#27AE60]"
          >
            {notice}
          </p>
        )}
        {/* Lets the user retry after a connection problem */}
        {isComplete && !isVerifying && !isResending && (
          <button
            type="button"
            onClick={() => verify(otp.join(""))}
            className="mx-auto mt-3 block cursor-pointer text-[16px] font-semibold text-[#1A2B4C]"
          >
            Verify
          </button>
        )}

        {/* Resend code */}
        <p className="mt-8 text-center text-[14px] font-medium text-[#1E1E1E]">
          {seconds > 0 ? (
            <>
              <span className="opacity-60">Resend Code in </span>
              <span className="text-[12px] font-semibold text-[#1A2B4C]">
                00 : {String(seconds).padStart(2, "0")}
              </span>
            </>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              className="cursor-pointer text-[16px] font-semibold text-[#1A2B4C]"
            >
              {isResending ? "Sending..." : "Resend Code"}
            </button>
          )}
        </p>
      </div>

      {/* Keypad: for touch screens. Hidden where there is a mouse and keyboard */}
      <div className="mt-auto w-full rounded-t-[20px] bg-[#D3D6DC] px-2 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] [@media(pointer:fine)]:hidden">
        <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
          {keys.map(([digit, letters]) => (
            <button
              key={digit}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleKeypadPress(digit)}
              className={keyClass}
            >
              <span className="text-[23px] leading-none font-bold text-[#1A2B4C]">
                {digit}
              </span>
              {letters && (
                <span className="mt-0.5 text-[10px] leading-none font-medium tracking-widest text-black">
                  {letters}
                </span>
              )}
            </button>
          ))}
          <div />
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleKeypadPress("0")}
            className={`${keyClass} text-[20px] font-bold text-black`}
          >
            0
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleKeypadBackspace}
            aria-label="Delete"
            className="flex h-11 cursor-pointer items-center justify-center rounded-md text-[#1E1E1E] active:bg-[#C4C8CF]"
          >
            <IoBackspaceOutline className="h-6 w-6" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default OtpVerification;
