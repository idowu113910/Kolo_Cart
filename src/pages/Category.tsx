import { useEffect, useState } from "react";
import type { FC } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  IoArrowBackOutline,
  IoChevronForward,
  IoCloseCircle,
  IoSearchOutline,
} from "react-icons/io5";
import { AiOutlineSearch } from "react-icons/ai";
import { FaShoppingCart } from "react-icons/fa";
import { FaMinus, FaPlus } from "react-icons/fa6";
import fruits from "../assets/Search Tab 2.svg";
import protein from "../assets/Search Tab.svg";
import snacks from "../assets/Search Tab 3.svg";
import beverages from "../assets/Search Tab 4.svg";
import grains from "../assets/Search Tab 5.svg";
import bakery from "../assets/Search Tab 6.svg";
import drinks from "../assets/Search Tab 7.svg";
import fresh from "../assets/Search Tab 8.svg";
import click from "../assets/vegetables.svg";
import waffles from "../assets/waffles.svg";
import juice from "../assets/juice.svg";
import okro from "../assets/okro.svg";
import saint from "../assets/juice 2.svg";
import cucumber from "../assets/cucumber.svg";
import curry from "../assets/curry.svg";
import hot from "../assets/fresh hotdog.svg";
import juicee from "../assets/dried okro.svg";
import big from "../assets/big cucumber.svg";
import veggiess from "../assets/veggies.png";
import grainss from "../assets/grains.png";
import fruitss from "../assets/fruits.png";
import beveragess from "../assets/beverages.png";
import plus from "../assets/plus.svg";
import { addToCart } from "./Cart";

/* ================================== DATA ================================== */

interface Category {
  id: string;
  name: string;
  image: string;
}

const categories: Category[] = [
  { id: "fruits-vegetables", name: "Fruits & Vegetables", image: fruits },
  { id: "protein-dairy", name: "Protein & Dairy", image: protein },
  { id: "snacks", name: "Snacks", image: snacks },
  { id: "beverages", name: "Beverages", image: beverages },
  { id: "grains-pasta", name: "Grains and Pasta", image: grains },
  { id: "bakery", name: "Bakery", image: bakery },
  { id: "drinks", name: "Drinks", image: drinks },
  { id: "fresh-produce", name: "Fresh Produce", image: fresh },
];

// [name, price, image, uploaded]. Swap in each product's own image here.
type Row = [string, string, string, string?];

const toProducts = (rows: Row[]) =>
  rows.map(([name, price, image, uploaded = "55m ago"], i) => ({
    id: i + 1,
    name,
    price,
    image,
    uploaded,
  }));

const products = toProducts([
  ["Fresh Tomatoes (1kg)", "N1,450.07", waffles],
  ["Fresh Okro (1kg)", "N550.00", juice, "51m ago"],
  ["Dried Okro (1kg)", "N400.02", okro],
  ["Saint Leave (1kg)", "N1,450.07", saint],
  ["Cucumber (1kg)", "N700.00", cucumber],
  ["Curry Leave (1kg)", "N200.00", curry],
  ["Grapes 1pk (500g)", "N5,998.02", juice],
  ["Sweet Bananas (1 Bunch)", "N1,200.00", okro, "15m ago"],
]);

const optionProducts = toProducts([
  ["Fresh Tomatoes (1kg)", "N1,450.07", hot],
  ["Dried Okro (1kg)", "N400.02", juicee],
  ["Cucumber  (1kg)", "N1,450.07", big],
  ["Dried Okro (1kg)", "N1,450.07", hot],
  ["Cucumber  (1kg)", "N1,450.07", juicee],
  ["Fresh Tomatoes (1kg)", "N1,450.07", hot],
  ["Dried Okro (1kg)", "N1,450.07", juicee],
  ["Cucumber  (1kg)", "N1,450.07", hot],
]);

const homeCategories = [
  { id: 1, label: "Beans", image: grainss },
  { id: 2, label: "Fruits", image: fruitss },
  { id: 3, label: "Veggies", image: veggiess },
  { id: 4, label: "Drinks", image: beveragess },
];

// One width for every screen: phone, tablet, desktop
const CONTAINER = "mx-auto w-full max-w-md md:max-w-3xl lg:max-w-5xl";
const GRID =
  "mt-6 grid grid-cols-2 gap-2 min-[360px]:gap-3 md:grid-cols-3 lg:grid-cols-4";
