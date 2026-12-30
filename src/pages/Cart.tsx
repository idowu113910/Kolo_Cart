import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { IoArrowBackOutline, IoAdd } from "react-icons/io5";
import { FaPlus, FaMinus } from "react-icons/fa6";
import { FaShoppingCart } from "react-icons/fa";
import tap from "../assets/vegetables.svg";
import confirmed from "../assets/order confirm.svg";
import track from "../assets/track ice.svg";
import circle1 from "../assets/confirm order.svg";
import circle2 from "../assets/Empty.svg";

/* ========================================================================== */
/*                           CART DATA AND HELPERS                            */
/* ========================================================================== */

// The rider's phone number, in international format (+234, no leading 0).
// Later, take this from the order data instead.
const RIDER_PHONE = "+2348012345678";
// Flat delivery fee in kobo (N500.00). Change it here.
const DELIVERY_FEE_KOBO = 50000;

interface DeliveryOption {
  id: "delivery" | "collect";
  title: string;
  description: string;
  feeKobo: number;
}

// Mock "API" response: the two delivery options
const deliveryOptions: DeliveryOption[] = [
  {
    id: "delivery",
    title: "🚚 Delivery Available",
    description: "Deliver to your doorstep",
    feeKobo: DELIVERY_FEE_KOBO,
  },
  {
    id: "collect",
    title: "📦 Click & Collect",
    description: "Pick up at the supermarket",
    feeKobo: 0,
  },
];

// The address / time / payment text that changes with the chosen option
const checkoutDetails = {
  delivery: {
    addressLabel: "Delivery Address",
    addressTitle: "Home",
    addressText: "No 3 Precious road Upper meniru busstop agbani road,enugu",
    timeLabel: "Delivery Time",
    timeTitle: "As soon as possible",
    timeText: "20 - 30 mins",
    payment: "Cash on delivery",
    titleSize: "text-[18px]",
  },
  collect: {
    addressLabel: "Pickup Address",
    addressTitle: "Supermarket",
    addressText: "No 3 Precious road Upper oneday busstop agbani road,enugu",
    timeLabel: "Pickup Time",
    timeTitle: "Meet receptionist",
    timeText: "Any time before 9pm",
    payment: "Pay at the supermarket",
    titleSize: "text-[15px]",
  },
};

export interface CartItem {
  id: number;
  name: string;
  price: string; // unit price as shown, e.g. "N400.02"
  image: string;
  quantity: number;
  addedAt: number; // timestamp, used for "Added 5s ago"
}

const CART_KEY = "cartItems";

// Where the screen you were on is remembered while you visit other pages
const SCREEN_KEY = "cartScreen";
const OPTION_KEY = "cartOption";

// How long each loading state shows (milliseconds)
const CHECKOUT_LOADING_MS = 1500;
const PLACE_ORDER_LOADING_MS = 1500;
const TRACK_ORDER_LOADING_MS = 1500;

// Track Order animation timing
const TRACK_START_MS = 1000; // pause before the first line starts
const TRACK_LINE_MS = 1500; // how long each line takes to draw
const TRACK_LINES_TO_DRAW = 3;

const trackSteps = [
  { title: "Order Confirmed", time: "May 12,2026 02 : 31pm" },
  { title: "Preparing Your Order", time: "May 12,2026 02 : 36pm" },
  { title: "Out For Delivery", time: "May 12,2026 02 : 39pm" },
  { title: "Delivered", time: "" },
];

// Fired whenever the cart changes, so the footer badge can update
export const CART_UPDATED_EVENT = "cart-updated";

export const getCart = (): CartItem[] => {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveCart = (items: CartItem[]) => {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    // storage unavailable: the cart just won't persist
  }
  window.dispatchEvent(new Event(CART_UPDATED_EVENT));
};

// Used by the Category page. Adding the same product again adds to its quantity.
export const addToCart = (item: Omit<CartItem, "addedAt">) => {
  const cart = getCart();
  const existing = cart.find((c) => c.id === item.id);
  if (existing) {
    existing.quantity += item.quantity;
    existing.addedAt = Date.now();
  } else {
    cart.push({ ...item, addedAt: Date.now() });
  }
  saveCart(cart);
};

const updateQuantity = (id: number, quantity: number) => {
  saveCart(
    getCart().map((c) =>
      c.id === id ? { ...c, quantity: Math.max(1, quantity) } : c,
    ),
  );
};

