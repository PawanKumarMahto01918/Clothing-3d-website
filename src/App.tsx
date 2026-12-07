import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  HOODIE_COLORWAYS,
  RAIL_ITEMS,
  buildUrbanxStudioBackground,
  type HoodieCustomization,
  type HoodieNavCategory,
  type HoodieSize,
} from "./config/hoodies";
import { WheelStepFilter } from "./utils/easing";
import { HoodieStage, type HoodieCameraPreset } from "./three/HoodieStage";
import { UrbanxHeader } from "./components/UrbanxHeader";
import { PurchaseColumn } from "./components/PurchaseColumn";
import {
  UrbanxOverlays,
  type ActiveOverlay,
  type CartItem,
} from "./components/UrbanxOverlays";

const INITIAL_CART: CartItem[] = [
  {
    key: "blood-orange::M",
    colorwayId: "blood-orange",
    name: "Blood Orange",
    shortTitle: "STREET HOODIE",
    size: "M",
    price: 125.0,
    qty: 1,
    swatchHex: "#ea5b12",
  },
  {
    key: "obsidian-black::L",
    colorwayId: "obsidian-black",
    name: "Obsidian Black",
    shortTitle: "SHADOW HOODIE",
    size: "L",
    price: 135.0,
    qty: 1,
    swatchHex: "#121317",
  },
];

