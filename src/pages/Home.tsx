import Footer from "../components/Footer";
import crunchiesImg from "../assets/Crunchies.svg";
import koloSaving from "../assets/kolo saving.svg";
import search from "../assets/search.svg";
import loc from "../assets/location2.svg";
import grains from "../assets/grains.png";
import fruits from "../assets/fruits.png";
import veggies from "../assets/veggies.png";
import beverages from "../assets/beverages.png";
import { useLocation, useNavigate } from "react-router-dom";
import { IoArrowBackOutline } from "react-icons/io5";
import { useEffect, useState } from "react";
import ice from "../assets/ice.svg";
import green from "../assets/green.svg";
import red from "../assets/red.svg";
import cnc from "../assets/cancel.svg";
import check from "../assets/checkbox.svg";
import juice from "../assets/juice.svg";
import { FaPlus } from "react-icons/fa6";
import {
  USER_KEY,
  fetchCurrentUser,
  loadUser,
} from "../components/userSession";

// Shown when there is no saved location (user tapped "Not Now") or no name
const DEFAULT_LOCATION_NAME = "Enugu State";

// Reads the place name saved by the AllowLocation page
const getLocationName = (state: unknown): string => {
  const fromState = (state as { location?: { name?: string } } | null)?.location
    ?.name;
  if (fromState) return fromState;

  try {
    const raw = localStorage.getItem("userLocation");
    return (raw && JSON.parse(raw)?.name) || DEFAULT_LOCATION_NAME;
  } catch {
    return DEFAULT_LOCATION_NAME;
  }
};

const crunchies = [
  {
    name: "Crunchies",
    rating: "4.8 (1,240 reviews)",
    location: "Independence Layout, Enugu",
    opens: "Closes 9:00PM",
    store: "Browse Store",
    img: crunchiesImg,
  },
  {
    name: "Crunchies",
    rating: "4.8 (1,240 reviews)",
    location: "Independence Layout, Enugu",
    opens: "Closes 9:00PM",
    store: "Browse Store",
    img: crunchiesImg,
  },
];

interface StoreStat {
  id: number;
  label: string;
  value: string;
}

const storeStats: StoreStat[] = [
  { id: 1, label: "Add Products", value: "0 Added" },
  { id: 2, label: "Total Price", value: "N0.00" },
  { id: 3, label: "Order Type", value: "Click & Collect" },
];

//============================================
interface StoreProduct {
  id: number;
  name: string;
  price: string;
  uploaded: string;
  image: string;
}

const storeProducts: StoreProduct[] = [1, 2, 3].map((id) => ({
  id,
  name: "Hollandia Yogurt (500cl)",
  price: "N1,450.07",
  uploaded: "55m ago",
  image: juice,
}));

const productTabs = [
  "Recent",
  "Grains & Pasta",
  "Fruits",
  "Vegetable",
  "Beverages",
];

interface HomeCategory {
  id: number;
  label: string;
  image: string;
  // Only set for categories that open the Category page
  categoryId?: string;
}

const homeCategories: HomeCategory[] = [
  { id: 1, label: "Beans", image: grains },
  { id: 2, label: "Fruits", image: fruits },
  {
    id: 3,
    label: "Veggies",
    image: veggies,
    categoryId: "fruits-vegetables",
  },
  { id: 4, label: "Drinks", image: beverages },
];

// One width for every screen: phone, tablet, desktop
const CONTAINER = "mx-auto w-full max-w-md md:max-w-3xl lg:max-w-5xl";

//==================================================================
// After a refresh, history.state still holds the store that was open
const getStoreFromHistory = (): number | null => {
  const idx = window.history.state?.store;
  return typeof idx === "number" && idx >= 0 && idx < crunchies.length
    ? idx
    : null;
};

