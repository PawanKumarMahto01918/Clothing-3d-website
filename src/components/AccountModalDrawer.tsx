import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { CATALOG_PRODUCTS, type CatalogProduct } from "../config/catalog";
import { HERO_PRODUCTS, HOODIE_COLORWAYS, formatInr } from "../config/hoodies";
import type { CartItem } from "./UrbanxOverlays";
import { SmoothImage } from "./SmoothImage";
import { SILKY_EASE, TACTILE_SPRING } from "../utils/motion";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  joinedAt: string;
}

export interface PlacedOrder {
  id: string;
  placedAt: string;
  status: string;
  total: number;
  items: CartItem[];
  shippingAddress?: string;
  paymentMethodLabel?: string;
  deliveryMethodLabel?: string;
  estimatedDelivery?: string;
  discount?: number;
}

interface SavedAddress {
  id: string;
  label: "Home" | "Work";
  street: string;
  city: string;
  pinCode: string;
  isDefault: boolean;
}

const ACCOUNTS_DB_KEY = "pehnawa_registered_users_v1";
const ADDRESSES_KEY = "pehnawa_saved_addresses_v2";

const PROMO_CODES = [
  {
    code: "PEHNAWA15",
    title: "Extra 15% Off 2+ Items",
    detail: "Valid across Nike, Adidas, Puma, Zara, Levi's & Indian wear.",
  },
  {
    code: "SPORT30",
    title: "Flat 30% Off Athletic Drops",
    detail: "Applicable on sneakers, track jackets, hoodies & activewear.",
  },
  {
    code: "FESTIVE25",
    title: "Up to 25% Off Festive Edit",
    detail: "Applicable on Manyavar & Fabindia sarees, kurtis & sherwanis.",
  },
];

export type DrawerSection =
  | "menu"
  | "orders"
  | "wishlist"
  | "profile"
  | "addresses"
  | "offers";

interface AccountModalDrawerProps {
  isOpen: boolean;
  initialSection?: DrawerSection;
  user: AuthUser | null;
  orders: PlacedOrder[];
  wishlistIds: string[];
  cartCount: number;
  onClose: () => void;
  onLoginSuccess: (user: AuthUser) => void;
  onUpdateUser: (user: AuthUser) => void;
  onLogout: () => void;
  onOpenCart: () => void;
  onSelectHeroProduct: (productIndex: number) => void;
  onSelectColorway: (index: number) => void;
  onSelectCatalogProduct: (product: CatalogProduct) => void;
  onToggleWishlist: (productId: string) => void;
}