export default function App() {
  const stageShellRef = useRef<HTMLElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const hoodieStageRef = useRef<HoodieStage | null>(null);
  const wheelFilterRef = useRef<WheelStepFilter>(new WheelStepFilter());

  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  activeIndexRef.current = activeIndex;

  const [activeCategory, setActiveCategory] = useState<HoodieNavCategory>("Men");
  const [selectedSize, setSelectedSize] = useState<HoodieSize>("M");
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [cart, setCart] = useState<CartItem[]>(INITIAL_CART);
  const [justAdded, setJustAdded] = useState(false);

  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>(null);
  const activeOverlayRef = useRef<ActiveOverlay>(null);
  activeOverlayRef.current = activeOverlay;

  const [lookbookOpen, setLookbookOpen] = useState(false);
  const [activeCameraPreset, setActiveCameraPreset] =
    useState<HoodieCameraPreset>("hero");

  const [customization, setCustomization] = useState<HoodieCustomization>({
    showChestGraphic: true,
    showSleeveX: true,
    showBackGraphic: true,
    agletFinish: "gunmetal",
  });

  const [thumbnails, setThumbnails] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const cw of HOODIE_COLORWAYS) {
      map[cw.id] = cw.imageUrl;
      if (cw.backImageUrl) {
        map[`${cw.id}-back`] = cw.backImageUrl;
      }
    }
    return map;
  });
  const [liveStatus, setLiveStatus] = useState("");
  const [socialToast, setSocialToast] = useState<string | null>(null);

  const activeColorway = HOODIE_COLORWAYS[activeIndex] ?? HOODIE_COLORWAYS[0];
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  // Direct DOM studio background gradient update (zero React re-renders during 60fps blend)
  const applyStudioBackdrop = useCallback(
    (
      topRgb: [number, number, number],
      glowRgb: [number, number, number],
      bottomRgb: [number, number, number]
    ) => {
      const el = stageShellRef.current;
      if (!el) return;
      el.style.backgroundImage = buildUrbanxStudioBackground(
        topRgb,
        glowRgb,
        bottomRgb
      );
    },
    []
  );

  // Compute live proportional design scale --s relative to 1440x900 reference frame
  useEffect(() => {
    const shell = stageShellRef.current;
    if (!shell) return;

    const updateScale = () => {
      const vw = shell.clientWidth || window.innerWidth;
      const vh = shell.clientHeight || window.innerHeight;
      if (vw < 640) {
        shell.style.setProperty("--s", "0.85");
      } else {
        const s = Math.max(0.46, Math.min(1.22, Math.min(vw / 1440, vh / 900)));
        shell.style.setProperty("--s", s.toFixed(4));
      }
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(shell);
    return () => ro.disconnect();
  }, []);

  // Mount interactive WebGL 3D relief HoodieStage once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const stage = new HoodieStage(mountEl, reducedMotion, {
      onReady: (thumbs) => {
        setThumbnails(thumbs);
      },
      onBackgroundBlend: (topRgb, glowRgb, bottomRgb) => {
        applyStudioBackdrop(topRgb, glowRgb, bottomRgb);
      },
    });
    hoodieStageRef.current = stage;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          stage.updateViewport(width, height, false);
        }
      }
    });
    ro.observe(mountEl);

    return () => {
      ro.disconnect();
      stage.dispose();
      hoodieStageRef.current = null;
    };
  }, [applyStudioBackdrop]);

  // Sync live studio customization
  useEffect(() => {
    hoodieStageRef.current?.applyCustomization(customization);
  }, [customization]);

  const handleSelectColorway = useCallback((nextIdx: number) => {
    const len = HOODIE_COLORWAYS.length;
    const target = ((nextIdx % len) + len) % len;
    const prev = activeIndexRef.current;
    if (target === prev) return;
    const dir: 1 | -1 = target > prev ? 1 : -1;
    setActiveIndex(target);
    hoodieStageRef.current?.setColorway(target, dir);
    setLiveStatus(`Selected ${HOODIE_COLORWAYS[target].name} hoodie.`);
  }, []);

  const handleStepDrop = useCallback((dir: -1 | 1) => {
    const len = RAIL_ITEMS.length;
    const curr = activeIndexRef.current % len;
    const next = (curr + dir + len) % len;
    setActiveIndex(next);
    hoodieStageRef.current?.setColorway(next, dir);
    setLiveStatus(`Switched to ${HOODIE_COLORWAYS[next].name} hoodie.`);
  }, []);

  // Wheel scroll & ArrowLeft/ArrowRight switching
  useEffect(() => {
    const shell = stageShellRef.current;
    if (!shell) return;

    const onWheel = (e: WheelEvent) => {
      if (window.innerWidth < 640 || activeOverlayRef.current !== null) return;
      e.preventDefault();
      const step = wheelFilterRef.current.feed(e);
      if (step !== 0) {
        handleStepDrop(step);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activeOverlayRef.current !== null) {
          setActiveOverlay(null);
          return;
        }
        if (lookbookOpen) {
          setLookbookOpen(false);
          hoodieStageRef.current?.setCameraPreset("hero");
          setActiveCameraPreset("hero");
          return;
        }
      }
      if (activeOverlayRef.current !== null) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        handleStepDrop(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handleStepDrop(-1);
      }
    };

    shell.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      shell.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [handleStepDrop, lookbookOpen]);

  const handleSelectCategory = useCallback(
    (cat: HoodieNavCategory) => {
      setActiveCategory(cat);
      if (cat === "Customise") {
        setActiveOverlay("customise");
      } else if (cat === "Women") {
        handleSelectColorway(2);
      } else if (cat === "Oversized") {
        handleSelectColorway(1);
      } else if (cat === "Collections") {
        handleSelectColorway(3);
      } else {
        handleSelectColorway(0);
      }
    },
    [handleSelectColorway]
  );

  const handleAddToCart = useCallback(() => {
    const cw = HOODIE_COLORWAYS[activeIndexRef.current];
    const key = `${cw.id}::${selectedSize}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          key,
          colorwayId: cw.id,
          name: cw.name,
          shortTitle: cw.shortTitle,
          size: selectedSize,
          price: cw.price,
          qty: 1,
          swatchHex: cw.swatchHex,
        },
      ];
    });
    setJustAdded(true);
    setLiveStatus(`Added ${cw.name} size ${selectedSize} to your bag.`);
    window.setTimeout(() => setJustAdded(false), 1200);
  }, [selectedSize]);

  const handleToggleWishlist = useCallback(() => {
    const id = HOODIE_COLORWAYS[activeIndexRef.current].id;
    setWishlistIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const handleUpdateCartQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, qty: item.qty + delta } : item
        )
        .filter((item) => item.qty > 0)
    );
  }, []);

  const handleRemoveCartItem = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const handleOpenLookbook = useCallback(() => {
    setLookbookOpen(true);
    setActiveCameraPreset("spin");
    hoodieStageRef.current?.setCameraPreset("spin");
  }, []);

  const handleSelectCameraPreset = useCallback((preset: HoodieCameraPreset) => {
    setActiveCameraPreset(preset);
    hoodieStageRef.current?.setCameraPreset(preset);
  }, []);

  const handleSocialClick = useCallback((label: string) => {
    setSocialToast(`URBANX ${label} — @urbanx.atelier`);
    window.setTimeout(() => setSocialToast(null), 2200);
  }, []);

  const headlineParts = activeColorway.shortTitle.split(" ");
  const headlineLine1 = headlineParts[0] || "STREET";
  const headlineLine2 = headlineParts.slice(1).join(" ") || "HOODIE";

  return (
    <main
      ref={stageShellRef}
      className="urbanx-stage flex flex-col justify-between"
      style={{
        backgroundImage: buildUrbanxStudioBackground(
          activeColorway.bgTopRgb,
          activeColorway.bgGlowRgb,
          activeColorway.bgBottomRgb
        ),
      }}
    >
      {/* Layer 1: Architectural background studio watermark & warm upper-right light slash matching reference */}
      <div className="studio-beam" aria-hidden="true">
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          {/* Giant translucent dark B / X watermark lower-left behind floating hoodie */}
          <text
            x="175"
            y="865"
            fill="#ffffff"
            fillOpacity="0.042"
            fontFamily="Russo One, sans-serif"
            fontSize="560"
            letterSpacing="-14"
          >
            BX
          </text>
          {/* Warm soft geometric diagonal studio light slash behind upper-right shoulder */}
          <path
            d="M720 190 L985 190 L1185 590 L940 590 Z"
            fill="#ffffff"
            fillOpacity="0.068"
          />
        </svg>
      </div>

      {/* Layer 3: Top Navigation Header */}
      <UrbanxHeader
        activeCategory={activeCategory}
        cartCount={cartCount}
        onSelectCategory={handleSelectCategory}
        onOpenSearch={() => setActiveOverlay("search")}
        onOpenAccount={() => setActiveOverlay("account")}
        onOpenCart={() => setActiveOverlay("cart")}
      />

      {/* Layer 2: Full-Viewport Interactive 3D Depth-Relief Hoodie WebGL Canvas */}
      <div
        ref={canvasMountRef}
        className="urbanx-webgl-mount"
        aria-label={`Interactive 3D view of URBANX ${activeColorway.name} ${activeColorway.shortTitle}. Drag to tilt and inspect.`}
      />

      {/* Main 3-Zone Editorial Hero Grid (100% proportional across >= 640px viewports!) */}
      <div
        className="pointer-events-none relative z-[6] flex flex-1 flex-col justify-between sm:flex-row sm:items-stretch"
        style={{
          paddingLeft: "calc(44px * var(--s))",
          paddingRight: "calc(44px * var(--s))",
          paddingTop: "calc(16px * var(--s))",
          paddingBottom: "calc(28px * var(--s))",
        }}
      >
        {/* LEFT COLUMN: 01–04 Rail + Monumental Vertical HOODIES + Editorial Headline & Lookbook */}
        <div
          className="relative flex flex-col justify-between sm:flex-row sm:items-stretch"
          style={{ gap: "calc(22px * var(--s))" }}
        >
          {/* Sub-column A: 01–04 Drop Thumbnails + STREET STYLE FOREVER */}
          <div
            className="pointer-events-auto flex flex-row items-center justify-between sm:flex-col sm:items-start sm:justify-between"
            style={{
              paddingTop: "calc(30px * var(--s))",
              paddingBottom: "calc(56px * var(--s))",
            }}
          >
            <div
              className="flex flex-row sm:flex-col"
              style={{ gap: "calc(14px * var(--s))" }}
            >
              {RAIL_ITEMS.map((item, idx) => {
                const isActive = activeIndex === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectColorway(idx)}
                    aria-label={`Select drop ${item.indexLabel}: ${item.name}`}
                    className="ux-focus group flex cursor-pointer flex-col items-start bg-transparent text-left"
                    style={{ gap: "calc(5px * var(--s))" }}
                  >
                    <span
                      className={`tabular-nums font-semibold tracking-[0.06em] transition-colors ${
                        isActive ? "text-white" : "text-white/55 group-hover:text-white/85"
                      }`}
                      style={{ fontSize: "calc(11px * var(--s))" }}
                    >
                      {item.indexLabel}
                    </span>
                    <span
                      className={`flex items-center justify-center overflow-hidden bg-[#1b1c22]/88 transition-all ${
                        isActive
                          ? "ring-[1.5px] ring-[#ff914d] shadow-[0_0_20px_rgba(240,95,22,0.5)]"
                          : "border border-white/15 opacity-82 group-hover:border-white/40 group-hover:opacity-100"
                      }`}
                      style={{
                        width: "calc(62px * var(--s))",
                        height: "calc(62px * var(--s))",
                        borderRadius: "calc(10px * var(--s))",
                        padding: "calc(5px * var(--s))",
                      }}
                    >
                      {thumbnails[item.id] && (
                        <img
                          src={thumbnails[item.id]}
                          alt={item.name}
                          className="h-full w-full object-contain"
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* STREET STYLE FOREVER + fine hairline directly below 04 */}
            <div
              className="hidden select-none sm:flex sm:flex-col"
              style={{ gap: "calc(10px * var(--s))" }}
            >
              <div
                className="font-medium leading-[1.35] tracking-[0.12em] text-white/55"
                style={{ fontSize: "calc(10.5px * var(--s))" }}
              >
                STREET
                <br />
                STYLE
                <br />
                FOREVER
              </div>
              <div
                className="h-[1px] bg-white/25"
                style={{ width: "calc(28px * var(--s))" }}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Bottom-left horizontal Social Icons spanning cleanly under Rail & HOODIES */}
          <div
            className="pointer-events-auto hidden items-center sm:absolute sm:bottom-0 sm:left-0 sm:flex"
            style={{ gap: "calc(12px * var(--s))" }}
          >
            {[
              {
                name: "Instagram",
                path: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5.5A3.5 3.5 0 1 0 15.5 12 3.5 3.5 0 0 0 12 8.5zm5.2-2.2a.9.9 0 1 0 .9.9.9.9 0 0 0-.9-.9z",
              },
              {
                name: "Behance",
                path: "M3 7h5.5a2.5 2.5 0 0 1 0 5H3V7zm0 5h6a2.5 2.5 0 0 1 0 5H3v-5zm11-4h6M14 14.5c0-2 1.5-3.5 3.5-3.5s3.5 1.5 3.5 3.5h-7c0 2 1.5 3 3.5 3 1.4 0 2.5-.6 3-1.5",
              },
              {
                name: "YouTube",
                path: "M21.5 8.2a2.7 2.7 0 0 0-1.9-1.9C17.9 5.8 12 5.8 12 5.8s-5.9 0-7.6.5a2.7 2.7 0 0 0-1.9 1.9C2 9.9 2 12 2 12s0 2.1.5 3.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.6.5 7.6.5s5.9 0 7.6-.5a2.7 2.7 0 0 0 1.9-1.9c.5-1.7.5-3.8.5-3.8s0-2.1-.5-3.8zM10 15V9l5 3-5 3z",
              },
            ].map((soc) => (
              <button
                key={soc.name}
                type="button"
                aria-label={soc.name}
                onClick={() => handleSocialClick(soc.name)}
                className="ux-focus flex cursor-pointer items-center justify-center rounded-full border border-white/18 bg-white/[0.06] text-white/75 transition-colors hover:border-white/50 hover:text-white"
                style={{
                  width: "calc(32px * var(--s))",
                  height: "calc(32px * var(--s))",
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    width: "calc(13px * var(--s))",
                    height: "calc(13px * var(--s))",
                  }}
                  aria-hidden="true"
                >
                  <path d={soc.path} />
                </svg>
              </button>
            ))}
          </div>

          {/* Sub-column B: Monumental Vertical White HOODIES Display Typography */}
          <div
            aria-hidden="true"
            className="hidden select-none items-start justify-center sm:flex"
            style={{ paddingTop: "calc(22px * var(--s))" }}
          >
            <div
              className="vertical-hoodies-word text-white drop-shadow-[0_14px_34px_rgba(0,0,0,0.28)]"
              style={{ fontSize: "calc(114px * var(--s))" }}
            >
              HOODIES
            </div>
          </div>

          {/* Sub-column C: Editorial Headline, Copy, and Watch Lookbook CTA */}
          <div
            className="pointer-events-auto flex flex-col justify-start"
            style={{
              paddingTop: "calc(82px * var(--s))",
              paddingLeft: "calc(14px * var(--s))",
            }}
          >
            <div
              className="font-semibold tracking-[0.28em] text-white/85"
              style={{ fontSize: "calc(11.5px * var(--s))" }}
            >
              {activeColorway.collectionTag}
            </div>
            <h1
              className="font-display m-0 font-normal leading-[1.0] tracking-[0.02em] text-white"
              style={{
                fontSize: "calc(54px * var(--s))",
                marginTop: "calc(12px * var(--s))",
              }}
            >
              <span className="block">{headlineLine1}</span>
              <span className="block">{headlineLine2}</span>
            </h1>
            <p
              className="m-0 leading-[1.58] text-white/78"
              style={{
                fontSize: "calc(13.5px * var(--s))",
                marginTop: "calc(16px * var(--s))",
                maxWidth: "calc(262px * var(--s))",
              }}
            >
              {activeColorway.description}
            </p>

            {/* Watch Lookbook Glowing Play Button */}
            <button
              type="button"
              onClick={handleOpenLookbook}
              className="ux-focus group inline-flex w-fit cursor-pointer items-center bg-transparent text-left"
              style={{
                marginTop: "calc(30px * var(--s))",
                gap: "calc(16px * var(--s))",
              }}
            >
              <span
                className="flex items-center justify-center rounded-full border-2 bg-black/40 text-white transition-transform group-hover:scale-105"
                style={{
                  width: "calc(58px * var(--s))",
                  height: "calc(58px * var(--s))",
                  borderColor: activeColorway.accentHex,
                  boxShadow: `0 0 28px ${activeColorway.accentHex}90, inset 0 0 12px ${activeColorway.accentHex}35`,
                }}
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  className="ml-0.5"
                  style={{
                    width: "calc(15px * var(--s))",
                    height: "calc(15px * var(--s))",
                  }}
                  aria-hidden="true"
                >
                  <path d="M4 2.8v10.4L13.2 8 4 2.8z" />
                </svg>
              </span>
              <span
                className="font-display leading-[1.35] tracking-[0.12em] text-white/95"
                style={{ fontSize: "calc(12.5px * var(--s))" }}
              >
                WATCH
                <br />
                LOOKBOOK
              </span>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: Contiguous Purchase & Next-Drop Module */}
        <div className="mt-6 flex justify-center sm:mt-0 sm:items-stretch sm:justify-end">
          <PurchaseColumn
            activeIndex={activeIndex}
            activeColorway={activeColorway}
            selectedSize={selectedSize}
            isWishlisted={wishlistIds.includes(activeColorway.id)}
            justAdded={justAdded}
            thumbnails={thumbnails}
            onSelectColorway={handleSelectColorway}
            onSelectSize={setSelectedSize}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
            onStepDrop={handleStepDrop}
          />
        </div>
      </div>

      {/* Subtle social handle toast */}
      {socialToast && (
        <div
          role="status"
          className="fixed bottom-5 left-5 z-[30] rounded-full border border-white/15 bg-[#121318]/95 px-4 py-2 text-[12px] font-medium text-white shadow-xl"
        >
          {socialToast}
        </div>
      )}

      {/* Accessible live announcements */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {liveStatus}
      </p>

      {/* Interactive Overlays: Lookbook Turntable, Customise 3D, Cart Drawer, Search, Account */}
      <UrbanxOverlays
        activeOverlay={activeOverlay}
        lookbookOpen={lookbookOpen}
        activeCameraPreset={activeCameraPreset}
        activeColorway={activeColorway}
        customization={customization}
        cart={cart}
        wishlistIds={wishlistIds}
        thumbnails={thumbnails}
        onCloseOverlay={() => setActiveOverlay(null)}
        onCloseLookbook={() => {
          setLookbookOpen(false);
          setActiveCameraPreset("hero");
          hoodieStageRef.current?.setCameraPreset("hero");
        }}
        onSelectCameraPreset={handleSelectCameraPreset}
        onUpdateCustomization={setCustomization}
        onSelectColorway={handleSelectColorway}
        onUpdateCartQty={handleUpdateCartQty}
        onRemoveCartItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
      />
    </main>
  );
}
