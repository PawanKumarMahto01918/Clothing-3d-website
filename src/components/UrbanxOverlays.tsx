import React, { useState } from "react";
import {
  HOODIE_COLORWAYS,
  type AgletFinish,
  type HoodieColorway,
  type HoodieCustomization,
  type HoodieSize,
} from "../config/hoodies";
import type { HoodieCameraPreset } from "../three/HoodieStage";

export interface CartItem {
  key: string;
  colorwayId: string;
  name: string;
  shortTitle: string;
  size: HoodieSize;
  price: number;
  qty: number;
  swatchHex: string;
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
  onSelectColorway: (index: number) => void;
  onUpdateCartQty: (key: string, delta: number) => void;
  onRemoveCartItem: (key: string) => void;
  onClearCart: () => void;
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
  onSelectColorway,
  onUpdateCartQty,
  onRemoveCartItem,
  onClearCart,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [orderRef, setOrderRef] = useState<string | null>(null);

  const subtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
  const freeShippingRemaining = Math.max(0, 200 - subtotal);

  const filteredColorways = HOODIE_COLORWAYS.filter((cw) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      cw.name.toLowerCase().includes(q) ||
      cw.shortTitle.toLowerCase().includes(q) ||
      cw.collectionTag.toLowerCase().includes(q) ||
      cw.description.toLowerCase().includes(q)
    );
  });

  const handleCheckout = () => {
    if (cart.length === 0) return;
    const code = `UX-${Math.floor(100000 + Math.random() * 900000)}`;
    setOrderRef(code);
    onClearCart();
  };

  return (
    <>
      {/* 1. LOOKBOOK 3D TURNTABLE BAR (Non-occluding bottom center control dock) */}
      {lookbookOpen && (
        <div
          role="region"
          aria-label="3D Lookbook Camera Controls"
          className="fixed bottom-5 left-1/2 z-[25] flex -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/20 bg-[#121318]/92 px-2.5 py-1.5 shadow-2xl"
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
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectCameraPreset(item.id)}
                className={`ux-focus cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                  active
                    ? "bg-white text-[#121318]"
                    : "bg-transparent text-white/80 hover:bg-white/12 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onCloseLookbook}
            aria-label="Close lookbook controls"
            className="ux-focus ml-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"
          >
            ✕
          </button>
        </div>
      )}

      {/* 2. LIVE 3D CUSTOMISE DRAWER */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Customise 3D Hoodie"
        hidden={activeOverlay !== "customise"}
        className="fixed inset-0 z-[35] flex justify-end bg-black/50"
        onClick={(e) => {
          if (e.target === e.currentTarget) onCloseOverlay();
        }}
      >
        <div className="ux-scroll flex h-full w-full max-w-[380px] flex-col overflow-y-auto border-l border-white/15 bg-[#121318] p-6 text-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/12 pb-4">
            <div>
              <div className="text-[11px] font-semibold tracking-[0.14em] text-white/55">
                ATELIER STUDIO
              </div>
              <h2 className="font-display m-0 mt-0.5 text-[20px] font-bold">
                CUSTOMISE HOODIE
              </h2>
            </div>
            <button
              type="button"
              onClick={onCloseOverlay}
              aria-label="Close customiser"
              className="ux-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white hover:bg-white/20"
            >
              ✕
            </button>
          </div>

          <div className="mt-6 space-y-5">
            <div>
              <h3 className="m-0 text-[12.5px] font-semibold text-white/75">
                Graphics & Applique Patches
              </h3>
              <div className="mt-3 space-y-2.5">
                {[
                  {
                    key: "showChestGraphic" as const,
                    label: "URBANX Chest & Globe Print",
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
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() =>
                        onUpdateCustomization({
                          ...customization,
                          [opt.key]: !on,
                        })
                      }
                      className="ux-focus flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-3 text-left hover:border-white/30"
                    >
                      <div>
                        <div className="text-[13.5px] font-semibold text-white">
                          {opt.label}
                        </div>
                        <div className="text-[11.5px] text-white/55">
                          {opt.desc}
                        </div>
                      </div>
                      <span
                        className={`ml-3 shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          on
                            ? "bg-white text-[#121318]"
                            : "bg-white/10 text-white/60"
                        }`}
                      >
                        {on ? "ON" : "OFF"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-white/12 pt-5">
              <h3 className="m-0 text-[12.5px] font-semibold text-white/75">
                Drawstring Aglet & Eyelet Hardware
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
                    <button
                      key={fin.id}
                      type="button"
                      onClick={() =>
                        onUpdateCustomization({
                          ...customization,
                          agletFinish: fin.id,
                        })
                      }
                      className={`ux-focus cursor-pointer rounded-lg border py-2.5 text-[12px] font-semibold transition-colors ${
                        active
                          ? "border-white bg-white text-[#121318]"
                          : "border-white/15 bg-white/5 text-white/75 hover:border-white/40"
                      }`}
                    >
                      {fin.label}
                    </button>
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
                ).map((ang) => (
                  <button
                    key={ang.id}
                    type="button"
                    onClick={() => onSelectCameraPreset(ang.id)}
                    className="ux-focus cursor-pointer rounded-lg border border-white/15 bg-white/5 py-2 text-[12px] font-semibold text-white/85 hover:border-white/45 hover:bg-white/12"
                  >
                    {ang.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-auto border-t border-white/12 pt-4">
            <button
              type="button"
              onClick={onCloseOverlay}
              className="ux-focus w-full cursor-pointer rounded-full py-2.5 text-[13.5px] font-semibold text-white"
              style={{ backgroundColor: activeColorway.accentHex }}
            >
              Done Customising
            </button>
          </div>
        </div>
      </div>

      {/* 3. SHOPPING BAG DRAWER */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Bag"
        hidden={activeOverlay !== "cart"}
        className="fixed inset-0 z-[35] flex justify-end bg-black/55"
        onClick={(e) => {
          if (e.target === e.currentTarget) onCloseOverlay();
        }}
      >
        <div className="flex h-full w-full max-w-[400px] flex-col border-l border-white/15 bg-[#121318] text-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/12 px-6 py-5">
            <div>
              <h2 className="font-display m-0 text-[20px] font-bold">
                YOUR BAG
              </h2>
              <p className="m-0 mt-0.5 text-[12px] text-white/60">
                {freeShippingRemaining === 0
                  ? "Complimentary Express Delivery unlocked"
                  : `Add $${freeShippingRemaining.toFixed(
                      2
                    )} more for complimentary express delivery`}
              </p>
            </div>
            <button
              type="button"
              onClick={onCloseOverlay}
              aria-label="Close bag"
              className="ux-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white hover:bg-white/20"
            >
              ✕
            </button>
          </div>

          <div className="ux-scroll flex-1 overflow-y-auto px-6 py-4">
            {orderRef ? (
              <div className="rounded-xl border border-white/15 bg-white/[0.05] p-5">
                <div className="text-[12px] font-semibold text-emerald-400">
                  Order Confirmed · #{orderRef}
                </div>
                <h3 className="font-display m-0 mt-1.5 text-[18px] font-bold">
                  PREPARING YOUR DROP
                </h3>
                <p className="m-0 mt-2 text-[13px] leading-relaxed text-white/70">
                  Your URBANX order has been reserved in our studio fulfillment
                  queue. Dispatch tracking will arrive shortly.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOrderRef(null);
                    onCloseOverlay();
                  }}
                  className="ux-focus mt-4 cursor-pointer rounded-full bg-white px-5 py-2 text-[13px] font-semibold text-[#121318]"
                >
                  Continue Shopping
                </button>
              </div>
            ) : cart.length === 0 ? (
              <div className="py-12 text-center text-[13.5px] text-white/60">
                Your shopping bag is currently empty.
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {cart.map((item) => (
                  <div key={item.key} className="flex gap-3.5 py-4">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#1c1e26] p-1.5">
                      {thumbnails[item.colorwayId] ? (
                        <img
                          src={thumbnails[item.colorwayId]}
                          alt={item.name}
                          className="h-full w-full object-contain"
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
                          <button
                            type="button"
                            onClick={() => onRemoveCartItem(item.key)}
                            aria-label={`Remove ${item.name}`}
                            className="cursor-pointer bg-transparent text-[11.5px] text-white/45 hover:text-white"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="mt-0.5 text-[12px] text-white/60">
                          {item.name} · Size {item.size}
                        </div>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-2 py-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(item.key, -1)}
                            aria-label="Decrease quantity"
                            className="cursor-pointer px-1 text-[13px] text-white/80 hover:text-white"
                          >
                            −
                          </button>
                          <span className="tabular-nums text-[12px] font-semibold">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(item.key, 1)}
                            aria-label="Increase quantity"
                            className="cursor-pointer px-1 text-[13px] text-white/80 hover:text-white"
                          >
                            +
                          </button>
                        </div>
                        <div className="tabular-nums text-[13.5px] font-bold">
                          ${(item.price * item.qty).toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {cart.length > 0 && !orderRef && (
            <div className="border-t border-white/12 bg-black/25 px-6 py-5">
              <div className="flex items-center justify-between text-[14px]">
                <span className="text-white/70">Subtotal</span>
                <span className="tabular-nums text-[18px] font-bold">
                  ${subtotal.toFixed(2)}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCheckout}
                className="ux-focus mt-4 w-full cursor-pointer rounded-full py-3 text-[13.5px] font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: activeColorway.accentHex }}
              >
                Checkout Now
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 4. SEARCH MODAL */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search URBANX drops"
        hidden={activeOverlay !== "search"}
        className="fixed inset-0 z-[35] flex items-start justify-center bg-black/65 px-4 pt-20"
        onClick={(e) => {
          if (e.target === e.currentTarget) onCloseOverlay();
        }}
      >
        <div className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-white/15 bg-[#14151b] p-5 text-white shadow-2xl">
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
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hoodies, colorways (Blood Orange, Olive, Chalk)..."
              className="w-full bg-transparent text-[14.5px] text-white outline-none placeholder:text-white/45"
            />
            <button
              type="button"
              onClick={onCloseOverlay}
              aria-label="Close search"
              className="ux-focus flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              ✕
            </button>
          </div>

          <div className="mt-3 max-h-[340px] space-y-1.5 overflow-y-auto">
            {filteredColorways.map((cw) => {
              const idx = HOODIE_COLORWAYS.findIndex((x) => x.id === cw.id);
              return (
                <button
                  key={cw.id}
                  type="button"
                  onClick={() => {
                    onSelectColorway(idx);
                    onCloseOverlay();
                  }}
                  className="ux-focus flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/8"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="h-8 w-8 rounded-lg border border-white/15"
                      style={{ backgroundColor: cw.swatchHex }}
                    />
                    <div>
                      <div className="text-[13.5px] font-semibold text-white">
                        {cw.shortTitle} — {cw.name}
                      </div>
                      <div className="text-[11.5px] text-white/55">
                        {cw.collectionTag}
                      </div>
                    </div>
                  </div>
                  <span className="tabular-nums text-[13px] font-bold text-white/90">
                    ${cw.price.toFixed(2)}
                  </span>
                </button>
              );
            })}
            {filteredColorways.length === 0 && (
              <p className="py-6 text-center text-[13px] text-white/55">
                No hoodies match "{searchQuery}".
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 5. MY ACCOUNT & WISHLIST MODAL */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="My URBANX Account"
        hidden={activeOverlay !== "account"}
        className="fixed inset-0 z-[35] flex items-center justify-center bg-black/65 p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) onCloseOverlay();
        }}
      >
        <div className="w-full max-w-[440px] rounded-2xl border border-white/15 bg-[#14151b] p-6 text-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/12 pb-4">
            <div>
              <div className="text-[11px] font-semibold tracking-[0.12em] text-white/55">
                MEMBER ACCESS
              </div>
              <h2 className="font-display m-0 mt-0.5 text-[20px] font-bold">
                MY ACCOUNT
              </h2>
            </div>
            <button
              type="button"
              onClick={onCloseOverlay}
              aria-label="Close account modal"
              className="ux-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"
            >
              ✕
            </button>
          </div>

          <div className="mt-5">
            <h3 className="m-0 text-[12.5px] font-semibold text-white/75">
              Saved Wishlist ({wishlistIds.length})
            </h3>
            {wishlistIds.length === 0 ? (
              <p className="mt-2 text-[13px] text-white/55">
                Tap the heart icon on any colorway to save it to your URBANX
                drop list.
              </p>
            ) : (
              <div className="mt-2.5 space-y-2">
                {wishlistIds.map((id) => {
                  const idx = HOODIE_COLORWAYS.findIndex((c) => c.id === id);
                  const cw = HOODIE_COLORWAYS[idx];
                  if (!cw) return null;
                  return (
                    <button
                      key={cw.id}
                      type="button"
                      onClick={() => {
                        onSelectColorway(idx);
                        onCloseOverlay();
                      }}
                      className="ux-focus flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-left hover:border-white/30"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-5 w-5 rounded-full border border-white/20"
                          style={{ backgroundColor: cw.swatchHex }}
                        />
                        <span className="text-[13px] font-semibold">
                          {cw.shortTitle} · {cw.name}
                        </span>
                      </div>
                      <span className="tabular-nums text-[12.5px] font-semibold text-white/80">
                        ${cw.price.toFixed(2)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