export const AccountModalDrawer: React.FC<AccountModalDrawerProps> = ({
  isOpen,
  initialSection = "menu",
  user,
  orders,
  wishlistIds,
  cartCount,
  onClose,
  onLoginSuccess,
  onUpdateUser,
  onLogout,
  onOpenCart,
  onSelectHeroProduct,
  onSelectColorway,
  onSelectCatalogProduct,
  onToggleWishlist,
}) => {
  // Mobile-number-only Sign In state (when user === null)
  const [mobileDigits, setMobileDigits] = useState("");
  const [authError, setAuthError] = useState("");

  // Logged-in account drawer state
  const [section, setSection] = useState<DrawerSection>("menu");
  const [editName, setEditName] = useState(user?.name || "");
  const [editEmail, setEditEmail] = useState(user?.email || "");
  const [editPhone, setEditPhone] = useState(user?.phone || "");
  const [profileSaved, setProfileSaved] = useState(false);

  const [addresses, setAddresses] = useState<SavedAddress[]>(() => {
    try {
      const raw = window.localStorage.getItem(ADDRESSES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback
    }
    return [];
  });
  const [addingAddress, setAddingAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState<"Home" | "Work">("Home");
  const [addrStreet, setAddrStreet] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrPin, setAddrPin] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSection(initialSection);
      setAuthError("");
      setAddingAddress(false);
    }
  }, [isOpen, initialSection]);

  useEffect(() => {
    if (user) {
      setEditName(user.name);
      setEditEmail(user.email);
      setEditPhone(user.phone || "");
    }
  }, [user]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ADDRESSES_KEY, JSON.stringify(addresses));
    } catch {
      // Ignore storage quota errors
    }
  }, [addresses]);

  const formattedMobileInput =
    mobileDigits.length > 5
      ? `${mobileDigits.slice(0, 5)} ${mobileDigits.slice(5)}`
      : mobileDigits;

  const handleMobileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/\D/g, "").slice(0, 10);
    setMobileDigits(cleaned);
    if (authError) setAuthError("");
  };

  const handleMobileLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mobileDigits.length !== 10) {
      setAuthError("Enter a valid 10-digit mobile number.");
      return;
    }

    const formattedPhone = `+91 ${mobileDigits.slice(0, 5)} ${mobileDigits.slice(5)}`;
    const storageKey = `phone:${mobileDigits}`;

    let db: Record<string, AuthUser> = {};
    try {
      const raw = window.localStorage.getItem(ACCOUNTS_DB_KEY);
      if (raw) db = JSON.parse(raw);
    } catch {
      db = {};
    }

    const existing = db[storageKey];
    const nextUser: AuthUser = {
      id: existing?.id || `usr-${Date.now()}`,
      name: existing?.name || "Member",
      email: existing?.email || "",
      phone: formattedPhone,
      joinedAt:
        existing?.joinedAt ||
        new Date().toLocaleDateString("en-IN", {
          month: "short",
          year: "numeric",
        }),
    };

    db[storageKey] = nextUser;
    try {
      window.localStorage.setItem(ACCOUNTS_DB_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota errors
    }

    setAuthError("");
    setMobileDigits("");
    onLoginSuccess(nextUser);
    onClose();
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const updated: AuthUser = {
      ...user,
      name: editName.trim() || user.name,
      email: editEmail.trim() || user.email,
      phone: editPhone.trim(),
    };
    onUpdateUser(updated);
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 1800);
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrStreet.trim() || !addrCity.trim()) return;
    const created: SavedAddress = {
      id: `addr-${Date.now()}`,
      label: addrLabel,
      street: addrStreet.trim(),
      city: addrCity.trim(),
      pinCode: addrPin.trim(),
      isDefault: addresses.length === 0,
    };
    setAddresses((prev) => [...prev, created]);
    setAddrStreet("");
    setAddrCity("");
    setAddrPin("");
    setAddingAddress(false);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1600);
  };

  const initials = (user?.name || "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  const savedCatalogProducts = wishlistIds
    .map((id) => CATALOG_PRODUCTS.find((p) => p.id === id))
    .filter((p): p is CatalogProduct => Boolean(p));

  const savedHeroProducts = wishlistIds
    .map((id) => HERO_PRODUCTS.find((p) => p.id === id))
    .filter((p): p is (typeof HERO_PRODUCTS)[number] => Boolean(p));

  return (
    <AnimatePresence>
      {isOpen && !user && (
        /* ============================================================== */
        /* NOT LOGGED IN: HERO OBSIDIAN + STOREFRONT ALABASTER MOBILE LOGIN */
        /* ============================================================== */
        <motion.div
          key="overlay-auth-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Sign in with mobile number"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: SILKY_EASE }}
          className="fixed inset-0 z-[65] flex items-center justify-center bg-black/68 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: SILKY_EASE }}
            className="w-full max-w-[400px] overflow-hidden rounded-2xl border border-white/12 bg-[#faf9f6] text-[#111216] shadow-[0_32px_90px_rgba(0,0,0,0.55)]"
          >
            {/* Top Hero-Matched Obsidian Studio Header */}
            <div
              className="relative overflow-hidden px-6 pt-6 pb-7 text-white sm:px-7"
              style={{
                backgroundColor: "#101116",
                backgroundImage:
                  "radial-gradient(circle at 86% 6%, rgba(240, 95, 22, 0.28) 0%, rgba(240, 95, 22, 0.06) 36%, transparent 64%)",
              }}
            >
              <div className="flex items-center justify-between gap-4">
                <span className="font-display text-[11px] tracking-[0.16em] text-white/75 uppercase">
                  PEHNAWA COLLECTIONS
                </span>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.92 }}
                  transition={TACTILE_SPRING}
                  onClick={onClose}
                  aria-label="Close sign in dialog"
                  className="ux-focus flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white/85 transition-colors hover:bg-white hover:text-[#111216]"
                >
                  <X className="h-4 w-4" />
                </motion.button>
              </div>

              <h2 className="font-display mt-5 text-[28px] leading-none font-normal tracking-tight text-white">
                Sign In
              </h2>
              <p className="mt-2 text-xs text-white/62">
                Continue with your mobile number
              </p>
            </div>

            {/* Bottom Storefront-Matched Warm Alabaster Form — Mobile Number + Single CTA */}
            <form
              onSubmit={handleMobileLoginSubmit}
              className="space-y-5 bg-[#faf9f6] p-6 sm:p-7"
            >
              <div>
                <label
                  htmlFor="pehnawa-mobile-input"
                  className="block text-xs font-medium text-[#585b63]"
                >
                  Mobile Number
                </label>
                <div className="mt-2 flex h-12 items-center overflow-hidden rounded-xl border border-black/14 bg-white transition-colors focus-within:border-[#111216]">
                  <span className="tabular-nums flex h-full shrink-0 items-center border-r border-black/10 px-3.5 text-sm font-semibold text-[#111216]">
                    +91
                  </span>
                  <input
                    id="pehnawa-mobile-input"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    autoFocus
                    value={formattedMobileInput}
                    onChange={handleMobileInputChange}
                    placeholder="98201 44210"
                    className="tabular-nums h-full w-full bg-transparent px-3.5 text-sm font-medium tracking-[0.04em] text-[#111216] outline-none placeholder:text-[#9b9ea8]"
                  />
                </div>
                {authError && (
                  <p
                    role="alert"
                    className="mt-2 text-xs font-medium text-[#d9480f]"
                  >
                    {authError}
                  </p>
                )}
              </div>

              <motion.button
                type="submit"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.97 }}
                transition={TACTILE_SPRING}
                className="ux-focus flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#f05f16] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#ff7226]"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            </form>
          </motion.div>
        </motion.div>
      )}

      {isOpen && user && (
        /* ============================================================== */
        /* LOGGED IN: FULL USER ACCOUNT SLIDE-OVER DRAWER                 */
        /* ============================================================== */
        <motion.div
          key="overlay-account-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="My Account"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: SILKY_EASE }}
          className="fixed inset-0 z-[60] flex justify-end bg-black/55 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.28, ease: SILKY_EASE }}
            className="flex h-full w-full max-w-[440px] flex-col bg-[#f8f7f4] text-[#111216] shadow-2xl"
          >
            {/* Top Drawer Header */}
            <div className="flex items-center justify-between border-b border-black/10 bg-white px-6 py-5">
              {section === "menu" ? (
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#111216] text-sm text-white">
                    {initials || "PC"}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-[#111216]">
                      {user.name}
                    </div>
                    <div className="tabular-nums truncate text-xs text-[#6d7079]">
                      {user.phone || user.email}
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSection("menu")}
                  className="ux-focus inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#111216] transition-colors hover:text-[#f05f16]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Account</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Close account drawer"
                className="ux-focus flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-[#f8f7f4] text-[#111216] transition-colors hover:bg-[#111216] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="ux-scroll flex-1 overflow-y-auto px-6 py-6">
              {section === "menu" && (
                <div className="space-y-6">
                  {/* Quick Stat Strip */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSection("orders")}
                      className="ux-focus cursor-pointer rounded-xl border border-black/[0.08] bg-white p-3.5 text-left transition-colors hover:border-[#111216]"
                    >
                      <div className="tabular-nums text-lg font-bold text-[#111216]">
                        {orders.length}
                      </div>
                      <div className="text-[11px] font-medium text-[#6d7079]">
                        Orders
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection("wishlist")}
                      className="ux-focus cursor-pointer rounded-xl border border-black/[0.08] bg-white p-3.5 text-left transition-colors hover:border-[#111216]"
                    >
                      <div className="tabular-nums text-lg font-bold text-[#111216]">
                        {wishlistIds.length}
                      </div>
                      <div className="text-[11px] font-medium text-[#6d7079]">
                        Wishlist
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCart();
                      }}
                      className="ux-focus cursor-pointer rounded-xl border border-black/[0.08] bg-white p-3.5 text-left transition-colors hover:border-[#111216]"
                    >
                      <div className="tabular-nums text-lg font-bold text-[#f05f16]">
                        {cartCount}
                      </div>
                      <div className="text-[11px] font-medium text-[#6d7079]">
                        In Bag
                      </div>
                    </button>
                  </div>

                  {/* Account Options Menu */}
                  <div className="overflow-hidden rounded-2xl border border-black/[0.08] bg-white divide-y divide-black/[0.06]">
                    {(
                      [
                        {
                          id: "orders",
                          label: "My Orders",
                          sub: "Track & view past purchases",
                          icon: <Package className="h-4 w-4" />,
                          badge: orders.length > 0 ? String(orders.length) : undefined,
                        },
                        {
                          id: "wishlist",
                          label: "Saved Wishlist",
                          sub: "Items you saved for later",
                          icon: <Heart className="h-4 w-4" />,
                          badge:
                            wishlistIds.length > 0
                              ? String(wishlistIds.length)
                              : undefined,
                        },
                        {
                          id: "profile",
                          label: "Profile & Contact",
                          sub: "Edit name, email & phone",
                          icon: <User className="h-4 w-4" />,
                        },
                        {
                          id: "addresses",
                          label: "Saved Addresses",
                          sub: "Manage shipping destinations",
                          icon: <MapPin className="h-4 w-4" />,
                          badge:
                            addresses.length > 0
                              ? String(addresses.length)
                              : undefined,
                        },
                        {
                          id: "offers",
                          label: "Coupons & Offers",
                          sub: "Active member promo codes",
                          icon: <Tag className="h-4 w-4" />,
                          badge: "3",
                        },
                      ] as Array<{
                        id: DrawerSection;
                        label: string;
                        sub: string;
                        icon: React.ReactNode;
                        badge?: string;
                      }>
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSection(item.id)}
                        className="ux-focus flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#faf9f6]"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f3f1ec] text-[#111216]">
                            {item.icon}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold text-[#111216]">
                              {item.label}
                            </div>
                            <div className="truncate text-[11.5px] text-[#6d7079]">
                              {item.sub}
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {item.badge && (
                            <span className="tabular-nums rounded-full bg-[#f3f1ec] px-2 py-0.5 text-[11px] font-semibold text-[#111216]">
                              {item.badge}
                            </span>
                          )}
                          <ChevronRight className="h-4 w-4 text-[#8a8d96]" />
                        </div>
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCart();
                      }}
                      className="ux-focus flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#faf9f6]"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fff3ec] text-[#f05f16]">
                          <ShoppingBag className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[#111216]">
                            Shopping Bag
                          </div>
                          <div className="truncate text-[11.5px] text-[#6d7079]">
                            {cartCount > 0
                              ? `${cartCount} item${cartCount > 1 ? "s" : ""} ready to checkout`
                              : "Your bag is currently empty"}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-[#8a8d96]" />
                    </button>
                  </div>
                </div>
              )}

              {section === "orders" && (
                <div className="space-y-4">
                  <h3 className="font-display text-lg font-normal text-[#111216]">
                    My Orders
                  </h3>
                  {orders.length === 0 ? (
                    <div className="rounded-2xl border border-black/[0.08] bg-white p-8 text-center">
                      <Package className="mx-auto h-7 w-7 text-[#8a8d96]" />
                      <p className="mt-3 text-sm font-medium text-[#111216]">
                        No orders yet
                      </p>
                      <p className="mt-1 text-xs text-[#6d7079]">
                        Orders placed from your shopping bag will appear here.
                      </p>
                    </div>
                  ) : (
                    orders.map((order) => (
                      <div
                        key={order.id}
                        className="overflow-hidden rounded-2xl border border-black/[0.08] bg-white"
                      >
                        <div className="flex items-center justify-between border-b border-black/[0.06] bg-[#faf9f6] px-4 py-3 text-xs">
                          <div>
                            <div className="font-semibold text-[#111216]">
                              #{order.id}
                            </div>
                            <div className="text-[11px] text-[#6d7079]">
                              {order.placedAt}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="tabular-nums font-bold text-[#111216]">
                              {formatInr(order.total)}
                            </div>
                            <div className="text-[10.5px] font-semibold text-emerald-700">
                              Confirmed
                            </div>
                          </div>
                        </div>
                        <div className="divide-y divide-black/[0.06] px-4">
                          {order.items.map((item) => (
                            <div
                              key={item.key}
                              className="flex items-center justify-between gap-3 py-3"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded-md bg-[#efede8]">
                                  {item.imageUrl ? (
                                    <SmoothImage
                                      src={item.imageUrl}
                                      alt={item.shortTitle}
                                      className="object-cover"
                                    />
                                  ) : (
                                    <span
                                      className="block h-full w-full"
                                      style={{ backgroundColor: item.swatchHex }}
                                    />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-semibold text-[#111216]">
                                    {item.shortTitle}
                                  </div>
                                  <div className="text-[11px] text-[#6d7079]">
                                    {item.size} · Qty {item.qty}
                                  </div>
                                </div>
                              </div>
                              <span className="tabular-nums shrink-0 text-xs font-semibold text-[#111216]">
                                {formatInr(item.price * item.qty)}
                              </span>
                            </div>
                          ))}
                        </div>
                        {(order.estimatedDelivery ||
                          order.paymentMethodLabel ||
                          order.shippingAddress) && (
                          <div className="space-y-1 border-t border-black/[0.06] bg-[#faf9f6] px-4 py-3 text-[11px] text-[#585b63]">
                            {order.estimatedDelivery && (
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[#6d7079]">
                                  {order.deliveryMethodLabel || "Delivery"}
                                </span>
                                <span className="font-semibold text-[#111216]">
                                  Est. {order.estimatedDelivery}
                                </span>
                              </div>
                            )}
                            {order.paymentMethodLabel && (
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[#6d7079]">Payment</span>
                                <span className="font-medium text-[#111216]">
                                  {order.paymentMethodLabel}
                                </span>
                              </div>
                            )}
                            {order.discount && order.discount > 0 ? (
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[#6d7079]">Savings</span>
                                <span className="tabular-nums font-semibold text-emerald-700">
                                  −{formatInr(order.discount)}
                                </span>
                              </div>
                            ) : null}
                            {order.shippingAddress && (
                              <p className="pt-1 leading-relaxed text-[#6d7079]">
                                {order.shippingAddress}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {section === "wishlist" && (
                <div className="space-y-4">
                  <h3 className="font-display text-lg font-normal text-[#111216]">
                    Saved Wishlist ({wishlistIds.length})
                  </h3>
                  {savedCatalogProducts.length === 0 &&
                  savedHeroProducts.length === 0 ? (
                    <div className="rounded-2xl border border-black/[0.08] bg-white p-8 text-center">
                      <Heart className="mx-auto h-7 w-7 text-[#8a8d96]" />
                      <p className="mt-3 text-sm font-medium text-[#111216]">
                        Your wishlist is empty
                      </p>
                      <p className="mt-1 text-xs text-[#6d7079]">
                        Tap the heart icon on any product to save it here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {savedHeroProducts.map((hp, idx) => {
                        const defaultCw =
                          HOODIE_COLORWAYS[hp.defaultColorIndex] ??
                          HOODIE_COLORWAYS[0];
                        return (
                          <div
                            key={hp.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-black/[0.08] bg-white p-3"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onSelectHeroProduct(idx);
                                onSelectColorway(hp.defaultColorIndex);
                                onClose();
                              }}
                              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                            >
                              <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#efede8]">
                                <SmoothImage
                                  src={hp.baseCutoutUrl || defaultCw.imageUrl}
                                  alt={hp.shortTitle}
                                  className="object-contain p-1.5"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold text-[#111216]">
                                  {hp.shortTitle}
                                </div>
                                <div className="tabular-nums mt-0.5 text-xs font-medium text-[#6d7079]">
                                  {formatInr(hp.price)}
                                </div>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleWishlist(hp.id)}
                              aria-label="Remove from wishlist"
                              className="ux-focus cursor-pointer p-2 text-[#6d7079] hover:text-[#111216]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        );
                      })}

                      {savedCatalogProducts.map((prod) => (
                        <div
                          key={prod.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-black/[0.08] bg-white p-3"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectCatalogProduct(prod);
                            }}
                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                          >
                            <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#efede8]">
                              <SmoothImage
                                src={prod.imageUrl}
                                alt={prod.name}
                                className={
                                  prod.imageFit === "contain"
                                    ? "object-contain p-1.5"
                                    : "object-cover"
                                }
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[10px] font-bold tracking-[0.1em] text-[#6d7079] uppercase">
                                {prod.brandLineName}
                              </div>
                              <div className="truncate text-xs font-semibold text-[#111216]">
                                {prod.name}
                              </div>
                              <div className="tabular-nums mt-0.5 text-xs font-medium text-[#111216]">
                                {formatInr(prod.price)}
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleWishlist(prod.id)}
                            aria-label="Remove from wishlist"
                            className="ux-focus cursor-pointer p-2 text-[#6d7079] hover:text-[#111216]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {section === "profile" && (
                <form
                  onSubmit={handleSaveProfile}
                  className="space-y-4 rounded-2xl border border-black/[0.08] bg-white p-5"
                >
                  <h3 className="font-display text-lg font-normal text-[#111216]">
                    Profile &amp; Contact
                  </h3>
                  <label className="block">
                    <span className="text-xs font-medium text-[#585b63]">
                      Full Name
                    </span>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="ux-focus mt-1.5 h-10 w-full rounded-xl border border-black/12 bg-[#f8f7f4] px-3 text-sm text-[#111216]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-[#585b63]">
                      Mobile Number
                    </span>
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="+91 98201 44210"
                      className="ux-focus tabular-nums mt-1.5 h-10 w-full rounded-xl border border-black/12 bg-[#f8f7f4] px-3 text-sm text-[#111216]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-[#585b63]">
                      Email (Optional)
                    </span>
                    <input
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="ux-focus mt-1.5 h-10 w-full rounded-xl border border-black/12 bg-[#f8f7f4] px-3 text-sm text-[#111216]"
                    />
                  </label>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="submit"
                      className="ux-focus inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-[#111216] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#f05f16]"
                    >
                      Save Profile
                    </button>
                    {profileSaved && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <Check className="h-3.5 w-3.5" />
                        <span>Updated</span>
                      </span>
                    )}
                  </div>
                </form>
              )}

              {section === "addresses" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-normal text-[#111216]">
                      Saved Addresses
                    </h3>
                    <button
                      type="button"
                      onClick={() => setAddingAddress((prev) => !prev)}
                      className="ux-focus inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#111216] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#f05f16]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{addingAddress ? "Cancel" : "Add"}</span>
                    </button>
                  </div>

                  {addingAddress && (
                    <form
                      onSubmit={handleAddAddress}
                      className="space-y-3 rounded-2xl border border-black/[0.08] bg-white p-4"
                    >
                      <div className="flex gap-2">
                        {(["Home", "Work"] as const).map((lbl) => (
                          <button
                            key={lbl}
                            type="button"
                            onClick={() => setAddrLabel(lbl)}
                            className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold ${
                              addrLabel === lbl
                                ? "bg-[#111216] text-white"
                                : "bg-[#f3f1ec] text-[#585b63]"
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={addrStreet}
                        onChange={(e) => setAddrStreet(e.target.value)}
                        placeholder="House / Street / Locality"
                        className="ux-focus h-10 w-full rounded-xl border border-black/12 bg-[#f8f7f4] px-3 text-sm text-[#111216]"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={addrCity}
                          onChange={(e) => setAddrCity(e.target.value)}
                          placeholder="City"
                          className="ux-focus h-10 w-full rounded-xl border border-black/12 bg-[#f8f7f4] px-3 text-sm text-[#111216]"
                        />
                        <input
                          type="text"
                          value={addrPin}
                          onChange={(e) => setAddrPin(e.target.value)}
                          placeholder="PIN Code"
                          className="ux-focus h-10 w-full rounded-xl border border-black/12 bg-[#f8f7f4] px-3 text-sm text-[#111216]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="ux-focus h-9 w-full cursor-pointer rounded-full bg-[#f05f16] text-xs font-semibold text-white hover:bg-[#ff7226]"
                      >
                        Save Address
                      </button>
                    </form>
                  )}

                  {addresses.length === 0 ? (
                    <div className="rounded-2xl border border-black/[0.08] bg-white p-8 text-center">
                      <MapPin className="mx-auto h-7 w-7 text-[#8a8d96]" />
                      <p className="mt-3 text-sm font-medium text-[#111216]">
                        No saved addresses
                      </p>
                      <p className="mt-1 text-xs text-[#6d7079]">
                        Add a delivery address for faster checkout.
                      </p>
                    </div>
                  ) : (
                    addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="rounded-2xl border border-black/[0.08] bg-white p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold tracking-[0.12em] text-[#f05f16] uppercase">
                            {addr.label}
                            {addr.isDefault ? " · Default" : ""}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setAddresses((prev) =>
                                prev.filter((a) => a.id !== addr.id)
                              )
                            }
                            aria-label="Delete address"
                            className="ux-focus cursor-pointer text-[#6d7079] hover:text-[#111216]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#3a3d45]">
                          {addr.street}
                          <br />
                          {addr.city}
                          {addr.pinCode ? ` – ${addr.pinCode}` : ""}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {section === "offers" && (
                <div className="space-y-3.5">
                  <h3 className="font-display text-lg font-normal text-[#111216]">
                    Coupons &amp; Offers
                  </h3>
                  {PROMO_CODES.map((offer) => {
                    const copied = copiedCode === offer.code;
                    return (
                      <div
                        key={offer.code}
                        className="rounded-2xl border border-black/[0.08] bg-white p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-sm font-bold tracking-[0.06em] text-[#111216]">
                            {offer.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(offer.code)}
                            className="ux-focus inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/12 bg-[#f8f7f4] px-3 py-1 text-[11px] font-semibold text-[#111216] hover:border-[#111216]"
                          >
                            {copied ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                        <div className="mt-2 text-xs font-semibold text-[#111216]">
                          {offer.title}
                        </div>
                        <p className="mt-0.5 text-[11.5px] text-[#6d7079]">
                          {offer.detail}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Sign Out Bar */}
            <div className="border-t border-black/10 bg-white px-6 py-4">
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="ux-focus flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-black/12 bg-[#f8f7f4] text-xs font-semibold text-[#111216] transition-colors hover:border-[#111216] hover:bg-[#111216] hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
