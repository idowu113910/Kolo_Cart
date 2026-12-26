import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import pic from "../assets/picture.svg";
import {
  FaCamera,
  FaInfoCircle,
  FaMapMarkerAlt,
  FaPiggyBank,
  FaQuestionCircle,
  FaSignOutAlt,
} from "react-icons/fa";
import {
  IoIosArrowForward,
  IoMdClose,
  IoMdNotifications,
} from "react-icons/io";
import { CiCreditCard1, CiSettings } from "react-icons/ci";

// Route users go to after logging out
const LOGIN_PATH = "/login";
// Where the profile is kept in the browser (the sign up page writes it too)
const USER_KEY = "kolocart_user";

// Backend endpoints (same VITE_API_URL setup as the other pages)
const API_BASE =
  import.meta.env.VITE_API_URL?.trim() ||
  "https://kolocart-backend.onrender.com";
const ME_URL = new URL("/api/v1/auth/me", API_BASE).href;
const SIGN_OUT_URL = new URL("/api/v1/auth/sign-out", API_BASE).href;

type User = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  photo: string;
  notifications: boolean;
};

const emptyUser: User = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  photo: "",
  notifications: true,
};

const loadUser = (): User => {
  try {
    return {
      ...emptyUser,
      ...JSON.parse(localStorage.getItem(USER_KEY) ?? "{}"),
    };
  } catch {
    return emptyUser;
  }
};

type Panel =
  | "profile"
  | "address"
  | "payment"
  | "savings"
  | "notifications"
  | "help"
  | "about"
  | "settings"
  | "logout";

// The menu: add, remove or reorder rows here
const menu: { panel: Panel; label: string; Icon: typeof CiSettings }[] = [
  { panel: "address", label: "My Address", Icon: FaMapMarkerAlt },
  { panel: "payment", label: "Payment Method", Icon: CiCreditCard1 },
  {
    panel: "savings",
    label: "KoloCart Savings (Coming Soon)",
    Icon: FaPiggyBank,
  },
  { panel: "notifications", label: "Notification", Icon: IoMdNotifications },
  { panel: "help", label: "Help & Support", Icon: FaQuestionCircle },
  { panel: "about", label: "About KoloCart", Icon: FaInfoCircle },
  { panel: "settings", label: "Settings", Icon: CiSettings },
];

const rowClass =
  "flex w-full cursor-pointer items-center justify-between rounded-xl bg-[#F3EDF7] px-3.5 h-10 mt-4 shadow-[0_2px_6px_2px_rgba(0,0,0,0.15),0_1px_2px_0_rgba(0,0,0,0.3)] active:opacity-80";
const inputClass =
  "h-10 w-full rounded-md border border-[#D9D9D9] px-4 text-[16px] text-[#1A2B4C] focus:border-[#1A2B4C] focus:outline-none";
const buttonClass =
  "h-12 w-full cursor-pointer rounded-lg bg-[#1A2B4C] text-[16px] font-semibold text-white";

// Removes the login details kept in the browser
const clearSession = () => {
  for (const store of [localStorage, sessionStorage]) {
    ["token", "accessToken", "refreshToken", USER_KEY].forEach((key) =>
      store.removeItem(key),
    );
  }
};

// Crops the picture to a small square, so even large phone photos can be saved
const resizePhoto = (file: File, size = 256) =>
  new Promise<string>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const side = Math.min(image.width, image.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const context = canvas.getContext("2d");
      URL.revokeObjectURL(url);
      if (!context) return reject(new Error("Canvas unavailable"));
      context.fillStyle = "#FFFFFF"; // behind see-through images
      context.fillRect(0, 0, size, size);
      context.drawImage(
        image,
        (image.width - side) / 2,
        (image.height - side) / 2,
        side,
        side,
        0,
        0,
        size,
        size,
      );
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Unreadable image"));
    };
    image.src = url;
  });