const SEARCH_INPUT =
  "h-11 w-full min-w-0 rounded-full bg-[#F3EDF7] pr-4 pl-11 text-[16px] font-medium text-[#1A2B4C] outline-none placeholder:text-[#9A9AA3]";
const SEARCH_ICON =
  "pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#121212]";

const SELECTED_CATEGORY_KEY = "categoryPageSelectedId";

// True only when the browser was actually refreshed (F5 / pull-to-refresh).
// A normal visit (e.g. tapping "Category" in the footer) still starts on the list.
const isPageReload = () => {
  const entries = performance.getEntriesByType(
    "navigation",
  ) as PerformanceNavigationTiming[];
  return entries[0]?.type === "reload";
};

/* ============================= SECOND SCREEN ============================== */

type Screen = "products" | "options" | "detail";

interface View {
  screen: Screen;
  itemId: number | null;
}

// Only these cards open the detail screen
const CLICKABLE_IDS = [1, 2, 3];

// Read the view from the browser history state (survives a refresh)
const getViewFromState = (state: unknown): View => {
  const s = (state as { screen?: string; item?: number } | null) ?? {};
  if (s.screen === "detail" && s.item && CLICKABLE_IDS.includes(s.item)) {
    return { screen: "detail", itemId: s.item };
  }
  if (s.screen === "options" || s.screen === "detail") {
    return { screen: "options", itemId: null };
  }
  return { screen: "products", itemId: null };
};