// "N1,450.07" -> 145007 (kobo, so the maths has no decimal errors)
const toKobo = (price: string) =>
  Math.round(parseFloat(price.replace(/[^0-9.]/g, "")) * 100);

// 145007 -> "N1,450.07"
const formatNaira = (kobo: number) =>
  "N" +
  (kobo / 100).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// timestamp -> "Added 5s ago"
const timeAgo = (ts?: number) => {
  if (!ts) return "Added earlier";
  const s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (s < 5) return "Added just now";
  if (s < 60) return `Added ${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `Added ${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Added ${h}h ago`;
  return `Added ${Math.floor(h / 24)}d ago`;
};

/* ========================================================================== */
/*                               SMALL COMPONENTS                             */
/* ========================================================================== */

// Product / Delivery Fee / Total, used on both the cart and checkout screens
const SummaryRows = ({
  productKobo,
  deliveryKobo,
  totalKobo,
}: {
  productKobo: number;
  deliveryKobo: number;
  totalKobo: number;
}) => (
  <div className="mt-6 flex flex-col gap-3">
    {[
      { label: "Product", value: productKobo },
      { label: "Delivery Fee", value: deliveryKobo },
      { label: "Total", value: totalKobo },
    ].map((row) => (
      <div
        key={row.label}
        className="flex flex-wrap items-center justify-between gap-x-3 text-[16px] font-semibold text-[#2C3E50] min-[380px]:text-[20px]"
      >
        <p>{row.label}</p>
        <p className="whitespace-nowrap">{formatNaira(row.value)}</p>
      </div>
    ))}
  </div>
);

const LoadingDots = () => (
  <span
    className="flex items-center gap-1.5"
    role="status"
    aria-label="Loading"
  >
    {[0, 1, 2].map((i) => (
      <span
        key={i}
        className="h-2 w-2 animate-bounce rounded-full bg-white"
        style={{ animationDelay: `${i * 150}ms` }}
      />
    ))}
  </span>
);

const PAGE = "min-h-dvh w-full overflow-x-hidden p-4 pb-28";
const PANEL =
  "mt-1 flex min-h-12 w-full items-center justify-between gap-2 rounded-xl bg-[#F3EDF7] p-2 shadow-[0_2px_6px_2px_rgba(0,0,0,0.15),0_1px_2px_0_rgba(0,0,0,0.3)]";
const MAIN_BUTTON =
  "mt-6 flex h-12 w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#1A2B4C] text-[16px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50";

/* ========================================================================== */
/*                                    PAGE                                    */
/* ========================================================================== */

type Step = "cart" | "checkout" | "confirmation" | "tracking";

// What we store in the browser history so a refresh or back/forward stays put
interface HistoryState {
  cartStep?: Step;
  option?: string;
}

// Work out which screen a history entry belongs to
const getStep = (state: HistoryState | null): Step => {
  const wanted = state?.cartStep;
  if (wanted === "confirmation" || wanted === "tracking") {
    // These screens need to know what was ordered; without it, go back a step
    return state?.option ? wanted : "checkout";
  }
  return wanted === "checkout" ? "checkout" : "cart";
};

// The screen saved the last time the cart page was open
const readSavedScreen = (): HistoryState => {
  try {
    const step = sessionStorage.getItem(SCREEN_KEY);
    const option = sessionStorage.getItem(OPTION_KEY) ?? undefined;
    if (step === "checkout" || step === "confirmation" || step === "tracking") {
      return { cartStep: step, option };
    }
  } catch {
    // storage unavailable: the page just opens on the cart screen
  }
  return {};
};

// A history entry that already knows its screen wins, otherwise the saved one
const getStartState = (): HistoryState => {
  const fromHistory = window.history.state as HistoryState | null;
  const saved = readSavedScreen();
  if (fromHistory?.cartStep) {
    return {
      cartStep: fromHistory.cartStep,
      option: fromHistory.option ?? saved.option,
    };
  }
  return saved;
};

const Cart = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<CartItem[]>(getCart);
  const [step, setStep] = useState<Step>(() => getStep(getStartState()));
  const [selectedOption, setSelectedOption] = useState<string | null>(
    () => getStartState().option ?? null,
  );
  // The order total, kept on screen after the cart has been emptied
  const [orderTotalKobo, setOrderTotalKobo] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPlacing, setIsPlacing] = useState(false);
  const [isOpeningTracking, setIsOpeningTracking] = useState(false);
  const [linesDrawn, setLinesDrawn] = useState(0);
  const [isDelivered, setIsDelivered] = useState(false);
  const loadingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopLoading = () => {
    if (loadingTimer.current) {
      clearTimeout(loadingTimer.current);
      loadingTimer.current = null;
    }
    setIsLoading(false);
    setIsPlacing(false);
    setIsOpeningTracking(false);
  };

  // Adds or replaces a history entry (same URL), then shows that screen
  const openStep = (next: Step, method: "pushState" | "replaceState") => {
    window.history[method](
      {
        ...(window.history.state ?? {}),
        cartStep: next,
        ...(next !== "checkout" && { option: selectedOption }),
      },
      "",
      window.location.href,
    );
    setStep(next);
    window.scrollTo(0, 0);
  };

  const closeTracking = () => {
    if (window.history.state?.cartStep === "tracking") window.history.back();
    else setStep("confirmation");
  };

  const closeCheckout = () => {
    if (window.history.state?.cartStep === "checkout") window.history.back();
    else setStep("cart");
  };

  // Shows a loading state briefly, then runs the next action.
  // If you later call an API, replace the timeout with `await yourRequest()`.
  const runAfter = (ms: number, action: () => void) => {
    loadingTimer.current = setTimeout(() => {
      stopLoading();
      action();
    }, ms);
  };

  const handleCheckout = () => {
    if (isLoading || items.length === 0) return;
    setIsLoading(true);
    runAfter(CHECKOUT_LOADING_MS, () => openStep("checkout", "pushState"));
  };

  const handlePlaceOrder = () => {
    if (isPlacing || !selectedOption) return;
    setIsPlacing(true);
    // Replaces checkout in history, so back goes straight to the cart
    runAfter(PLACE_ORDER_LOADING_MS, () =>
      openStep("confirmation", "replaceState"),
    );
  };

  const handleTrackOrder = () => {
    if (isOpeningTracking) return;
    setIsOpeningTracking(true);
    runAfter(TRACK_ORDER_LOADING_MS, () => openStep("tracking", "pushState"));
  };

  // Clear any pending timer if the page is left
  useEffect(() => {
    return () => {
      if (loadingTimer.current) clearTimeout(loadingTimer.current);
    };
  }, []);

  // Keep in sync with the browser/phone back and forward buttons
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      stopLoading();
      const state = e.state as HistoryState | null;
      setStep(getStep(state));
      if (state?.option) setSelectedOption(state.option);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const handleQuantity = (id: number, quantity: number) => {
    updateQuantity(id, quantity);
    setItems(getCart());
  };

  const productKobo = items.reduce(
    (sum, item) => sum + toKobo(item.price) * item.quantity,
    0,
  );
  const deliveryKobo = items.length > 0 ? DELIVERY_FEE_KOBO : 0;
  const chosenOption = deliveryOptions.find((o) => o.id === selectedOption);
  const checkoutDeliveryKobo = chosenOption?.feeKobo ?? 0;
  const checkoutTotalKobo = productKobo + checkoutDeliveryKobo;
  const details =
    selectedOption === "delivery"
      ? checkoutDetails.delivery
      : checkoutDetails.collect;

  // An empty cart shows the cart screen, except for an order just delivered
  const orderDone =
    orderTotalKobo !== null && (step === "confirmation" || step === "tracking");
  const screen: Step = items.length === 0 && !orderDone ? "cart" : step;

  // Remember the screen and option for the next visit
  useEffect(() => {
    try {
      sessionStorage.setItem(SCREEN_KEY, screen);
      if (selectedOption) sessionStorage.setItem(OPTION_KEY, selectedOption);
      else sessionStorage.removeItem(OPTION_KEY);
    } catch {
      // storage unavailable
    }
  }, [screen, selectedOption]);

  // A restored screen gets its own history entry, so back goes to the cart
  useEffect(() => {
    const current = window.history.state as HistoryState | null;
    if (screen !== "cart" && current?.cartStep !== screen) {
      // Track Order sits on top of the confirmation screen, so rebuild both
      if (screen === "tracking") {
        window.history.pushState(
          {
            ...(current ?? {}),
            cartStep: "confirmation",
            option: selectedOption,
          },
          "",
          window.location.href,
        );
      }
      window.history.pushState(
        {
          ...(current ?? {}),
          cartStep: screen,
          ...(screen !== "checkout" && { option: selectedOption }),
        },
        "",
        window.location.href,
      );
    }
    // Runs once on open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When delivered: keep the total, then empty the cart
  useEffect(() => {
    if (!isDelivered) return;
    setOrderTotalKobo((prev) => prev ?? checkoutTotalKobo);
    saveCart([]);
    setItems([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDelivered]);

  // Draw the tracking lines one after the other
  useEffect(() => {
    if (screen !== "tracking") return;

    const timers = [1, 2, 3].map((drawn) =>
      setTimeout(
        () => setLinesDrawn(drawn),
        TRACK_START_MS + (drawn - 1) * TRACK_LINE_MS,
      ),
    );
    timers.push(
      setTimeout(
        () => setIsDelivered(true),
        TRACK_START_MS + TRACK_LINES_TO_DRAW * TRACK_LINE_MS,
      ),
    );

    return () => {
      timers.forEach(clearTimeout);
      setLinesDrawn(0);
      setIsDelivered(false);
    };
  }, [screen]);

  /* ------------------------------ Tracking screen --------------------------- */
  if (screen === "tracking") {
    return (
      <div className={PAGE}>
        <div className="mx-auto w-full max-w-md md:max-w-xl">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={closeTracking}
              aria-label="Back to order confirmation"
              className="flex shrink-0 cursor-pointer items-center"
            >
              <IoArrowBackOutline className="h-6 w-6 text-[#121212]" />
            </button>
            <h1 className="text-[16px] font-semibold text-black">
              Track Order
            </h1>
          </div>

          <div className="mt-5 flex w-full items-center gap-3 rounded-[20px] bg-[#1A2B4C] p-4">
            <img
              src={track}
              alt=""
              className="h-auto max-w-[35%] shrink-0 object-contain"
            />
            <div className="min-w-0 flex-1 font-semibold text-white">
              <h2 className="truncate text-[18px] min-[380px]:text-[20px]">
                KC - 704512
              </h2>
              <p className="truncate text-[14px] text-[#FF8C00] min-[380px]:text-[16px]">
                IceCold Supermarket
              </p>
              <p className="mt-2 text-[20px] font-bold wrap-break-word">
                {formatNaira(orderTotalKobo ?? checkoutTotalKobo)}
              </p>
              <div className="flex flex-wrap gap-x-8 text-[14px] font-normal">
                <p className="text-[#FF8C00]">Ongoing</p>
                <p>20 - 30 mins</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-12 px-1 py-8 min-[380px]:px-4">
            {trackSteps.map((item, i) => {
              const isLast = i === trackSteps.length - 1;
              const ticked = i === 0 || linesDrawn >= i;

              return (
                <div key={item.title} className="flex gap-4 min-[380px]:gap-6">
                  <div
                    className={`flex flex-col items-center ${isLast ? "" : "-mb-12"}`}
                  >
                    <div className="relative shrink-0">
                      <img src={i === 0 ? circle1 : circle2} alt="" />
                      {i > 0 && (
                        <img
                          src={circle1}
                          alt=""
                          className={`absolute top-0 left-0 transition-opacity duration-300 ${
                            ticked ? "opacity-100" : "opacity-0"
                          }`}
                          style={{ transitionDelay: `${TRACK_LINE_MS}ms` }}
                        />
                      )}
                    </div>
                    {!isLast && (
                      <span className="relative w-0.5 flex-1 overflow-hidden bg-[#E0E0E0]">
                        <span
                          className={`absolute inset-0 origin-top bg-[#1A2B4C] transition-transform ease-linear ${
                            linesDrawn > i ? "scale-y-100" : "scale-y-0"
                          }`}
                          style={{ transitionDuration: `${TRACK_LINE_MS}ms` }}
                        />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 text-[13px] min-[380px]:text-[14px]">
                    <h3
                      className={`text-[15px] font-semibold min-[380px]:text-[16px] ${
                        isLast ? "text-[#2C3E50]" : "text-[#27AE60]"
                      }`}
                    >
                      {item.title}
                    </h3>
                    {isLast ? (
                      <p
                        className={
                          isDelivered ? "text-[#27AE60]" : "text-[#FF8C00]"
                        }
                      >
                        {isDelivered
                          ? "Successfully delivered. Thank you"
                          : "Pending"}
                      </p>
                    ) : (
                      <p className="text-[#7F8C8D]">{item.time}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <a
            href={`tel:${RIDER_PHONE}`}
            aria-label="Call rider"
            className="mx-auto flex h-11 w-full max-w-95 items-center justify-center gap-6 rounded-[10px] bg-[#1A2B4C] text-[16px] font-semibold text-white"
          >
            Call Rider
            <FaShoppingCart />
          </a>
        </div>
      </div>
    );
  }

  /* ---------------------------- Confirmation screen ------------------------- */
  if (screen === "confirmation") {
    return (
      <div className="flex min-h-dvh w-full flex-col items-center px-4 pt-8 pb-28 text-center">
        {isOpeningTracking && (
          <div className="fixed inset-0 z-100 flex items-center justify-center bg-white">
            <div
              role="status"
              aria-label="Loading"
              className="h-12 w-12 animate-spin rounded-full border-4 border-[#2F80ED]/20 border-t-[#2F80ED]"
            />
          </div>
        )}

        {/* my-auto centres the content and still scrolls on short screens */}
        <div className="my-auto flex w-full max-w-md flex-col items-center">
          <img src={confirmed} alt="" className="h-auto max-w-full" />
          <h1 className="text-[24px] font-bold text-[#2C3E50] min-[360px]:text-[28px]">
            Order Confirmed!
          </h1>
          <p className="text-[14px] text-black">
            Thank you for shopping with KoloCart
          </p>
          <p className="max-w-72 text-[14px] text-black">
            We’ve received your order and it will be on the way soon
          </p>

          <div className="mt-12 grid w-full grid-cols-2 gap-4 text-left">
            {[
              ["Order Number", "KC-784652"],
              ["Estimated Time", "20 - 30 mins"],
            ].map(([label, value]) => (
              <div key={label} className="mx-auto">
                <h2 className="text-[14px] text-[#7F8C8D]">{label}</h2>
                <p className="text-[16px] font-semibold text-[#2C3E50]">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleTrackOrder}
            disabled={isOpeningTracking}
            aria-busy={isOpeningTracking}
            className={`max-w-90.25 ${MAIN_BUTTON}`}
          >
            Track Order
          </button>
          <p className="mt-6 text-[16px] font-semibold text-[#7F8C8D]">
            Continue Shopping
          </p>
        </div>
      </div>
    );
  }

  /* ------------------------------ Checkout screen --------------------------- */
  if (screen === "checkout") {
    return (
      <div className={PAGE}>
        <div className="mx-auto w-full max-w-md md:max-w-2xl lg:max-w-5xl">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={closeCheckout}
              aria-label="Back to cart"
              className="flex shrink-0 cursor-pointer items-center"
            >
              <IoArrowBackOutline className="h-6 w-6 text-[#121212]" />
            </button>
            <h1 className="text-[16px] font-semibold text-black">Checkout</h1>
          </div>

          {/* Large screens: choices on the left, summary on the right */}
          <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-10">
            <div className="min-w-0">
              <div className="mt-6 flex flex-col gap-4 md:grid md:grid-cols-2 lg:flex">
                {deliveryOptions.map((option) => {
                  const isSelected = selectedOption === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setSelectedOption(option.id)}
                      disabled={isPlacing}
                      aria-pressed={isSelected}
                      className={`w-full cursor-pointer rounded-[10px] border border-black bg-[#F3EDF7] px-4 py-2 text-left ${
                        isSelected ? "ring-2 ring-[#2F80ED]" : ""
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#2C3E50] p-0.5"
                        >
                          <span
                            className={`h-full w-full rounded-full ${
                              isSelected ? "bg-[#2C3E50]" : ""
                            }`}
                          />
                        </span>
                        <span className="min-w-0 text-[16px] font-semibold text-[#2C3E50]">
                          {option.title}
                        </span>
                      </span>
                      <span className="block text-[14px] text-[#2C3E50]">
                        {option.description}
                      </span>
                    </button>
                  );
                })}
              </div>

              {[
                {
                  label: details.addressLabel,
                  title: details.addressTitle,
                  text: details.addressText,
                },
                {
                  label: details.timeLabel,
                  title: details.timeTitle,
                  text: details.timeText,
                },
                {
                  label: "Payment Method",
                  title: "",
                  text: details.payment,
                },
              ].map((row) => (
                <div key={row.label}>
                  <h2 className="mt-4 text-[12px] font-medium text-black">
                    {row.label}
                  </h2>
                  <div className={PANEL}>
                    <div className="min-w-0 flex-1">
                      {row.title && (
                        <h3
                          className={`font-semibold text-[#2C3E50] ${details.titleSize}`}
                        >
                          {row.title}
                        </h3>
                      )}
                      <p className="text-[12px] font-medium text-[#7F8C8D]">
                        {row.text}
                      </p>
                    </div>
                    <p className="shrink-0 text-[12px] font-medium text-[#7F8C8D]">
                      Change
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="min-w-0">
              <h2 className="mt-6 text-[22px] font-bold text-[#2C3E50]">
                Order Summary
              </h2>
              <SummaryRows
                productKobo={productKobo}
                deliveryKobo={checkoutDeliveryKobo}
                totalKobo={checkoutTotalKobo}
              />
              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={!selectedOption || isPlacing}
                aria-busy={isPlacing}
                className={MAIN_BUTTON}
              >
                {isPlacing ? <LoadingDots /> : "Place Order"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* -------------------------------- Cart screen ----------------------------- */
  return (
    <div className={PAGE}>
      <div className="mx-auto w-full max-w-md md:max-w-2xl lg:max-w-5xl">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              className="flex shrink-0 cursor-pointer items-center"
            >
              <IoArrowBackOutline className="h-6 w-6 text-[#121212]" />
            </button>
            <h1 className="truncate font-semibold">My Cart ({items.length})</h1>
          </div>
          <img src={tap} alt="" className="h-9 w-9 shrink-0" />
        </div>

        {items.length === 0 && (
          <p className="mt-16 text-center text-[14px] text-[#7F8C8D]">
            Your cart is empty.
          </p>
        )}

        {/* Large screens: items on the left, summary on the right */}
        <div
          className={
            items.length > 0
              ? "lg:grid lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-10"
              : ""
          }
        >
          <div className="min-w-0">
            {items.map((item) => (
              <div
                key={item.id}
                className="mt-6 w-full rounded-[5px] border-2 border-[#F3EDF7] p-2.5"
              >
                <div className="flex gap-2.5">
                  <img
                    src={item.image}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[14px] font-semibold wrap-break-word text-[#2C3E50] min-[380px]:text-[16px]">
                      {item.name}
                    </h2>
                    <p className="text-[14px] wrap-break-word text-[#1A2B4C]">
                      {formatNaira(toKobo(item.price) * item.quantity)}
                    </p>
                    <p className="text-[12px] font-medium text-[#7F8C8D]">
                      {timeAgo(item.addedAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-center">
                    <button
                      type="button"
                      aria-label={`View ${item.name}`}
                      className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl bg-[#E8DEF8]"
                    >
                      <IoAdd className="h-6 w-6 text-[#4A4459]" />
                    </button>
                    <p className="text-[11px] font-medium whitespace-nowrap text-[#2C3E50]">
                      View details
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="flex gap-0.5 text-[#2C3E50] min-[380px]:ml-16.5">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={item.quantity === 1}
                      onClick={() => handleQuantity(item.id, item.quantity - 1)}
                      className="flex h-8 w-9 cursor-pointer items-center justify-center rounded-[5px] border border-[#7F8C8D] disabled:opacity-40"
                    >
                      <FaMinus className="h-3 w-3" />
                    </button>
                    <div className="flex h-8 min-w-12 items-center justify-center rounded-[5px] border border-[#7F8C8D] px-1 text-[20px] font-semibold">
                      {item.quantity}
                    </div>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => handleQuantity(item.id, item.quantity + 1)}
                      className="flex h-8 w-9 cursor-pointer items-center justify-center rounded-[5px] border border-[#7F8C8D]"
                    >
                      <FaPlus className="h-3 w-3" />
                    </button>
                  </div>
                  <img
                    src={tap}
                    alt=""
                    className="h-7 w-7 shrink-0 object-contain"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="min-w-0">
            <SummaryRows
              productKobo={productKobo}
              deliveryKobo={deliveryKobo}
              totalKobo={productKobo + deliveryKobo}
            />
            <button
              type="button"
              onClick={handleCheckout}
              disabled={items.length === 0 || isLoading}
              aria-busy={isLoading}
              className={MAIN_BUTTON}
            >
              {isLoading ? <LoadingDots /> : "Check Out"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
