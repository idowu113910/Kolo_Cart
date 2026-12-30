import { useEffect, useState } from "react";
import type { FC } from "react";
import type { IconType } from "react-icons";
import { useLocation, useNavigate } from "react-router-dom";
import {
  IoHome,
  IoGrid,
  IoStorefront,
  IoCart,
  IoPerson,
} from "react-icons/io5";
import { getCart, CART_UPDATED_EVENT } from "../pages/Cart"; // adjust the path if needed

interface NavItem {
  label: string;
  path: string;
  Icon: IconType;
  badge?: number;
}

const navItems: NavItem[] = [
  { label: "Home", path: "/home", Icon: IoHome, badge: 5 },
  // The design shows the red badge on the Category tab
  { label: "Category", path: "/category", Icon: IoGrid, badge: 1 },
  { label: "Orders", path: "/orders", Icon: IoStorefront },
  { label: "Cart", path: "/cart", Icon: IoCart }, // its badge comes from the saved cart
  { label: "Account", path: "/account", Icon: IoPerson },
];

const Footer: FC = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Number of items in the cart, kept in sync as the cart changes
  const [cartCount, setCartCount] = useState<number>(() => getCart().length);

  useEffect(() => {
    const syncCount = () => setCartCount(getCart().length);

    syncCount();
    window.addEventListener(CART_UPDATED_EVENT, syncCount); // changes in this tab
    window.addEventListener("storage", syncCount); // changes in another tab

    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, syncCount);
      window.removeEventListener("storage", syncCount);
    };
  }, []);

  // A tab is active on its own route and on any nested route,
  // e.g. /category/fruits-vegetables keeps "Category" highlighted.
  // "/" is treated as Home as well.
  const isActivePath = (path: string) => {
    if (path === "/home" && pathname === "/") return true;
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 bg-[#F3EDF7] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
    >
      {/* Each tab takes an equal share, so five fit even on a 280px screen */}
      <ul className="mx-auto flex w-full max-w-160 items-stretch px-1 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] min-[360px]:px-2 md:max-w-3xl md:pt-3 [@media(max-height:480px)]:pt-1 [@media(max-height:480px)]:pb-1">
        {navItems.map(({ label, path, Icon, badge }) => {
          const isActive = isActivePath(path);

          // The Cart tab uses the live count; the others keep their fixed badge
          const count = path === "/cart" ? cartCount : badge;

          return (
            <li key={label} className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => navigate(path)}
                aria-current={isActive ? "page" : undefined}
                className="flex w-full cursor-pointer flex-col items-center gap-1 font-jakarta text-[#1A2B4C] [@media(max-height:480px)]:gap-0"
              >
                <span
                  className={`relative flex h-8 w-full max-w-16 items-center justify-center rounded-full [@media(max-height:480px)]:h-6 ${
                    isActive ? "bg-[#E6DDF4]" : ""
                  }`}
                >
                  <Icon className="h-6 w-6 [@media(max-height:480px)]:h-5 [@media(max-height:480px)]:w-5" />
                  {count !== undefined && count > 0 && (
                    <span className="absolute -top-0.5 left-[54%] flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E5322D] px-1 text-[10px] leading-none font-semibold text-white">
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </span>
                <span
                  className={`max-w-full truncate text-[11px] min-[360px]:text-[12px] md:text-[14px] ${
                    isActive ? "font-bold" : "font-medium"
                  }`}
                >
                  {label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default Footer;
