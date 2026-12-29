// The signed-in user, shared by the Home and Account pages.
// Works the same for Google and email sign-ins.

// Where the profile is kept in the browser (the sign up page writes it too)
export const USER_KEY = "kolocart_user";

export const API_BASE =
  import.meta.env.VITE_API_URL?.trim() ||
  "https://kolocart-backend.onrender.com";

const ME_URL = new URL("/api/v1/auth/me", API_BASE).href;

export type User = {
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

// Google accounts and email accounts may name these fields differently
type ServerUser = {
  fullName?: string;
  name?: string;
  displayName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  number?: string;
  phone?: string;
};

export const loadUser = (): User => {
  try {
    return {
      ...emptyUser,
      ...JSON.parse(localStorage.getItem(USER_KEY) ?? "{}"),
    };
  } catch {
    return emptyUser;
  }
};

const getName = (me: ServerUser) =>
  (
    me.fullName ||
    me.name ||
    me.displayName ||
    [me.firstName, me.lastName].filter(Boolean).join(" ")
  ).trim();

// Asks the server who is signed in and saves the answer in the browser.
// Returns null if nobody is signed in. Throws if the server can't be reached.
export const fetchCurrentUser = async (
  signal?: AbortSignal,
): Promise<User | null> => {
  const res = await fetch(ME_URL, {
    credentials: "include", // sends the session cookie
    signal,
  });
  if (res.status === 401) return null;

  const body = await res.json();
  const me: ServerUser | undefined = body?.data?.user ?? body?.user;
  if (!res.ok || !me?.email) throw new Error("Bad response");

  // Photo and address live only in this browser, so keep them,
  // but never show them to a different account
  const saved = loadUser();
  const sameAccount = saved.email.toLowerCase() === me.email.toLowerCase();
  const user: User = {
    ...(sameAccount ? saved : emptyUser),
    fullName: getName(me),
    email: me.email,
    phone: me.number ?? me.phone ?? "",
  };

  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // storage unavailable: still show the details
  }
  return user;
};
