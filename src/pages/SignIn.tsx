import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { IoArrowBackSharp } from "react-icons/io5";
import { BsEyeFill, BsEyeSlashFill } from "react-icons/bs";
import { FcGoogle } from "react-icons/fc";
import { FaApple } from "react-icons/fa";

// Change this to the page users should land on after signing in
const HOME_PATH = "/location";

// The declarator: add, remove or reorder fields here and the form follows.
const fields = [
  {
    name: "phone",
    label: "Phone Number",
    type: "tel",
    placeholder: "+234 ********",
  },
  {
    name: "password",
    label: "Password",
    type: "password",
    placeholder: "*********",
  },
] as const;

type FieldName = (typeof fields)[number]["name"];

const SignIn = () => {
  const navigate = useNavigate();
  const [values, setValues] = useState<Record<FieldName, string>>({
    phone: "",
    password: "",
  });
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (name: FieldName, value: string) => {
    // Phone accepts digits only (also cleans up pasted text)
    const cleaned = name === "phone" ? value.replace(/\D/g, "") : value;
    setValues((prev) => ({ ...prev, [name]: cleaned }));
  };

  const isValid = values.phone.trim() !== "" && values.password !== "";

  const handleSubmit = () => {
    if (!isValid) return;
    navigate(HOME_PATH);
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
        <div className="mt-4 flex min-h-151.25 w-full flex-col border border-[#D9D9D9] bg-white px-4 pt-8 pb-10 min-[360px]:px-6">
          {/* Fields mapped from the declarator */}
          <div className="flex flex-col gap-4">
            {fields.map((field) => (
              <div key={field.name}>
                <div className="mb-2 flex items-end justify-between">
                  <label className="text-[14px] font-medium text-[#1E1E1E]">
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
                    type={
                      field.name === "password" && showPassword
                        ? "text"
                        : field.type
                    }
                    inputMode={field.name === "phone" ? "numeric" : undefined}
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
            type="button"
            onClick={handleSubmit}
            disabled={!isValid}
            className={`mt-6 h-11 w-full rounded-md text-[14px] font-medium text-white ${
              isValid
                ? "cursor-pointer bg-[#1A2B4C]"
                : "cursor-not-allowed bg-[#1A2B4C]/60"
            }`}
          >
            Sign In
          </button>

          <p className="mt-5 text-center text-[16px] font-semibold text-[#2C3E50]">
            OR
          </p>

          {/* Social buttons */}
          <button
            type="button"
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
        </div>
      </div>
    </div>
  );
};

export default SignIn;