const Account = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User>(loadUser);
  const [draft, setDraft] = useState<User>(user);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [error, setError] = useState("");

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [loadError, setLoadError] = useState("");

  // Load the signed-in user from the server when the page opens
  useEffect(() => {
    const controller = new AbortController();

    const loadProfile = async () => {
      try {
        const res = await fetch(ME_URL, {
          credentials: "include", // sends the session cookie
          signal: controller.signal,
        });
        if (res.status === 401) {
          clearSession();
          navigate(LOGIN_PATH, { replace: true });
          return;
        }
        const body = await res.json();
        const me = body?.data?.user;
        if (!res.ok || !me?.email) throw new Error("Bad response");

        // Photo and address live only in this browser, so keep them,
        // but never show them to a different account
        const saved = loadUser();
        const next: User = {
          ...(saved.email === me.email ? saved : emptyUser),
          fullName: me.fullName ?? "",
          email: me.email,
          phone: me.number ?? "",
        };
        setUser(next);
        localStorage.setItem(USER_KEY, JSON.stringify(next));
      } catch {
        if (!controller.signal.aborted) {
          setLoadError("Couldn't load your latest details.");
        }
      }
    };

    loadProfile();
    return () => controller.abort();
  }, [navigate]);

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
  const firstName = user.fullName.split(" ")[0] || "there";

  const open = (next: Panel) => {
    setDraft(user); // start editing from the saved details
    setError("");
    setPanel(next);
  };

  const save = (next: User) => {
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(next));
      setUser(next);
      return true;
    } catch {
      setError("Couldn't save. Try a smaller photo.");
      return false;
    }
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (save({ ...user, photo: draft.photo, address: draft.address.trim() }))
      setPanel(null);
  };

  // Reads the chosen file, then hands the resized picture to onReady
  const handlePhoto = async (
    e: ChangeEvent<HTMLInputElement>,
    onReady: (photo: string) => void,
  ) => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = ""; // lets the same file be picked again
    if (!file) return;
    setError("");
    try {
      onReady(await resizePhoto(file));
    } catch {
      setError("Couldn't use that file. Try a JPG or PNG photo.");
    }
  };

  const photoInput = (onReady: (photo: string) => void) => (
    <input
      type="file"
      accept="image/*"
      onChange={(e) => handlePhoto(e, onReady)}
      className="sr-only"
    />
  );

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setError("");
    try {
      const res = await fetch(SIGN_OUT_URL, {
        method: "POST",
        credentials: "include",
      });
      // 401 means the session has already ended
      if (!res.ok && res.status !== 401) throw new Error("Sign out failed");
      clearSession();
      navigate(LOGIN_PATH, { replace: true });
    } catch {
      setError("Couldn't log out. Check your connection and try again.");
      setIsLoggingOut(false);
    }
  };

  const field = (label: string, name: "address") => (
    <label className="flex flex-col gap-2 text-[14px] font-medium text-[#1E1E1E]">
      {label}
      <input
        type="text"
        value={draft[name]}
        onChange={(e) => {
          setDraft({ ...draft, [name]: e.target.value });
          setError("");
        }}
        className={inputClass}
      />
    </label>
  );

  const info = (text: string) => (
    <p className="text-[14px] text-[#2C3E50]">{text}</p>
  );

  const titles: Record<Panel, string> = {
    profile: "Edit Profile",
    address: "My Address",
    payment: "Payment Method",
    savings: "KoloCart Savings",
    notifications: "Notification",
    help: "Help & Support",
    about: "About KoloCart",
    settings: "Settings",
    logout: "Log out?",
  };

  const content: Record<Panel, ReactNode> = {
    profile: (
      <>
        <label className="flex cursor-pointer items-center gap-3 text-[14px] font-semibold text-[#1A2B4C]">
          <img
            src={draft.photo || pic}
            alt=""
            className="h-16 w-16 rounded-full object-cover"
          />
          Change photo
          {photoInput((photo) => setDraft((prev) => ({ ...prev, photo })))}
        </label>
        {draft.photo && (
          <button
            type="button"
            onClick={() => setDraft({ ...draft, photo: "" })}
            className="cursor-pointer self-start text-[14px] font-semibold text-[#E74C3C]"
          >
            Remove photo
          </button>
        )}
        {/* From the server. Read-only until there is an update endpoint */}
        {info(`Name: ${draft.fullName || "Not set"}`)}
        {info(`Email: ${draft.email || "Not set"}`)}
        {info(`Phone: ${draft.phone || "Not set"}`)}
        <button type="submit" className={buttonClass}>
          Save Changes
        </button>
      </>
    ),
    address: (
      <>
        {field("Delivery Address", "address")}
        <button type="submit" className={buttonClass}>
          Save Address
        </button>
      </>
    ),
    payment: info(
      "No payment method added yet. Adding cards isn't available yet.",
    ),
    savings: info("Savings is coming soon."),
    notifications: (
      <label className="flex items-center justify-between text-[14px] text-[#2C3E50]">
        Order updates and offers
        <input
          type="checkbox"
          checked={user.notifications}
          onChange={(e) => save({ ...user, notifications: e.target.checked })}
          className="h-5 w-5 accent-[#1A2B4C]"
        />
      </label>
    ),
    help: info("Support contact details will be added here."),
    about: info("KoloCart: shop and manage your orders in one place."),
    settings: (
      <button
        type="button"
        onClick={() => open("profile")}
        className={buttonClass}
      >
        Edit profile
      </button>
    ),
    logout: (
      <>
        {info("You'll need to sign in again to use your account.")}
        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className={`${buttonClass} bg-[#E74C3C]`}
        >
          {isLoggingOut ? "Logging out..." : "Log out"}
        </button>
        <button
          type="button"
          onClick={() => setPanel(null)}
          className="cursor-pointer font-semibold text-[#1A2B4C]"
        >
          Cancel
        </button>
      </>
    ),
  };

  return (
    <>
      <div className="mt-10 min-h-26.25 w-full rounded-tl-[20px] rounded-tr-[20px] bg-[#1A2B4C] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-4">
            {/* Tap the picture to change it */}
            <label className="relative shrink-0 cursor-pointer">
              <img
                src={user.photo || pic}
                alt="Profile"
                className="h-16 w-16 rounded-full object-cover"
              />
              <span className="absolute right-0 bottom-0 flex h-6 w-6 items-center justify-center rounded-full bg-[#FF8C00] text-white">
                <FaCamera className="h-3 w-3" />
              </span>
              <span className="sr-only">Change profile picture</span>
              {photoInput((photo) => save({ ...user, photo }))}
            </label>
            <div className="flex min-w-0 flex-col">
              <h6 className="truncate text-[16px] font-semibold text-white">
                {greeting}, {firstName}
              </h6>
              <p className="truncate text-[16px] font-semibold text-[#FF8C00]">
                {user.phone || "Add your phone number"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => open("profile")}
            className="cursor-pointer text-[14px] font-semibold text-white"
          >
            Edit
          </button>
        </div>
      </div>

      {loadError && (
        <p role="alert" className="mt-2 text-center text-[12px] text-[#E74C3C]">
          {loadError}
        </p>
      )}
      {error && !panel && (
        <p role="alert" className="mt-2 text-center text-[12px] text-[#E74C3C]">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-col gap-2 p-4 pb-24">
        {menu.map(({ panel: key, label, Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => open(key)}
            className={rowClass}
          >
            <span className="flex items-center gap-2 text-[16px] font-semibold text-[#2C3E50]">
              <Icon /> {label}
            </span>
            <IoIosArrowForward />
          </button>
        ))}
        <button
          type="button"
          onClick={() => open("logout")}
          className={`${rowClass} mt-8`}
        >
          <span className="flex items-center gap-2 text-[16px] font-semibold text-[#E74C3C]">
            <FaSignOutAlt /> Log out
          </span>
          <IoIosArrowForward className="text-[#E74C3C]" />
        </button>
      </div>

      {/* Bottom sheet used by every row */}
      {panel && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40"
          onClick={() => setPanel(null)}
        >
          <form
            onSubmit={handleSave}
            noValidate
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={titles[panel]}
            className="flex max-h-[85dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-[20px] bg-white p-6"
          >
            <div className="flex items-center justify-between">
              <h5 className="text-[20px] font-semibold text-[#1A2B4C]">
                {titles[panel]}
              </h5>
              <button
                type="button"
                onClick={() => setPanel(null)}
                aria-label="Close"
                className="cursor-pointer text-[#1D1B20]"
              >
                <IoMdClose className="h-6 w-6" />
              </button>
            </div>
            {content[panel]}
            {error && (
              <p
                role="alert"
                className="text-center text-[12px] text-[#E74C3C]"
              >
                {error}
              </p>
            )}
          </form>
        </div>
      )}
    </>
  );
};

export default Account;
