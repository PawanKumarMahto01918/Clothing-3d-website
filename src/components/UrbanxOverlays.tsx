import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  HERO_PRODUCTS,
  HOODIE_COLORWAYS,
  formatInr,
  type AgletFinish,
  type HoodieColorway,
  type HoodieCustomization,
} from "../config/hoodies";
import { CATALOG_PRODUCTS, type CatalogProduct } from "../config/catalog";
import type { HoodieCameraPreset } from "../three/HoodieStage";
import {
  SILKY_EASE,
  SNAPPY_SPRING,
  SOFT_SPRING,
  TACTILE_SPRING,
} from "../utils/motion";
import { SmoothImage } from "./SmoothImage";

export interface CartItem {
  key: string;
  colorwayId: string;
  name: string;
  shortTitle: string;
  size: string;
  price: number;
  qty: number;
  swatchHex: string;
  imageUrl?: string;
  departmentLabel?: string;
}

export type ActiveOverlay =
  | "cart"
  | "search"
  | "account"
  | "customise"
  | null;

interface UrbanxOverlaysProps {
  activeOverlay: ActiveOverlay;
  lookbookOpen: boolean;
  activeCameraPreset: HoodieCameraPreset;
  activeColorway: HoodieColorway;
  customization: HoodieCustomization;
  cart: CartItem[];
  wishlistIds: string[];
  thumbnails: Record<string, string>;
  onCloseOverlay: () => void;
  onCloseLookbook: () => void;
  onSelectCameraPreset: (preset: HoodieCameraPreset) => void;
  onUpdateCustomization: (next: HoodieCustomization) => void;
  onSelectHeroProduct: (productIndex: number) => void;
  onSelectColorway: (index: number) => void;
  onSelectCatalogProduct: (product: CatalogProduct) => void;
  onUpdateCartQty: (key: string, delta: number) => void;
  onRemoveCartItem: (key: string) => void;
  onClearCart: () => void;
  onPlaceOrder: (orderRef: string, items: CartItem[], total: number) => void;
  onOpenAccountPage: () => void;
}