const Home = () => {
  const navigate = useNavigate();

  // Start from history so a refresh stays on the same screen
  const [selectedStore, setSelectedStore] = useState<number | null>(
    getStoreFromHistory,
  );
  const { state } = useLocation();
  const locationName = getLocationName(state);

  // Show the saved name straight away, then refresh it from the server
  const [fullName, setFullName] = useState(() => loadUser().fullName);

  useEffect(() => {
    const controller = new AbortController();

    fetchCurrentUser(controller.signal)
      .then((me) => {
        if (!me) localStorage.removeItem(USER_KEY); // signed out
        setFullName(me?.fullName ?? "");
      })
      .catch(() => {
        // offline or server asleep: keep showing the saved name
      });

    return () => controller.abort();
  }, []);

  const openStore = (index: number) => {
    // Keep the router's own history state, add ours on top of it,
    // and pass the current URL so the route doesn't change
    window.history.pushState(
      { ...(window.history.state ?? {}), store: index },
      "",
      window.location.href,
    );
    setSelectedStore(index);
    window.scrollTo(0, 0); // the store screen should open at the top
  };

  const closeStore = () => {
    if (window.history.state?.store !== undefined) {
      window.history.back(); // the popstate listener below updates the screen
    } else {
      setSelectedStore(null);
    }
  };

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      setSelectedStore(e.state?.store ?? null);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const store = selectedStore !== null ? crunchies[selectedStore] : null;

  /* ------------------------------ Store screen ----------------------------- */
  if (store) {
    const statusColumns = [
      [
        { icon: green, text: "Open by 7am" },
        { icon: red, text: "Closes 9 pm" },
      ],
      [
        { icon: cnc, text: "🚚 Delivery Available" },
        { icon: check, text: "📦 Click & Collect" },
      ],
    ];

    return (
      <div className="min-h-dvh w-full overflow-x-hidden bg-[#F9F9F9] pb-24">
        <div className={CONTAINER}>
          <button
            type="button"
            onClick={closeStore}
            aria-label="Go back"
            className="flex cursor-pointer items-center p-4"
          >
            <IoArrowBackOutline className="h-6 w-6 text-[#121212]" />
          </button>

          {/* Navy block: rounded on all corners once there is space around it */}
          <div className="mt-1.5 w-full rounded-t-[30px] bg-[#1A2B4C] p-5 text-white md:rounded-[30px] md:p-8">
            <div className="flex gap-3">
              <img src={ice} alt="" className="shrink-0 self-start" />
              <div className="min-w-0">
                <h1 className="wrap-break-word text-[16px] font-semibold md:text-[22px]">
                  ICECOLD BIRD Supermarket
                </h1>
                <p className="wrap-break-word text-[13px] min-[380px]:text-[14px]">
                  No 5 GRA opp. May estate enugu, Enugu State Nig.
                </p>
              </div>
            </div>

            {/* Status and totals: stacked on small screens, side by side on large */}
            <div className="mt-4 grid gap-4 lg:grid-cols-2 lg:items-end lg:gap-8">
              <div>
                <div className="flex flex-wrap justify-between gap-x-4 gap-y-3 lg:justify-start lg:gap-x-10">
                  {statusColumns.map((column, i) => (
                    <div key={i} className="min-w-0">
                      {column.map((item) => (
                        <div key={item.text} className="flex gap-2">
                          <img src={item.icon} alt="" className="shrink-0" />
                          <p className="text-[13px] font-semibold min-[380px]:text-[16px]">
                            {item.text}
                          </p>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-[13px] font-semibold min-[380px]:text-[16px]">
                  ⏱ Prices Updated 30 mins ago
                </p>
              </div>

              <div className="flex items-stretch gap-2 min-[360px]:gap-2.75">
                {storeStats.map((stat) => (
                  <div
                    key={stat.id}
                    className="flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center rounded-lg border border-[#FF8C00] bg-white p-1 text-center"
                  >
                    <p className="text-[11px] font-medium text-[#2C3E50] min-[380px]:text-[12px]">
                      {stat.label}
                    </p>
                    <p className="text-[10px] font-medium text-[#7F8C8D] md:text-[12px]">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <p className="px-4 pt-4 pb-2 text-[14px] text-[#1A2B4C]">
            Our Products
          </p>

          {/* Tabs scroll sideways instead of overflowing the screen */}
          <div className="flex gap-3 overflow-x-auto px-4 pb-1 text-[14px] whitespace-nowrap text-[#1A2B4C] [scrollbar-width:none] md:gap-6 [&::-webkit-scrollbar]:hidden">
            {productTabs.map((tab, i) => (
              <p key={tab} className={`shrink-0 ${i === 0 ? "underline" : ""}`}>
                {tab}
              </p>
            ))}
          </div>

          {/* Products: 1 column, then 2 on tablets, 3 on desktops */}
          <div className="mt-4 grid grid-cols-1 gap-3 px-3 md:grid-cols-2 lg:grid-cols-3">
            {storeProducts.map((product) => (
              <div
                key={product.id}
                className="flex min-w-0 items-center gap-3 rounded-lg border border-[#D9D9D9] bg-white p-3"
              >
                <img
                  src={product.image}
                  alt=""
                  className="h-20 w-16 shrink-0 object-contain min-[380px]:h-24 min-[380px]:w-20"
                />

                <div className="flex min-w-0 flex-1 flex-col gap-0.75">
                  <h2 className="wrap-break-word text-[14px] font-semibold text-[#2C3E50]">
                    {product.name}
                  </h2>
                  <p className="text-[14px] text-[#1A2B4C]">{product.price}</p>
                  <p className="text-[12px] font-medium text-[#7F8C8D]">
                    Uploaded {product.uploaded}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Add ${product.name}`}
                    className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl bg-[#E8DEF8] text-[#4A4459]"
                  >
                    <FaPlus />
                  </button>
                  <p className="text-[11px] font-medium whitespace-nowrap text-[#2C3E50]">
                    View Details
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* -------------------------------- Home page ------------------------------ */
  return (
    <>
      <div className="min-h-dvh w-full overflow-x-hidden bg-[#F9F9F9] p-4 pb-24 min-[360px]:p-5 min-[360px]:pb-24 md:p-8 md:pb-28">
        <div className={CONTAINER}>
          {fullName && (
            <p className="mb-3 wrap-break-word font-jakarta text-[18px] font-semibold text-[#1A2B4C] md:text-[24px]">
              Hello, {fullName}
            </p>
          )}

          {/* Location and search share a row on tablets and up */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <button
              type="button"
              onClick={() => navigate("/location")}
              className="flex min-w-0 cursor-pointer items-center gap-3 text-left"
            >
              <img src={loc} alt="" className="shrink-0" />
              <span className="min-w-0 wrap-break-word font-jakarta text-[16px] leading-tight font-semibold text-[#7F8C8D]">
                Available in <br />
                <span className="text-[#1A2B4C]">{locationName}</span>
              </span>
            </button>

            <label
              htmlFor="searchBox"
              className="flex w-full items-center rounded-full bg-[#F3EDF7] px-4 md:max-w-md"
            >
              <img src={search} alt="" className="shrink-0" />
              {/* text-[16px] stops iOS Safari from zooming in when the input is focused */}
              <input
                type="search"
                name="searchBox"
                id="searchBox"
                aria-label="Search supermarkets and products"
                placeholder="Search supermarkets, produ......"
                className="h-11 w-full min-w-0 bg-transparent font-jakarta text-[16px] text-slate-800 outline-none"
              />
            </label>
          </div>

          <div className="mt-5 flex w-full items-center justify-between gap-3 rounded-3xl bg-[#1A2B4C] p-5 text-white md:p-8">
            <div className="min-w-0">
              <p className="font-jakarta text-[16px] leading-6 font-semibold md:text-[22px]">
                Kolo Saving(Coming soon)
              </p>
              <p className="text-[13px] text-[#F9F9F9] min-[380px]:text-[16px]">
                Plan your monthly grocery and save more
              </p>
              <p className="mt-2 w-fit rounded-full bg-white px-4 py-1 text-center text-[#2ECC71]">
                Join Waitlist
              </p>
            </div>

            <img
              src={koloSaving}
              alt=""
              className="h-auto w-1/4 max-w-32 shrink-0 object-contain"
            />
          </div>

          <section className="mt-8">
            <div className="flex justify-between gap-2">
              <h2 className="text-[12px] font-bold text-[#1A2B4C] md:text-[16px]">
                Popular Supermarkets
              </h2>
              <p className="shrink-0 text-[12px] font-medium text-[#2C3E50] md:text-[14px]">
                View all
              </p>
            </div>

            {/* Cards are stacked inside on phones, image beside text on wider screens */}
            <div className="mt-2 grid grid-cols-2 gap-3 md:gap-4">
              {crunchies.map((crunch, index) => (
                <button
                  type="button"
                  key={index}
                  onClick={() => openStore(index)}
                  className="flex min-w-0 cursor-pointer flex-col justify-start rounded-3xl border border-[#D9D9D9] bg-white p-3 text-left wrap-break-word min-[400px]:p-4 md:flex-row md:items-center md:gap-4"
                >
                  <img
                    src={crunch.img}
                    alt=""
                    className="h-auto w-full md:w-2/5"
                  />
                  <span className="mt-1 block min-w-0 text-[12px] font-medium text-[#2C3E50] md:text-[13px]">
                    <span className="block text-[16px] font-normal text-[#1A2B4C]">
                      {crunch.name}
                    </span>
                    <span className="block">⭐ {crunch.rating}</span>
                    <span className="block text-[#7F8C8D]">
                      📍 {crunch.location}
                    </span>
                    <span className="block">⌚ Open . {crunch.opens}</span>
                    <span className="block">🛒 {crunch.store}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="mt-8">
            <h2 className="text-[12px] font-bold text-[#1A2B4C] md:text-[16px]">
              Categories
            </h2>
            <div className="mt-2 grid grid-cols-4 gap-2 md:gap-4">
              {homeCategories.map((cat) => {
                const content = (
                  <>
                    <img
                      src={cat.image}
                      alt=""
                      className="mx-auto h-12 w-full object-contain md:h-20"
                    />
                    <span className="block px-0.5 text-center text-[10px] leading-tight font-medium text-[#2C3E50] min-[380px]:text-[12px] md:text-[14px]">
                      {cat.label}
                    </span>
                  </>
                );

                const cardClass =
                  "w-full min-w-0 rounded-lg border border-[#D9D9D9] bg-white py-1 md:py-3";

                return cat.categoryId ? (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() =>
                      navigate("/category", {
                        state: { category: cat.categoryId },
                      })
                    }
                    aria-label={`Open ${cat.label}`}
                    className={`cursor-pointer ${cardClass}`}
                  >
                    {content}
                  </button>
                ) : (
                  <div key={cat.id} className={cardClass}>
                    {content}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default Home;