const CategoryScreen: FC<{ onBack: () => void }> = ({ onBack }) => {
  const navigate = useNavigate();
  const [view, setView] = useState<View>(() =>
    getViewFromState(window.history.state),
  );
  const { screen, itemId } = view;
  const [quantity, setQuantity] = useState(1);

  // Remove any leftover ?screen=... so the URL reads plain /category
  useEffect(() => {
    if (window.location.search) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname,
      );
    }
  }, []);

  const goTo = (next: Screen, id?: number) => {
    // Already on that screen (e.g. focus and click both fire): do nothing
    const current = window.history.state;
    if (current?.screen === next && (current?.item ?? null) === (id ?? null)) {
      return;
    }
    window.history.pushState(
      { ...(current ?? {}), screen: next, item: id ?? null },
      "",
      window.location.pathname,
    );
    setView({ screen: next, itemId: id ?? null });
    window.scrollTo(0, 0);
  };

  const goBack = () => {
    if (window.history.state?.screen) window.history.back();
    else setView({ screen: "products", itemId: null });
  };

  // Keep in sync with the browser/phone back and forward buttons
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => setView(getViewFromState(e.state));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Quantity goes back to 1 whenever a different item is opened
  useEffect(() => {
    setQuantity(1);
  }, [itemId]);

  const selectedItem = optionProducts.find((p) => p.id === itemId);

  // "N1,450.07" -> 145007 (kobo, so the maths has no decimal errors)
  const unitKobo = selectedItem
    ? Math.round(parseFloat(selectedItem.price.replace(/[^0-9.]/g, "")) * 100)
    : 0;
  const totalPrice = ((unitKobo * quantity) / 100).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  // Save the item with the chosen quantity, then open the cart page
  const handleAddToCart = () => {
    if (!selectedItem) return;
    const { id, name, price, image } = selectedItem;
    addToCart({ id, name, price, image, quantity });
    navigate("/cart");
  };

  return (
    <div className="min-h-dvh w-full overflow-x-hidden bg-[#F9F9F9] px-3 pb-28 min-[360px]:px-4">
      <div className={CONTAINER}>
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-2 pt-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={screen === "products" ? onBack : goBack}
              aria-label="Go back"
              className="flex shrink-0 cursor-pointer items-center"
            >
              <IoArrowBackOutline className="h-6 w-6 text-[#121212]" />
            </button>
            <h1 className="truncate text-[16px] font-semibold text-[#2C3E50] md:text-[20px]">
              {screen === "detail" && selectedItem
                ? selectedItem.name
                : "Vegetables"}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => (screen === "products" ? goTo("options") : goBack())}
            aria-label="Open options"
            className="shrink-0 cursor-pointer"
          >
            <img src={click} alt="" className="h-6 w-6" />
          </button>
        </div>

        {screen === "products" ? (
          <>
            {/* Search pill: tapping it opens the options screen */}
            <div className="relative mt-6 md:max-w-md">
              <input
                type="text"
                readOnly
                onFocus={() => goTo("options")}
                onClick={() => goTo("options")}
                placeholder="Search fruits & vegetables"
                aria-label="Search fruits and vegetables"
                className={`cursor-pointer ${SEARCH_INPUT}`}
              />
              <AiOutlineSearch className={SEARCH_ICON} />
            </div>

            <div className={GRID}>
              {products.map((product) => (
                <div
                  key={product.id}
                  className="flex min-w-0 flex-col rounded-lg border border-[#D9D9D9] bg-white p-3 text-[#1A2B4C]"
                >
                  <img
                    src={product.image}
                    alt=""
                    className="mx-auto h-24.5 w-full object-contain md:h-32"
                  />
                  <h2 className="mt-2 truncate text-[14px] min-[380px]:text-[16px]">
                    {product.name}
                  </h2>
                  <p className="text-[13px] min-[380px]:text-[14px]">
                    {product.price}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-[11px] font-medium text-[#7F8C8D] min-[380px]:text-[12px]">
                      Uploaded {product.uploaded}
                    </p>
                    <button
                      type="button"
                      aria-label={`Add ${product.name} to cart`}
                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#E8DEF8] text-[#4A4459]"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : screen === "options" ? (
          <>
            <div className="relative mt-6 md:max-w-md">
              <input
                type="text"
                autoFocus
                placeholder="Search fruits & vegetables"
                aria-label="Search fruits and vegetables"
                className={SEARCH_INPUT}
              />
              <AiOutlineSearch className={SEARCH_ICON} />
            </div>

            {/* One column on phones, up to four on desktops */}
            <div className="mt-6 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {optionProducts.map((item) => {
                const clickable = CLICKABLE_IDS.includes(item.id);
                return (
                  <div
                    key={item.id}
                    role={clickable ? "button" : undefined}
                    tabIndex={clickable ? 0 : undefined}
                    onClick={
                      clickable ? () => goTo("detail", item.id) : undefined
                    }
                    onKeyDown={
                      clickable
                        ? (e) => e.key === "Enter" && goTo("detail", item.id)
                        : undefined
                    }
                    className={`min-w-0 rounded-lg border border-[#D9D9D9] bg-white p-4 text-[#1A2B4C] ${
                      clickable ? "cursor-pointer" : ""
                    }`}
                  >
                    <img
                      src={item.image}
                      alt=""
                      className="mx-auto h-24.5 w-full object-contain"
                    />
                    <h2 className="mt-2 wrap-break-word text-[16px]">
                      {item.name}
                    </h2>
                    <p className="text-[14px]">{item.price}</p>
                    <div className="flex items-center justify-between gap-2">
                      <p className="min-w-0 truncate text-[12px] font-medium text-[#7F8C8D]">
                        Uploaded {item.uploaded}
                      </p>
                      <button
                        type="button"
                        aria-label={`Add ${item.name} to cart`}
                        onClick={(e) => e.stopPropagation()}
                        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#E8DEF8] text-[#4A4459]"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          selectedItem && (
            /* Detail: stacked on phones, image beside details from tablets up */
            <div className="mt-6 px-2 md:grid md:grid-cols-2 md:items-start md:gap-8">
              <img
                src={selectedItem.image}
                alt=""
                className="mx-auto max-h-41.75 w-full max-w-90.25 object-contain md:max-h-96 md:rounded-lg md:bg-white md:p-6"
              />

              <div className="min-w-0">
                <h2 className="mt-4 wrap-break-word text-[18px] font-semibold text-[#2C3E50] md:mt-0 md:text-[24px]">
                  {selectedItem.name}
                </h2>
                <p className="text-[16px] font-semibold text-[#1A2B4C]">
                  N{totalPrice}
                </p>
                <p className="mt-1 text-[12px] font-medium text-[#7F8C8D]">
                  Uploaded {selectedItem.uploaded}
                </p>

                <p className="mt-6 text-[16px] font-semibold text-black">
                  Product Details
                </p>
                <p className="mt-2 text-[12px] leading-relaxed font-medium text-[#2C3E50] md:text-[14px]">
                  Freshly harvested tomatoes, carefully sorted and packed to
                  keep their natural taste. Ideal for stews, sauces, salads and
                  everyday cooking.
                </p>

                <p className="mt-8 text-[12px] font-bold text-[#1A2B4C]">
                  You may also like
                </p>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {homeCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className="min-w-0 rounded-lg border border-[#D9D9D9] bg-white py-1"
                    >
                      <img
                        src={cat.image}
                        alt=""
                        className="mx-auto h-12 w-full object-contain"
                      />
                      <div className="flex items-center justify-center gap-1 px-0.5">
                        <span className="min-w-0 truncate text-[10px] font-medium text-[#2C3E50] min-[380px]:text-[11px]">
                          {cat.label}
                        </span>
                        <img src={plus} alt="" className="shrink-0" />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quantity and button share the row, wrapping if very narrow */}
                <div className="mt-10 flex flex-wrap items-center gap-3">
                  <div className="flex h-11 w-31.25 items-center justify-center gap-2.5 rounded-[10px] border border-[#1A2B4C] bg-white text-[#2C3E50]">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={quantity === 1}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="cursor-pointer p-2 disabled:opacity-40"
                    >
                      <FaMinus />
                    </button>
                    <p className="min-w-5 text-center">{quantity}</p>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => setQuantity((q) => q + 1)}
                      className="cursor-pointer p-2"
                    >
                      <FaPlus />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    aria-label={`Add ${quantity} ${selectedItem.name} to cart`}
                    className="flex h-11 min-w-44 flex-1 cursor-pointer items-center justify-center gap-3 rounded-[10px] bg-[#1A2B4C] text-[16px] font-semibold text-white active:scale-[0.98]"
                  >
                    Add To Cart
                    <FaShoppingCart className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};

/* ================================== PAGE ================================== */

const CategoryPage: FC = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const location = useLocation();
  const navigate = useNavigate();

  // Category id sent by the Home page
  const stateCategoryId = (location.state as { category?: string } | null)
    ?.category;

  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    () => {
      const fromState = categories.find((c) => c.id === stateCategoryId);
      if (fromState) return fromState;
      // Browser refresh: reopen the screen that was open before it
      if (!isPageReload()) return null;
      const savedId = sessionStorage.getItem(SELECTED_CATEGORY_KEY);
      return categories.find((c) => c.id === savedId) ?? null;
    },
  );

  // Open the category from the router state, then clear the state so a later
  // refresh doesn't reopen it by itself
  useEffect(() => {
    const match = categories.find((c) => c.id === stateCategoryId);
    if (match) {
      setSelectedCategory(match);
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stateCategoryId]);

  // Remember the open screen for a refresh; cleared when it is closed or left
  useEffect(() => {
    if (selectedCategory) {
      sessionStorage.setItem(SELECTED_CATEGORY_KEY, selectedCategory.id);
    }
    return () => sessionStorage.removeItem(SELECTED_CATEGORY_KEY);
  }, [selectedCategory]);

  if (selectedCategory) {
    return <CategoryScreen onBack={() => setSelectedCategory(null)} />;
  }

  const q = searchQuery.trim().toLowerCase();
  const visibleCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(q),
  );

  return (
    <div className="min-h-dvh w-full overflow-x-hidden bg-[#F9F9F9] pb-28 font-jakarta">
      <main className="mx-auto w-full max-w-160 px-3 pt-6 min-[360px]:px-4 lg:max-w-5xl">
        <label className="flex h-11 w-full items-center gap-3 rounded-full bg-[#F3EDF7] px-4 md:max-w-md">
          <IoSearchOutline className="h-[18px] w-[18px] shrink-0 text-[#49454F]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search supermarkets, produ......"
            aria-label="Search categories"
            className="w-full min-w-0 bg-transparent text-[16px] text-[#1A2B4C] outline-none placeholder:text-[#7F8C8D]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="flex shrink-0 cursor-pointer text-[#7F8C8D]"
            >
              <IoCloseCircle className="h-[18px] w-[18px]" />
            </button>
          )}
        </label>

        {visibleCategories.length === 0 ? (
          <p className="px-4 py-10 text-center text-[14px] wrap-break-word text-[#7F8C8D]">
            No categories found for "{searchQuery}".
          </p>
        ) : (
          <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleCategories.map((cat) => (
              <li key={cat.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    // Only "Fruits & Vegetables" opens the second screen for now
                    if (cat.id === "fruits-vegetables")
                      setSelectedCategory(cat);
                  }}
                  className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-lg border border-[#E5E5EA] bg-white px-3 py-1 text-left min-[360px]:gap-4 min-[360px]:px-4"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6E6E6]">
                    <img src={cat.image} alt="" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-[#1A2B4C] min-[360px]:text-[16px]">
                    {cat.name}
                  </span>
                  <IoChevronForward className="h-[18px] w-[18px] shrink-0 text-[#1A2B4C]" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
};

export default CategoryPage;