export const UrbanxOverlays: React.FC<UrbanxOverlaysProps> = ({
  activeOverlay,
  lookbookOpen,
  activeCameraPreset,
  activeColorway,
  customization,
  cart,
  wishlistIds,
  thumbnails,
  onCloseOverlay,
  onCloseLookbook,
  onSelectCameraPreset,
  onUpdateCustomization,
  onSelectHeroProduct,
  onSelectColorway,
  onSelectCatalogProduct,
  onUpdateCartQty,
  onRemoveCartItem,
  onClearCart,
  onPlaceOrder,
  onOpenAccountPage,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [orderRef, setOrderRef] = useState<string | null>(null);

  const subtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
  const freeShippingRemaining = Math.max(0, 5000 - subtotal);
  const shippingProgress = Math.min(1, subtotal / 5000);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredHeroProducts = HERO_PRODUCTS.filter((prod) => {
    if (!normalizedQuery) return true;
    return (
      prod.shortTitle.toLowerCase().includes(normalizedQuery) ||
      prod.verticalWord.toLowerCase().includes(normalizedQuery) ||
      prod.collectionTag.toLowerCase().includes(normalizedQuery) ||
      prod.departmentLabel.toLowerCase().includes(normalizedQuery) ||
      prod.description.toLowerCase().includes(normalizedQuery)
    );
  });

  const filteredCatalog = CATALOG_PRODUCTS.filter((item) => {
    if (!normalizedQuery) return true;
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.departmentLabel.toLowerCase().includes(normalizedQuery) ||
      item.brandLineName.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery) ||
      item.subCategory.toLowerCase().includes(normalizedQuery) ||
      item.colorName.toLowerCase().includes(normalizedQuery)
    );
  }).slice(0, 24);

  const handleCheckout = () => {
    if (cart.length === 0) return;
    const code = `PC-${Math.floor(100000 + Math.random() * 900000)}`;
    onPlaceOrder(code, [...cart], subtotal);
    setOrderRef(code);
    onClearCart();
  };

  return (
    <>
      {/* 1. LOOKBOOK 3D TURNTABLE BAR (Non-occluding bottom center control dock) */}
      <AnimatePresence>
        {lookbookOpen && (
          <motion.div
            key="lookbook-dock"
            role="region"
            aria-label="3D Lookbook Camera Controls"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={SOFT_SPRING}
            className="fixed bottom-5 left-1/2 z-[25] flex -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/20 bg-[#121318]/94 px-2.5 py-1.5 shadow-2xl"
          >
            {(
              [
                { id: "hero", label: "Hero 3/4" },
                { id: "sleeve", label: "Sleeve Detail" },
                { id: "back", label: "Back Print" },
                { id: "spin", label: "360° Turntable" },
              ] as const
            ).map((item) => {
              const active = activeCameraPreset === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onSelectCameraPreset(item.id)}
                  className={`ux-focus relative cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                    active
                      ? "text-[#121318]"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="lookbook-cam-pill"
                      transition={SNAPPY_SPRING}
                      className="absolute inset-0 rounded-full bg-white"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </motion.button>
              );
            })}
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={onCloseLookbook}
              aria-label="Close lookbook controls"
              className="ux-focus ml-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"
            >
              ✕
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. LIVE 3D CUSTOMISE DRAWER */}
      <AnimatePresence>
        {activeOverlay === "customise" && (
          <motion.div
            key="overlay-customise"
            role="dialog"
            aria-modal="true"
            aria-label="Customise 3D Garment"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: SILKY_EASE }}
            className="fixed inset-0 z-[35] flex justify-end bg-black/52"
            onClick={(e) => {
              if (e.target === e.currentTarget) onCloseOverlay();
            }}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.36, ease: SILKY_EASE }}
              className="ux-scroll flex h-full w-full max-w-[380px] flex-col overflow-y-auto border-l border-white/15 bg-[#121318] p-6 text-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/12 pb-4">
                <div>
                  <div className="text-[11px] font-semibold tracking-[0.14em] text-white/55">
                    ATELIER STUDIO
                  </div>
                  <h2 className="font-display m-0 mt-0.5 text-[20px] font-bold">
                    CUSTOMISE GARMENT
                  </h2>
                </div>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={onCloseOverlay}
                  aria-label="Close customiser"
                  className="ux-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white hover:bg-white/20"
                >
                  ✕
                </motion.button>
              </div>

              <div className="mt-6 space-y-5">
                <div>
                  <h3 className="m-0 text-[12.5px] font-semibold text-white/75">
                    Graphics &amp; Applique Patches
                  </h3>
                  <div className="mt-3 space-y-2.5">
                    {[
                      {
                        key: "showChestGraphic" as const,
                        label: "PEHNAWA Chest & Crest Print",
                        desc: "High-density matte puff ink",
                      },
                      {
                        key: "showSleeveX" as const,
                        label: "Left Sleeve Stitched X Patch",
                        desc: "Heavy twill embroidered applique",
                      },
                      {
                        key: "showBackGraphic" as const,
                        label: "Back Series 01 Statement Print",
                        desc: "Orbit 180° to inspect rear print",
                      },
                    ].map((opt) => {
                      const on = customization[opt.key];
                      return (
                        <motion.button
                          key={opt.key}
                          type="button"
                          whileTap={{ scale: 0.985 }}
                          onClick={() =>
                            onUpdateCustomization({
                              ...customization,
                              [opt.key]: !on,
                            })
                          }
                          className="ux-focus flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-3 text-left transition-colors hover:border-white/30"
                        >
                          <div>
                            <div className="text-[13.5px] font-semibold text-white">
                              {opt.label}
                            </div>
                            <div className="text-[11.5px] text-white/55">
                              {opt.desc}
                            </div>
                          </div>
                          <motion.span
                            layout
                            transition={SNAPPY_SPRING}
                            className={`ml-3 shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                              on
                                ? "bg-white text-[#121318]"
                                : "bg-white/10 text-white/60"
                            }`}
                          >
                            {on ? "ON" : "OFF"}
                          </motion.span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-white/12 pt-5">
                  <h3 className="m-0 text-[12.5px] font-semibold text-white/75">
                    Drawstring Aglet &amp; Eyelet Hardware
                  </h3>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "gunmetal", label: "Gunmetal" },
                        { id: "gold", label: "Brushed Gold" },
                        { id: "accent", label: "Match Accent" },
                      ] as Array<{ id: AgletFinish; label: string }>
                    ).map((fin) => {
                      const active = customization.agletFinish === fin.id;
                      return (
                        <motion.button
                          key={fin.id}
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() =>
                            onUpdateCustomization({
                              ...customization,
                              agletFinish: fin.id,
                            })
                          }
                          className={`ux-focus relative cursor-pointer rounded-lg border py-2.5 text-[12px] font-semibold transition-colors ${
                            active
                              ? "border-transparent text-[#121318]"
                              : "border-white/15 bg-white/5 text-white/75 hover:border-white/40"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="customise-hardware-pill"
                              transition={SNAPPY_SPRING}
                              className="absolute inset-0 rounded-lg bg-white"
                            />
                          )}
                          <span className="relative z-10">{fin.label}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-white/12 pt-5">
                  <h3 className="m-0 text-[12.5px] font-semibold text-white/75">
                    Inspect 3D Angles
                  </h3>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "hero", label: "Front" },
                        { id: "sleeve", label: "Sleeve" },
                        { id: "back", label: "Back" },
                      ] as const
                    ).map((ang) => {
                      const active = activeCameraPreset === ang.id;
                      return (
                        <motion.button
                          key={ang.id}
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() => onSelectCameraPreset(ang.id)}
                          className={`ux-focus relative cursor-pointer rounded-lg border py-2 text-[12px] font-semibold transition-colors ${
                            active
                              ? "border-transparent text-[#121318]"
                              : "border-white/15 bg-white/5 text-white/85 hover:border-white/45 hover:bg-white/12"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="customise-angle-pill"
                              transition={SNAPPY_SPRING}
                              className="absolute inset-0 rounded-lg bg-white"
                            />
                          )}
                          <span className="relative z-10">{ang.label}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-auto border-t border-white/12 pt-4">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.97 }}
                  transition={TACTILE_SPRING}
                  onClick={onCloseOverlay}
                  className="ux-focus w-full cursor-pointer rounded-full py-2.5 text-[13.5px] font-semibold text-white"
                  style={{ backgroundColor: activeColorway.accentHex }}
                >
                  Done Customising
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. SHOPPING BAG DRAWER */}
      <AnimatePresence>
        {activeOverlay === "cart" && (
          <motion.div
            key="overlay-cart"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping Bag"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: SILKY_EASE }}
            className="fixed inset-0 z-[35] flex justify-end bg-black/55"
            onClick={(e) => {
              if (e.target === e.currentTarget) onCloseOverlay();
            }}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.36, ease: SILKY_EASE }}
              className="flex h-full w-full max-w-[410px] flex-col border-l border-white/15 bg-[#121318] text-white shadow-2xl"
            >
              <div className="border-b border-white/12 px-6 py-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display m-0 text-[20px] font-bold">
                      YOUR BAG
                    </h2>
                    <p className="m-0 mt-0.5 text-[12px] text-white/60">
                      {freeShippingRemaining === 0
                        ? "Complimentary Express Delivery unlocked"
                        : `Add ${formatInr(
                            freeShippingRemaining
                          )} more for complimentary express delivery`}
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={onCloseOverlay}
                    aria-label="Close bag"
                    className="ux-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white hover:bg-white/20"
                  >
                    ✕
                  </motion.button>
                </div>

                {/* Smooth spring shipping threshold progress bar */}
                <div className="mt-3.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: activeColorway.accentHex,
                      transformOrigin: "left center",
                    }}
                    initial={false}
                    animate={{ scaleX: shippingProgress }}
                    transition={SNAPPY_SPRING}
                  />
                </div>
              </div>

              <div className="ux-scroll flex-1 overflow-y-auto px-6 py-4">
                <AnimatePresence mode="wait">
                  {orderRef ? (
                    <motion.div
                      key="order-confirmed"
                      initial={{ opacity: 0, y: 12, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.3, ease: SILKY_EASE }}
                      className="rounded-xl border border-white/15 bg-white/[0.05] p-5"
                    >
                      <div className="text-[12px] font-semibold text-emerald-400">
                        Order Confirmed · #{orderRef}
                      </div>
                      <h3 className="font-display m-0 mt-1.5 text-[18px] font-bold">
                        PREPARING YOUR ORDER
                      </h3>
                      <p className="m-0 mt-2 text-[13px] leading-relaxed text-white/70">
                        Your PEHNAWA COLLECTIONS order has been reserved in our
                        studio fulfillment queue. Dispatch tracking will arrive
                        shortly.
                      </p>
                      <div className="mt-4 flex flex-wrap items-center gap-2.5">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => {
                            setOrderRef(null);
                            onCloseOverlay();
                            onOpenAccountPage();
                          }}
                          className="ux-focus cursor-pointer rounded-full bg-[#f05f16] px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#ff7226]"
                        >
                          View in My Account
                        </motion.button>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => {
                            setOrderRef(null);
                            onCloseOverlay();
                          }}
                          className="ux-focus cursor-pointer rounded-full bg-white px-5 py-2 text-[13px] font-semibold text-[#121318]"
                        >
                          Continue Shopping
                        </motion.button>
                      </div>
                    </motion.div>
                  ) : cart.length === 0 ? (
                    <motion.div
                      key="empty-bag"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="py-12 text-center text-[13.5px] text-white/60"
                    >
                      Your shopping bag is currently empty.
                    </motion.div>
                  ) : (
                    <motion.div
                      key="bag-items"
                      className="divide-y divide-white/10"
                    >
                      <AnimatePresence initial={false}>
                        {cart.map((item) => {
                          const previewImg =
                            item.imageUrl || thumbnails[item.colorwayId];
                          return (
                            <motion.div
                              key={item.key}
                              layout
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, x: 24, height: 0 }}
                              transition={{ duration: 0.26, ease: SILKY_EASE }}
                              className="flex gap-3.5 py-4"
                            >
                              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#1c1e26]">
                                {previewImg ? (
                                  <SmoothImage
                                    src={previewImg}
                                    alt={item.shortTitle}
                                    skeletonClassName="!bg-[#242630]"
                                    className={`h-full w-full ${
                                      item.imageUrl &&
                                      !item.imageUrl.includes(
                                        "/assets/hoodies/"
                                      ) &&
                                      !item.imageUrl.startsWith("data:")
                                        ? "object-cover"
                                        : "object-contain p-1.5"
                                    }`}
                                  />
                                ) : (
                                  <span
                                    className="h-8 w-8 rounded-full"
                                    style={{ backgroundColor: item.swatchHex }}
                                  />
                                )}
                              </div>
                              <div className="flex min-w-0 flex-1 flex-col justify-between">
                                <div>
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="truncate text-[13.5px] font-semibold text-white">
                                      {item.shortTitle}
                                    </div>
                                    <motion.button
                                      type="button"
                                      whileTap={{ scale: 0.92 }}
                                      onClick={() =>
                                        onRemoveCartItem(item.key)
                                      }
                                      aria-label={`Remove ${item.shortTitle}`}
                                      className="cursor-pointer bg-transparent text-[11.5px] text-white/45 hover:text-white"
                                    >
                                      Remove
                                    </motion.button>
                                  </div>
                                  <div className="mt-0.5 text-[12px] text-white/60">
                                    {item.departmentLabel
                                      ? `${item.departmentLabel} · `
                                      : ""}
                                    {item.name} · Size {item.size}
                                  </div>
                                </div>

                                <div className="mt-2 flex items-center justify-between">
                                  <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-2 py-0.5">
                                    <motion.button
                                      type="button"
                                      whileTap={{ scale: 0.85 }}
                                      onClick={() =>
                                        onUpdateCartQty(item.key, -1)
                                      }
                                      aria-label="Decrease quantity"
                                      className="cursor-pointer px-1 text-[13px] text-white/80 hover:text-white"
                                    >
                                      −
                                    </motion.button>
                                    <span className="tabular-nums text-[12px] font-semibold">
                                      {item.qty}
                                    </span>
                                    <motion.button
                                      type="button"
                                      whileTap={{ scale: 0.85 }}
                                      onClick={() =>
                                        onUpdateCartQty(item.key, 1)
                                      }
                                      aria-label="Increase quantity"
                                      className="cursor-pointer px-1 text-[13px] text-white/80 hover:text-white"
                                    >
                                      +
                                    </motion.button>
                                  </div>
                                  <div className="tabular-nums text-[13.5px] font-bold">
                                    {formatInr(item.price * item.qty)}
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {cart.length > 0 && !orderRef && (
                <div className="border-t border-white/12 bg-black/25 px-6 py-5">
                  <div className="flex items-center justify-between text-[14px]">
                    <span className="text-white/70">Subtotal</span>
                    <span className="tabular-nums text-[18px] font-bold">
                      {formatInr(subtotal)}
                    </span>
                  </div>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.97 }}
                    transition={TACTILE_SPRING}
                    onClick={handleCheckout}
                    className="ux-focus mt-4 w-full cursor-pointer rounded-full py-3 text-[13.5px] font-semibold text-white"
                    style={{ backgroundColor: activeColorway.accentHex }}
                  >
                    Checkout Now
                  </motion.button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. SEARCH MODAL */}
      <AnimatePresence>
        {activeOverlay === "search" && (
          <motion.div
            key="overlay-search"
            role="dialog"
            aria-modal="true"
            aria-label="Search PEHNAWA COLLECTIONS clothing catalog"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: SILKY_EASE }}
            className="fixed inset-0 z-[35] flex items-start justify-center bg-black/62 px-4 pt-16"
            onClick={(e) => {
              if (e.target === e.currentTarget) onCloseOverlay();
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: -18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.97 }}
              transition={{ duration: 0.26, ease: SILKY_EASE }}
              className="w-full max-w-[620px] overflow-hidden rounded-2xl border border-white/15 bg-[#14151b] p-5 text-white shadow-2xl"
            >
              <div className="flex items-center gap-3 border-b border-white/12 pb-3.5">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-white/60"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Men, Women, Boys, Girls, Toddlers, dresses, kurtas, hoodies..."
                  className="w-full bg-transparent text-[14.5px] text-white outline-none placeholder:text-white/45"
                />
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={onCloseOverlay}
                  aria-label="Close search"
                  className="ux-focus flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                >
                  ✕
                </motion.button>
              </div>

              <div className="ux-scroll mt-3 max-h-[420px] space-y-4 overflow-y-auto pr-1">
                {filteredHeroProducts.length > 0 && (
                  <div>
                    <div className="px-2 pb-1.5 text-[11px] font-semibold tracking-[0.12em] text-white/45">
                      3D HERO SHOWCASE DROPS
                    </div>
                    <div className="space-y-1">
                      {filteredHeroProducts.map((prod) => {
                        const idx = HERO_PRODUCTS.findIndex(
                          (x) => x.id === prod.id
                        );
                        const defaultCw =
                          HOODIE_COLORWAYS[prod.defaultColorIndex] ??
                          HOODIE_COLORWAYS[0];
                        const thumb = thumbnails[prod.id];
                        return (
                          <motion.button
                            key={prod.id}
                            type="button"
                            whileHover={{ x: 3 }}
                            whileTap={{ scale: 0.985 }}
                            transition={TACTILE_SPRING}
                            onClick={() => {
                              onSelectHeroProduct(idx);
                              onCloseOverlay();
                            }}
                            className="ux-focus flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left transition-colors hover:bg-white/8"
                          >
                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-[#1d1f27] p-1">
                                {thumb ? (
                                  <img
                                    src={thumb}
                                    alt={prod.shortTitle}
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full object-contain"
                                  />
                                ) : (
                                  <span
                                    className="h-4 w-4 rounded-full"
                                    style={{
                                      backgroundColor: defaultCw.swatchHex,
                                    }}
                                  />
                                )}
                              </span>
                              <div>
                                <div className="text-[13px] font-semibold text-white">
                                  {prod.shortTitle}
                                </div>
                                <div className="text-[11px] text-white/55">
                                  {prod.collectionTag} · 3D Studio
                                </div>
                              </div>
                            </div>
                            <span className="tabular-nums text-[13px] font-bold text-white/90">
                              {formatInr(prod.price)}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {filteredCatalog.length > 0 && (
                  <div>
                    <div className="px-2 pb-1.5 text-[11px] font-semibold tracking-[0.12em] text-white/45">
                      ALL DEPARTMENTS &amp; DRESSES
                    </div>
                    <div className="space-y-1">
                      {filteredCatalog.map((prod) => (
                        <motion.button
                          key={prod.id}
                          type="button"
                          whileHover={{ x: 3 }}
                          whileTap={{ scale: 0.985 }}
                          transition={TACTILE_SPRING}
                          onClick={() => {
                            onCloseOverlay();
                            onSelectCatalogProduct(prod);
                          }}
                          className="ux-focus flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left transition-colors hover:bg-white/8"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="h-10 w-8 shrink-0 overflow-hidden rounded-md border border-white/15 bg-[#23252e]">
                              <SmoothImage
                                src={prod.imageUrl}
                                alt={prod.name}
                                skeletonClassName="!bg-[#242630]"
                                className={`h-full w-full ${
                                  prod.imageFit === "contain"
                                    ? "object-contain p-0.5"
                                    : "object-cover"
                                }`}
                              />
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-[13px] font-semibold text-white">
                                {prod.name}
                              </div>
                              <div className="truncate text-[11px] text-white/55">
                                {prod.departmentLabel} · {prod.brandLineName} ·{" "}
                                {prod.subCategory}
                              </div>
                            </div>
                          </div>
                          <span className="tabular-nums ml-3 shrink-0 text-[13px] font-bold text-white/90">
                            {formatInr(prod.price)}
                          </span>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                )}

                {filteredHeroProducts.length === 0 &&
                  filteredCatalog.length === 0 && (
                    <p className="py-6 text-center text-[13px] text-white/55">
                      No garments match &ldquo;{searchQuery}&rdquo;.
                    </p>
                  )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </>
  );
};
