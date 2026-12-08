import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  HERO_PRODUCTS,
  HOODIE_COLORWAYS,
  RAIL_ITEMS,
  buildUrbanxStudioBackground,
  type HoodieCustomization,
  type HoodieNavCategory,
  type HoodieSize,
} from "./config/hoodies";
import type { CatalogProduct, StorefrontPageId } from "./config/catalog";
import { WheelStepFilter } from "./utils/easing";
import {
  SILKY_EASE,
  SNAPPY_SPRING,
  SOFT_SPRING,
  TACTILE_SPRING,
  smoothScrollVertical,
} from "./utils/motion";
import { findCatalogProductById } from "./utils/navigation";
import { useBrowserNavigation } from "./hooks/useBrowserNavigation";
import { GarmentStage, type GarmentCameraPreset } from "./three/GarmentStage";
import { UrbanxHeader } from "./components/UrbanxHeader";
import { PurchaseColumn } from "./components/PurchaseColumn";
import {
  UrbanxOverlays,
  type ActiveOverlay,
  type CartItem,
} from "./components/UrbanxOverlays";
import { BrandStorefront } from "./components/BrandStorefront";
import type { PolicyPageId } from "./components/PolicyPage";
import { ProductDetailModal } from "./components/ProductDetailModal";
import {
  AccountModalDrawer,
  type AuthUser,
  type DrawerSection,
  type PlacedOrder,
} from "./components/AccountModalDrawer";
import {
  CheckoutModal,
  type CheckoutOrderPayload,
} from "./components/CheckoutModal";
import { StudioPreloader } from "./components/StudioPreloader";
import Text3DFlip from "./components/ui/text-3d-flip";

const ORDERS_STORAGE_KEY = "pehnawa_orders_v1";
const AUTH_SESSION_KEY = "pehnawa_auth_session_v1";

const INITIAL_CART: CartItem[] = [
  {
    key: "hero-hoodie::blood-orange::M",
    colorwayId: "blood-orange",
    name: "Blood Orange",
    shortTitle: "STREET HOODIE",
    size: "M",
    price: 4999,
    qty: 1,
    swatchHex: "#ea5b12",
    imageUrl: "/assets/hoodies/blood-orange.png",
    departmentLabel: "Core Street",
  },
  {
    key: "hero-jacket::obsidian-black::L",
    colorwayId: "hero-jacket::obsidian-black",
    name: "Obsidian Black",
    shortTitle: "BOMBER JACKET",
    size: "L",
    price: 6499,
    qty: 1,
    swatchHex: "#121317",
    departmentLabel: "Atelier Outerwear",
  },
];

function mapStorefrontPageToCategory(
  page: StorefrontPageId
): HoodieNavCategory {
  if (page === "men") return "Men";
  if (page === "women") return "Women";
  if (page === "boys" || page === "girls" || page === "toddlers") return "Kids";
  return "Collections";
}

export default function App() {
  const scrollRootRef = useRef<HTMLDivElement | null>(null);
  const stageShellRef = useRef<HTMLElement | null>(null);
  const storefrontRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const hoodieStageRef = useRef<GarmentStage | null>(null);
  const wheelFilterRef = useRef<WheelStepFilter>(new WheelStepFilter());
  const heroHandoffLockRef = useRef(false);

  const [activeProductIndex, setActiveProductIndex] = useState(0);
  const activeProductIndexRef = useRef(0);
  activeProductIndexRef.current = activeProductIndex;

  const [activeColorIndex, setActiveColorIndex] = useState(
    HERO_PRODUCTS[0].defaultColorIndex
  );
  const activeColorIndexRef = useRef(HERO_PRODUCTS[0].defaultColorIndex);
  activeColorIndexRef.current = activeColorIndex;

  const [activeCategory, setActiveCategory] = useState<HoodieNavCategory>("Men");
  const [selectedSize, setSelectedSize] = useState<HoodieSize>("M");
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [cart, setCart] = useState<CartItem[]>(INITIAL_CART);
  const [orders, setOrders] = useState<PlacedOrder[]>(() => {
    try {
      const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback to empty order list
    }
    return [];
  });
  const [loggedInUser, setLoggedInUser] = useState<AuthUser | null>(() => {
    try {
      const raw = window.localStorage.getItem(AUTH_SESSION_KEY);
      if (raw) {
        return JSON.parse(raw) as AuthUser;
      }
    } catch {
      // Fallback to logged out
    }
    return null;
  });
  const [justAdded, setJustAdded] = useState(false);

  const [cartPulseKey, setCartPulseKey] = useState(0);

  const [accountInitialSection, setAccountInitialSection] =
    useState<DrawerSection>("menu");
  const [inspectedCardSlotId, setInspectedCardSlotId] = useState<
    string | undefined
  >(undefined);
  const [activeCameraPreset, setActiveCameraPreset] =
    useState<GarmentCameraPreset>("hero");

  // Active vertical scroll helpers (window on mobile, scrollRootRef on desktop)
  const getActiveScrollY = useCallback((): number => {
    if (window.innerWidth < 640) {
      return window.scrollY;
    }
    return scrollRootRef.current?.scrollTop ?? 0;
  }, []);

  const getStorefrontTop = useCallback((): number => {
    const target = storefrontRef.current;
    if (!target) return 0;
    if (window.innerWidth < 640) {
      return Math.max(0, target.getBoundingClientRect().top + window.scrollY);
    }
    return target.offsetTop;
  }, []);

  const scrollToOffset = useCallback((top: number, duration = 0.62) => {
    const clampedTop = Math.max(0, top);
    const root = scrollRootRef.current;
    if (window.innerWidth < 640) {
      if (duration <= 0) {
        window.scrollTo({ top: clampedTop, behavior: "auto" });
      } else {
        smoothScrollVertical(window, clampedTop, duration);
      }
    } else if (root) {
      if (duration <= 0) {
        root.scrollTop = clampedTop;
      } else {
        smoothScrollVertical(root, clampedTop, duration);
      }
    }
  }, []);

  // Browser history synchronized route state (single source of truth for pages & overlays)
  const { route, routeRef, isPoppingRef, navigate, goBack } =
    useBrowserNavigation({
      getScrollY: getActiveScrollY,
      onPopRoute: ({ route: nextRoute, prevRoute, savedScrollY }) => {
        setActiveCategory(mapStorefrontPageToCategory(nextRoute.storefrontPage));

        if (prevRoute.lookbookOpen && !nextRoute.lookbookOpen) {
          hoodieStageRef.current?.setCameraPreset("hero");
          setActiveCameraPreset("hero");
        } else if (!prevRoute.lookbookOpen && nextRoute.lookbookOpen) {
          hoodieStageRef.current?.setCameraPreset("spin");
          setActiveCameraPreset("spin");
        }

        const pageChanged =
          prevRoute.section !== nextRoute.section ||
          prevRoute.storefrontPage !== nextRoute.storefrontPage ||
          prevRoute.productId !== nextRoute.productId ||
          prevRoute.policyPage !== nextRoute.policyPage;

        if (!pageChanged) return;

        window.requestAnimationFrame(() => {
          if (nextRoute.section === "hero") {
            scrollToOffset(0, 0.52);
          } else if (savedScrollY > 0) {
            scrollToOffset(savedScrollY, 0.44);
          } else {
            scrollToOffset(getStorefrontTop(), 0.48);
          }
        });
      },
    });

  const activeStorefrontPage = route.storefrontPage;
  const activeOverlay = route.overlay;
  const lookbookOpen = route.lookbookOpen;
  const activePolicyPage = route.policyPage;

  const selectedProductPage = useMemo(
    () => findCatalogProductById(route.productId),
    [route.productId]
  );
  const inspectedProduct = useMemo(
    () => findCatalogProductById(route.quickViewProductId),
    [route.quickViewProductId]
  );

  const activeOverlayRef = useRef<ActiveOverlay>(null);
  activeOverlayRef.current = activeOverlay;

  const inspectedProductRef = useRef<CatalogProduct | null>(null);
  inspectedProductRef.current = inspectedProduct;

  const lookbookOpenRef = useRef(false);
  lookbookOpenRef.current = lookbookOpen;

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
    for (const prod of HERO_PRODUCTS) {
      if (prod.useNativeColorTextures) {
        map[prod.id] =
          HOODIE_COLORWAYS[prod.defaultColorIndex]?.imageUrl ||
          HOODIE_COLORWAYS[0].imageUrl;
      } else if (prod.baseCutoutUrl) {
        map[prod.id] = prod.baseCutoutUrl;
      }
    }
    return map;
  });
  const thumbnailsRef = useRef(thumbnails);
  thumbnailsRef.current = thumbnails;

  const [liveStatus, setLiveStatus] = useState("");
  const [socialToast, setSocialToast] = useState<string | null>(null);

  // Real Hero Readiness State (3D WebGL textures + cutouts + fonts + window load)
  const [heroAssetsProgress, setHeroAssetsProgress] = useState({
    loaded: 0,
    total: 1,
    primaryReady: false,
  });
  const [fontsReady, setFontsReady] = useState(false);
  const [windowLoaded, setWindowLoaded] = useState(
    () => typeof document !== "undefined" && document.readyState === "complete"
  );
  const [heroPaintReady, setHeroPaintReady] = useState(false);
  const [loadSafetyReleased, setLoadSafetyReleased] = useState(false);
  const [preloaderVisible, setPreloaderVisible] = useState(true);
  const preloaderVisibleRef = useRef(true);
  preloaderVisibleRef.current = preloaderVisible;

  const activeProduct =
    HERO_PRODUCTS[activeProductIndex] ?? HERO_PRODUCTS[0];
  const activeColorway =
    HOODIE_COLORWAYS[activeColorIndex] ?? HOODIE_COLORWAYS[0];
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const isLastHeroDrop = activeProductIndex >= RAIL_ITEMS.length - 1;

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

    let lastScale = "";
    let rafId = 0;

    const updateScale = () => {
      const vw = shell.clientWidth || window.innerWidth;
      const vh = shell.clientHeight || window.innerHeight;
      const nextScale =
        vw < 640
          ? "0.85"
          : Math.max(0.46, Math.min(1.22, Math.min(vw / 1440, vh / 900))).toFixed(
              4
            );
      if (nextScale !== lastScale) {
        lastScale = nextScale;
        shell.style.setProperty("--s", nextScale);
      }
    };

    const scheduleScale = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        updateScale();
      });
    };

    updateScale();
    const ro = new ResizeObserver(scheduleScale);
    ro.observe(shell);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  // Mount interactive WebGL 3D relief GarmentStage once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const stage = new GarmentStage(mountEl, reducedMotion, {
      onReady: (thumbs) => {
        setThumbnails((prev) => ({ ...prev, ...thumbs }));
      },
      onBackgroundBlend: (topRgb, glowRgb, bottomRgb) => {
        applyStudioBackdrop(topRgb, glowRgb, bottomRgb);
      },
      onLoadProgress: (loaded, total, isPrimaryReady) => {
        setHeroAssetsProgress({
          loaded,
          total: Math.max(1, total),
          primaryReady: isPrimaryReady,
        });
      },
    });
    hoodieStageRef.current = stage;

    let rafId = 0;
    let lastW = 0;
    let lastH = 0;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      const width = Math.round(entry.contentRect.width);
      const height = Math.round(entry.contentRect.height);
      if (width <= 0 || height <= 0 || (width === lastW && height === lastH)) {
        return;
      }
      lastW = width;
      lastH = height;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        stage.updateViewport(width, height, false);
      });
    });
    ro.observe(mountEl);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      stage.dispose();
      hoodieStageRef.current = null;
    };
  }, [applyStudioBackdrop]);

  // Track web font loading, full document load, and a safety release ceiling
  useEffect(() => {
    let cancelled = false;

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) setFontsReady(true);
        })
        .catch(() => {
          if (!cancelled) setFontsReady(true);
        });
    } else {
      setFontsReady(true);
    }

    const onWindowLoad = () => {
      if (!cancelled) setWindowLoaded(true);
    };
    if (document.readyState === "complete") {
      setWindowLoaded(true);
    } else {
      window.addEventListener("load", onWindowLoad, { once: true });
    }

    // Safety fallback so a slow/blocked image can never trap the visitor
    const safetyTimer = window.setTimeout(() => {
      if (!cancelled) setLoadSafetyReleased(true);
    }, 8500);

    return () => {
      cancelled = true;
      window.removeEventListener("load", onWindowLoad);
      window.clearTimeout(safetyTimer);
    };
  }, []);

  const allHeroAssetsDone =
    heroAssetsProgress.total > 0 &&
    heroAssetsProgress.loaded >= heroAssetsProgress.total;

  // Wait 2 animation frames after textures + fonts finish so WebGL paints the crisp garment before revealing
  useEffect(() => {
    if (
      heroPaintReady ||
      !(
        (allHeroAssetsDone && fontsReady && windowLoaded) ||
        loadSafetyReleased
      )
    ) {
      return;
    }
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setHeroPaintReady(true);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [
    allHeroAssetsDone,
    fontsReady,
    windowLoaded,
    loadSafetyReleased,
    heroPaintReady,
  ]);

  const heroLoadPercent = loadSafetyReleased
    ? 100
    : Math.min(
        100,
        Math.round(
          (heroAssetsProgress.loaded / Math.max(1, heroAssetsProgress.total)) *
            85 +
            (fontsReady ? 10 : 0) +
            (windowLoaded ? 5 : 0)
        )
      );

  const handlePreloaderComplete = useCallback(() => {
    setPreloaderVisible(false);
  }, []);

  // Sync live studio customization
  useEffect(() => {
    hoodieStageRef.current?.applyCustomization(customization);
  }, [customization]);

  // Land directly on storefront/product/policy view on deep-link or reload
  useEffect(() => {
    if (routeRef.current.section !== "storefront") return;
    setActiveCategory(
      mapStorefrontPageToCategory(routeRef.current.storefrontPage)
    );
    const frameId = window.requestAnimationFrame(() => {
      scrollToOffset(getStorefrontTop(), 0);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [getStorefrontTop, routeRef, scrollToOffset]);

  // Keep browser history in sync when user manually scrolls from Hero into Storefront
  useEffect(() => {
    let timerId = 0;

    const handleScrollSectionSync = () => {
      if (isPoppingRef.current) return;
      if (timerId) window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        if (isPoppingRef.current) return;
        const curr = routeRef.current;
        if (
          curr.overlay !== null ||
          curr.lookbookOpen ||
          curr.quickViewProductId !== null
        ) {
          return;
        }
        const scrollY = getActiveScrollY();
        const storefrontTop = getStorefrontTop();
        if (storefrontTop <= 0) return;

        if (curr.section === "hero" && scrollY >= storefrontTop - 120) {
          navigate((prev) => ({ ...prev, section: "storefront" }));
        } else if (
          curr.section === "storefront" &&
          curr.storefrontPage === "overview" &&
          curr.productId === null &&
          curr.policyPage === null &&
          scrollY <= 32
        ) {
          navigate((prev) => ({ ...prev, section: "hero" }), { replace: true });
        }
      }, 140);
    };

    const root = scrollRootRef.current;
    window.addEventListener("scroll", handleScrollSectionSync, {
      passive: true,
    });
    root?.addEventListener("scroll", handleScrollSectionSync, {
      passive: true,
    });
    return () => {
      if (timerId) window.clearTimeout(timerId);
      window.removeEventListener("scroll", handleScrollSectionSync);
      root?.removeEventListener("scroll", handleScrollSectionSync);
    };
  }, [getActiveScrollY, getStorefrontTop, isPoppingRef, navigate, routeRef]);

  // Open & close overlays cleanly through browser history
  const openOverlay = useCallback(
    (overlay: Exclude<ActiveOverlay, null>) => {
      navigate((prev) => ({ ...prev, overlay }));
    },
    [navigate]
  );

  const closeOverlay = useCallback(() => {
    goBack((prev) => ({ ...prev, overlay: null }));
  }, [goBack]);

  const handleOpenQuickView = useCallback(
    (product: CatalogProduct, cardSlotId?: string) => {
      setInspectedCardSlotId(cardSlotId);
      navigate((prev) => ({ ...prev, quickViewProductId: product.id }));
    },
    [navigate]
  );

  const handleCloseQuickView = useCallback(() => {
    goBack((prev) => ({ ...prev, quickViewProductId: null }));
  }, [goBack]);

  const handleCloseLookbook = useCallback(() => {
    setActiveCameraPreset("hero");
    hoodieStageRef.current?.setCameraPreset("hero");
    goBack((prev) => ({ ...prev, lookbookOpen: false }));
  }, [goBack]);

  // Framer Motion smooth vertical scroll into Storefront
  const scrollToStorefront = useCallback(
    (page?: StorefrontPageId) => {
      navigate((prev) => ({
        ...prev,
        section: "storefront",
        storefrontPage: page ?? prev.storefrontPage,
        productId: null,
        policyPage: null,
        overlay: null,
        quickViewProductId: null,
      }));
      if (page) {
        setActiveCategory(mapStorefrontPageToCategory(page));
      }
      window.requestAnimationFrame(() => {
        scrollToOffset(getStorefrontTop(), 0.78);
      });
    },
    [getStorefrontTop, navigate, scrollToOffset]
  );

  // Framer Motion smooth vertical scroll back to 3D Hero
  const scrollToHero = useCallback(() => {
    navigate((prev) => ({
      ...prev,
      section: "hero",
      productId: null,
      policyPage: null,
      overlay: null,
      quickViewProductId: null,
    }));
    scrollToOffset(0, 0.78);
  }, [navigate, scrollToOffset]);

  // Switch between the 5 distinct 3D Hero products
  const handleSelectProduct = useCallback(
    (nextProdIdx: number, explicitDir?: 1 | -1) => {
      const len = HERO_PRODUCTS.length;
      const target = ((nextProdIdx % len) + len) % len;
      const prev = activeProductIndexRef.current;
      const prod = HERO_PRODUCTS[target];
      const nextColor = prod.defaultColorIndex;
      const dir: 1 | -1 = explicitDir ?? (target >= prev ? 1 : -1);

      setActiveProductIndex(target);
      setActiveColorIndex(nextColor);
      hoodieStageRef.current?.setProductAndColor(target, nextColor, dir);
      setLiveStatus(
        `Switched to ${prod.shortTitle} in ${HOODIE_COLORWAYS[nextColor].name}.`
      );

      if ((scrollRootRef.current?.scrollTop ?? 0) > 24) {
        scrollToHero();
      }
    },
    [scrollToHero]
  );

  // Recolor the CURRENTLY ACTIVE 3D Hero product to the chosen right-side swatch
  const handleSelectColorway = useCallback(
    (nextColorIdx: number) => {
      const len = HOODIE_COLORWAYS.length;
      const targetColor = ((nextColorIdx % len) + len) % len;
      const prevColor = activeColorIndexRef.current;
      const currProdIdx = activeProductIndexRef.current;
      if (targetColor !== prevColor) {
        const dir: 1 | -1 = targetColor > prevColor ? 1 : -1;
        setActiveColorIndex(targetColor);
        hoodieStageRef.current?.setProductAndColor(
          currProdIdx,
          targetColor,
          dir
        );
        setLiveStatus(
          `Recolored ${HERO_PRODUCTS[currProdIdx].shortTitle} to ${HOODIE_COLORWAYS[targetColor].name}.`
        );
      }
      if ((scrollRootRef.current?.scrollTop ?? 0) > 24) {
        scrollToHero();
      }
    },
    [scrollToHero]
  );

  const handleStepDrop = useCallback(
    (dir: -1 | 1) => {
      const len = HERO_PRODUCTS.length;
      const next = (activeProductIndexRef.current + dir + len) % len;
      handleSelectProduct(next, dir);
    },
    [handleSelectProduct]
  );

  // Scroll progression: step through all 5 distinct 3D hero items (01 -> 05),
  // then smoothly glide down into the Light Clothing Brand Storefront via Framer Motion!
  useEffect(() => {
    const root = scrollRootRef.current;
    if (!root) return;

    const onWheel = (e: WheelEvent) => {
      if (preloaderVisibleRef.current) {
        e.preventDefault();
        return;
      }
      if (
        window.innerWidth < 640 ||
        activeOverlayRef.current !== null ||
        inspectedProductRef.current !== null
      ) {
        return;
      }

      const scrollTop = root.scrollTop;
      const isInHero = scrollTop <= 16;

      if (!isInHero) {
        return;
      }

      const dominantDelta =
        Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(dominantDelta) < 0.5) return;

      const scrollingDown = dominantDelta > 0;
      const currIdx = activeProductIndexRef.current;
      const lastRailIdx = RAIL_ITEMS.length - 1;

      if (heroHandoffLockRef.current) {
        e.preventDefault();
        return;
      }

      if (scrollingDown) {
        if (currIdx < lastRailIdx) {
          e.preventDefault();
          const step = wheelFilterRef.current.feed(e);
          if (step > 0) {
            const nextIdx = Math.min(lastRailIdx, currIdx + 1);
            handleSelectProduct(nextIdx, 1);
          }
        } else {
          e.preventDefault();
          const step = wheelFilterRef.current.feed(e);
          if (step > 0) {
            heroHandoffLockRef.current = true;
            scrollToStorefront();
            window.setTimeout(() => {
              heroHandoffLockRef.current = false;
            }, 680);
          }
        }
      } else {
        if (currIdx > 0) {
          e.preventDefault();
          const step = wheelFilterRef.current.feed(e);
          if (step < 0) {
            const prevIdx = Math.max(0, currIdx - 1);
            handleSelectProduct(prevIdx, -1);
          }
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (inspectedProductRef.current !== null) {
          handleCloseQuickView();
          return;
        }
        if (activeOverlayRef.current !== null) {
          closeOverlay();
          return;
        }
        if (lookbookOpenRef.current) {
          handleCloseLookbook();
          return;
        }
      }
      if (
        preloaderVisibleRef.current ||
        activeOverlayRef.current !== null ||
        inspectedProductRef.current !== null
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      if (root.scrollTop <= 16) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          handleStepDrop(1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          handleStepDrop(-1);
        }
      }
    };

    root.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      root.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [
    closeOverlay,
    handleCloseLookbook,
    handleCloseQuickView,
    handleSelectProduct,
    handleStepDrop,
    scrollToStorefront,
  ]);

  const handleSelectCategory = useCallback(
    (cat: HoodieNavCategory) => {
      setActiveCategory(cat);
      if (cat === "Customise") {
        navigate((prev) => ({
          ...prev,
          section: "hero",
          overlay: "customise",
          productId: null,
          policyPage: null,
          quickViewProductId: null,
        }));
        scrollToOffset(0, 0.65);
      } else if (cat === "Men") {
        scrollToStorefront("men");
      } else if (cat === "Women") {
        scrollToStorefront("women");
      } else if (cat === "Kids") {
        scrollToStorefront("boys");
      } else if (cat === "Collections") {
        scrollToStorefront("overview");
      }
    },
    [navigate, scrollToOffset, scrollToStorefront]
  );

  const handleSelectStorefrontPage = useCallback(
    (page: StorefrontPageId) => {
      setActiveCategory(mapStorefrontPageToCategory(page));
      navigate((prev) => ({
        ...prev,
        section: "storefront",
        storefrontPage: page,
        productId: null,
        policyPage: null,
        overlay: null,
        quickViewProductId: null,
      }));
      window.requestAnimationFrame(() => {
        scrollToOffset(getStorefrontTop(), 0.62);
      });
    },
    [getStorefrontTop, navigate, scrollToOffset]
  );

  const handleOpenProductPage = useCallback(
    (product: CatalogProduct) => {
      navigate((prev) => ({
        ...prev,
        section: "storefront",
        productId: product.id,
        policyPage: null,
        overlay: null,
        quickViewProductId: null,
      }));
      window.requestAnimationFrame(() => {
        scrollToOffset(getStorefrontTop(), 0.56);
      });
    },
    [getStorefrontTop, navigate, scrollToOffset]
  );

  const handleCloseProductPage = useCallback(() => {
    goBack((prev) => ({
      ...prev,
      section: "storefront",
      productId: null,
    }));
  }, [goBack]);

  const handleOpenPolicyPage = useCallback(
    (policy: PolicyPageId) => {
      navigate((prev) => ({
        ...prev,
        section: "storefront",
        policyPage: policy,
        productId: null,
        overlay: null,
        quickViewProductId: null,
      }));
      window.requestAnimationFrame(() => {
        scrollToOffset(getStorefrontTop(), 0.56);
      });
    },
    [getStorefrontTop, navigate, scrollToOffset]
  );

  const handleClosePolicyPage = useCallback(() => {
    goBack((prev) => ({
      ...prev,
      section: "storefront",
      policyPage: null,
    }));
  }, [goBack]);

  const handleAddToCart = useCallback(() => {
    const prod = HERO_PRODUCTS[activeProductIndexRef.current];
    const cw = HOODIE_COLORWAYS[activeColorIndexRef.current];
    const thumbs = thumbnailsRef.current;

    const tintedImg =
      thumbs[`${prod.id}::${cw.id}`] ||
      (prod.useNativeColorTextures ? thumbs[cw.id] : thumbs[prod.id]) ||
      cw.imageUrl;

    const key = `${prod.id}::${cw.id}::${selectedSize}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          key,
          colorwayId: `${prod.id}::${cw.id}`,
          name: cw.name,
          shortTitle: prod.shortTitle,
          size: selectedSize,
          price: prod.price,
          qty: 1,
          swatchHex: cw.swatchHex,
          imageUrl: tintedImg,
          departmentLabel: prod.departmentLabel,
        },
      ];
    });
    setCartPulseKey((k) => k + 1);
    setJustAdded(true);
    setLiveStatus(
      `Added ${prod.shortTitle} (${cw.name}, size ${selectedSize}) to your bag.`
    );
    window.setTimeout(() => setJustAdded(false), 1200);
  }, [selectedSize]);

  const handleAddCatalogProductToCart = useCallback(
    (
      product: CatalogProduct,
      size: string,
      colorName: string,
      swatchHex: string,
      previewImageUrl?: string
    ) => {
      const key = `${product.id}::${colorName}::${size}`;
      const resolvedImageUrl = previewImageUrl || product.imageUrl;
      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key
              ? { ...i, qty: i.qty + 1, imageUrl: resolvedImageUrl }
              : i
          );
        }
        return [
          ...prev,
          {
            key,
            colorwayId: product.id,
            name: colorName,
            shortTitle: product.name,
            size,
            price: product.price,
            qty: 1,
            swatchHex,
            imageUrl: resolvedImageUrl,
            departmentLabel: product.departmentLabel,
          },
        ];
      });
      setCartPulseKey((k) => k + 1);
      setLiveStatus(`Added ${product.name} (${size}) to your bag.`);
      setSocialToast(`Added to Bag — ${product.name} (${size})`);
      window.setTimeout(() => setSocialToast(null), 2000);
    },
    []
  );

  const handleToggleHeroWishlist = useCallback(() => {
    const id = HERO_PRODUCTS[activeProductIndexRef.current].id;
    setWishlistIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const handleToggleProductWishlist = useCallback((id: string) => {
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

  const handleCompleteCheckoutOrder = useCallback(
    (payload: CheckoutOrderPayload) => {
      const placed: PlacedOrder = {
        id: payload.orderRef,
        placedAt: new Date().toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        status: `Confirmed · ${payload.deliveryMethodLabel}`,
        total: payload.total,
        items: payload.items,
        shippingAddress: payload.shippingAddress,
        paymentMethodLabel: payload.paymentMethodLabel,
        deliveryMethodLabel: payload.deliveryMethodLabel,
        estimatedDelivery: payload.estimatedDelivery,
        discount: payload.discount,
      };
      setOrders((prev) => {
        const next = [placed, ...prev];
        try {
          window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
      setCart([]);
      setLiveStatus(`Order #${payload.orderRef} confirmed.`);
      setSocialToast(`Order #${payload.orderRef} confirmed`);
      window.setTimeout(() => setSocialToast(null), 2800);
    },
    []
  );

  const handleOpenLookbook = useCallback(() => {
    navigate((prev) => ({ ...prev, lookbookOpen: true }));
    setActiveCameraPreset("spin");
    hoodieStageRef.current?.setCameraPreset("spin");
  }, [navigate]);

  const handleSelectCameraPreset = useCallback((preset: GarmentCameraPreset) => {
    setActiveCameraPreset(preset);
    hoodieStageRef.current?.setCameraPreset(preset);
  }, []);

  const handleSocialClick = useCallback((label: string) => {
    setSocialToast(`PEHNAWA COLLECTIONS ${label} — @pehnawacollections`);
    window.setTimeout(() => setSocialToast(null), 2200);
  }, []);

  const headlineParts = activeProduct.shortTitle.split(" ");
  const headlineLine1 = headlineParts[0] || "STREET";
  const headlineLine2 = headlineParts.slice(1).join(" ") || "HOODIE";

  return (
    <MotionConfig reducedMotion="user" transition={{ ease: SILKY_EASE }}>
      <motion.div
        layoutScroll
        ref={scrollRootRef}
        className="urbanx-scroll-root"
      >
        {/* ================================================================ */}
        {/* HERO SECTION: 5 DISTINCT 3D GARMENTS WITH LIVE SWATCH RECOLORING */}
        {/* ================================================================ */}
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
          {/* Layer 1: Architectural background studio watermark & warm upper-right light slash */}
          <div className="studio-beam" aria-hidden="true">
            <svg
              viewBox="0 0 1440 900"
              preserveAspectRatio="xMidYMid slice"
              className="h-full w-full"
            >
              <text
                x="175"
                y="865"
                fill="#ffffff"
                fillOpacity="0.042"
                fontFamily="Russo One, sans-serif"
                fontSize="560"
                letterSpacing="-14"
              >
                PC
              </text>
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
            cartPulseKey={cartPulseKey}
            loggedInUserName={loggedInUser?.name ?? null}
            onLogoClick={scrollToHero}
            onSelectCategory={handleSelectCategory}
            onOpenSearch={() => openOverlay("search")}
            onOpenAccount={() => {
              setAccountInitialSection("menu");
              openOverlay("account");
            }}
            onOpenCart={() => openOverlay("cart")}
          />

          {/* Layer 2: Full-Viewport Interactive 3D Garment WebGL Canvas */}
          <div
            ref={canvasMountRef}
            className="urbanx-webgl-mount"
            aria-label={`Interactive 3D view of PEHNAWA COLLECTIONS ${activeColorway.name} ${activeProduct.shortTitle}. Drag to tilt and inspect.`}
          />

          {/* Main 3-Zone Editorial Hero Grid */}
          <div
            className="pointer-events-none relative z-[6] flex flex-1 flex-col justify-between sm:flex-row sm:items-stretch"
            style={{
              paddingLeft: "calc(44px * var(--s))",
              paddingRight: "calc(44px * var(--s))",
              paddingTop: "calc(16px * var(--s))",
              paddingBottom: "calc(28px * var(--s))",
            }}
          >
            {/* Mobile-only open 3D garment stage window so the full-100svh WebGL canvas animates unclipped behind UI */}
            <div
              aria-hidden="true"
              className="h-[54svh] min-h-[345px] max-h-[455px] shrink-0 sm:hidden"
            />

            {/* LEFT COLUMN: 01–05 Product Rail + Monumental Vertical Word + Editorial Headline */}
            <div
              className="relative flex flex-col justify-between sm:flex-row sm:items-stretch"
              style={{ gap: "calc(22px * var(--s))" }}
            >
              {/* Sub-column A: 01–05 Distinct Product Thumbnails + STREET STYLE FOREVER */}
              <motion.div
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.56, ease: SILKY_EASE }}
                className="pointer-events-auto flex flex-col items-stretch justify-between gap-4 pt-1 pb-1 sm:items-start sm:gap-0 sm:pt-[calc(18px*var(--s))] sm:pb-[calc(46px*var(--s))]"
              >
                <div
                  className="flex flex-row justify-between sm:flex-col sm:justify-start"
                  style={{ gap: "calc(10px * var(--s))" }}
                >
                  {RAIL_ITEMS.map((item, idx) => {
                    const isActive = activeProductIndex === idx;
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        whileHover={{ x: 2, scale: 1.03 }}
                        whileTap={{ scale: 0.94 }}
                        transition={TACTILE_SPRING}
                        onClick={() => handleSelectProduct(idx)}
                        aria-label={`Select item ${item.indexLabel}: ${item.shortTitle}`}
                        className="ux-focus group flex cursor-pointer flex-col items-start bg-transparent text-left"
                        style={{ gap: "calc(4px * var(--s))" }}
                      >
                        <span
                          className={`tabular-nums font-semibold tracking-[0.06em] transition-colors ${
                            isActive
                              ? "text-white"
                              : "text-white/55 group-hover:text-white/85"
                          }`}
                          style={{ fontSize: "calc(10.5px * var(--s))" }}
                        >
                          {item.indexLabel}
                        </span>
                        <span
                          className={`relative flex items-center justify-center overflow-hidden bg-[#1e2027]/92 transition-opacity ${
                            isActive
                              ? "opacity-100"
                              : "border border-white/15 opacity-90 group-hover:border-white/40 group-hover:opacity-100"
                          }`}
                          style={{
                            width: "calc(54px * var(--s))",
                            height: "calc(54px * var(--s))",
                            borderRadius: "calc(9px * var(--s))",
                            padding: "calc(4px * var(--s))",
                          }}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="hero-rail-active"
                              transition={SNAPPY_SPRING}
                              className="pointer-events-none absolute inset-0 ring-[1.6px] ring-inset ring-[#ff914d]"
                              style={{ borderRadius: "calc(9px * var(--s))" }}
                            />
                          )}
                          {thumbnails[item.id] && (
                            <img
                              src={thumbnails[item.id]}
                              alt={item.shortTitle}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-contain"
                            />
                          )}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* STREET STYLE FOREVER + fine hairline */}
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

                {/* Mobile-only Colour Selector directly below production thumbnails */}
                <div className="flex flex-col gap-2.5 pt-2 sm:hidden">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[12px] font-medium text-white/70">
                      Colour :
                    </span>
                    <div className="overflow-hidden">
                      <AnimatePresence mode="wait">
                        <motion.span
                          key={activeColorway.id}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.2, ease: SILKY_EASE }}
                          className="inline-block text-[13.5px] font-semibold text-white"
                        >
                          {activeColorway.name}
                        </motion.span>
                      </AnimatePresence>
                    </div>
                  </div>
                  <div
                    role="radiogroup"
                    aria-label="Select garment colour"
                    className="flex items-center gap-3.5"
                  >
                    {HOODIE_COLORWAYS.map((cw, idx) => {
                      const selected = idx === activeColorIndex;
                      return (
                        <motion.button
                          key={cw.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={cw.name}
                          title={cw.name}
                          whileHover={{ scale: 1.12 }}
                          whileTap={{ scale: 0.92 }}
                          transition={TACTILE_SPRING}
                          onClick={() => handleSelectColorway(idx)}
                          className="ux-focus relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full p-[3px]"
                        >
                          {selected ? (
                            <motion.span
                              layoutId="hero-color-ring-mobile"
                              transition={SNAPPY_SPRING}
                              className="pointer-events-none absolute inset-0 rounded-full ring-[1.8px] ring-white"
                            />
                          ) : (
                            <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-white/25" />
                          )}
                          <span
                            className="h-full w-full rounded-full"
                            style={{ backgroundColor: cw.swatchHex }}
                          />
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Mobile-only Horizontal Monumental Category Word below colour buttons */}
                <div
                  className="mt-3 select-none pt-2 sm:hidden"
                  style={{ perspective: "900px" }}
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeProduct.verticalWord}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25, ease: SILKY_EASE }}
                    >
                      <Text3DFlip
                        as="div"
                        className="font-display flex-nowrap whitespace-nowrap leading-[0.88] tracking-[0.04em] drop-shadow-[0_14px_34px_rgba(0,0,0,0.28)]"
                        textClassName="text-white"
                        flipTextClassName="text-[#ffd4b8]"
                        rotateDirection="top"
                        staggerDuration={0.03}
                        staggerFrom="first"
                        transition={{
                          type: "spring",
                          damping: 25,
                          stiffness: 160,
                        }}
                        triggerOnMount
                        style={{ fontSize: "clamp(42px, 14vw, 66px)" }}
                      >
                        {activeProduct.verticalWord}
                      </Text3DFlip>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>

              {/* Bottom-left horizontal Social Icons */}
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
                  <motion.button
                    key={soc.name}
                    type="button"
                    aria-label={soc.name}
                    whileHover={{ scale: 1.12, y: -2 }}
                    whileTap={{ scale: 0.92 }}
                    transition={TACTILE_SPRING}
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
                  </motion.button>
                ))}
              </div>

              {/* Sub-column B: Monumental Vertical White Garment Category Typography with MagicUI Text3DFlip */}
              <div
                className="relative hidden shrink-0 select-none sm:block"
                style={{
                  width: "calc(96px * var(--s))",
                  minHeight: "calc(460px * var(--s))",
                }}
              >
                <div
                  className="pointer-events-auto cursor-pointer"
                  style={{
                    position: "absolute",
                    top: "calc(22px * var(--s))",
                    left: "calc(92px * var(--s))",
                    transformOrigin: "top left",
                    transform: "rotate(90deg)",
                    perspective: "900px",
                  }}
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeProduct.verticalWord}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25, ease: SILKY_EASE }}
                    >
                      <Text3DFlip
                        as="div"
                        className="font-display flex-nowrap whitespace-nowrap leading-[0.82] tracking-[0.04em] drop-shadow-[0_14px_34px_rgba(0,0,0,0.28)]"
                        textClassName="text-white"
                        flipTextClassName="text-[#ffd4b8]"
                        rotateDirection="top"
                        staggerDuration={0.03}
                        staggerFrom="first"
                        transition={{
                          type: "spring",
                          damping: 25,
                          stiffness: 160,
                        }}
                        triggerOnMount
                        style={{ fontSize: "calc(114px * var(--s))" }}
                      >
                        {activeProduct.verticalWord}
                      </Text3DFlip>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              {/* Sub-column C: Editorial Headline, Copy, and Watch Lookbook CTA */}
              <div
                className="pointer-events-auto flex flex-col justify-start pt-0 pl-0 sm:pt-[calc(82px*var(--s))] sm:pl-[calc(14px*var(--s))]"
              >
                <div className="order-2 mt-7 sm:order-1 sm:mt-0">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeProduct.id}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.34, ease: SILKY_EASE }}
                    >
                      <div
                        className="font-semibold tracking-[0.28em] text-white/85"
                        style={{ fontSize: "calc(11.5px * var(--s))" }}
                      >
                        {activeProduct.collectionTag}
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
                        {activeProduct.description}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Watch Lookbook Glowing Play Button */}
                <motion.button
                  type="button"
                  whileHover={{ x: 3 }}
                  whileTap={{ scale: 0.96 }}
                  transition={TACTILE_SPRING}
                  onClick={handleOpenLookbook}
                  className="ux-focus group order-1 mt-3 inline-flex w-fit cursor-pointer items-center bg-transparent text-left sm:order-2 sm:mt-[calc(30px*var(--s))]"
                  style={{
                    gap: "calc(16px * var(--s))",
                  }}
                >
                  <motion.span
                    whileHover={{ scale: 1.07 }}
                    transition={TACTILE_SPRING}
                    className="flex items-center justify-center rounded-full border-2 bg-black/40 text-white"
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
                  </motion.span>
                  <span
                    className="font-display leading-[1.35] tracking-[0.12em] text-white/95"
                    style={{ fontSize: "calc(12.5px * var(--s))" }}
                  >
                    WATCH
                    <br />
                    LOOKBOOK
                  </span>
                </motion.button>
              </div>
            </div>

            {/* RIGHT COLUMN: Contiguous Purchase & Next-Drop Module */}
            <div className="mt-6 flex justify-center sm:mt-0 sm:items-stretch sm:justify-end">
              <PurchaseColumn
                activeProductIndex={activeProductIndex}
                activeProduct={activeProduct}
                activeColorIndex={activeColorIndex}
                activeColorway={activeColorway}
                selectedSize={selectedSize}
                isWishlisted={wishlistIds.includes(activeProduct.id)}
                justAdded={justAdded}
                thumbnails={thumbnails}
                onSelectProduct={handleSelectProduct}
                onSelectColorway={handleSelectColorway}
                onSelectSize={setSelectedSize}
                onAddToCart={handleAddToCart}
                onToggleWishlist={handleToggleHeroWishlist}
                onStepDrop={handleStepDrop}
              />
            </div>
          </div>

          {/* Bottom-Center Scroll Progression & Direct Storefront Entry Cue */}
          <AnimatePresence>
            {!lookbookOpen && (
              <motion.div
                key="hero-scroll-cue"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                transition={SOFT_SPRING}
                className="pointer-events-auto absolute bottom-5 left-1/2 z-[8] hidden -translate-x-1/2 sm:block"
              >
                <motion.button
                  type="button"
                  whileHover={{ y: -2, scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={TACTILE_SPRING}
                  onClick={() => scrollToStorefront("overview")}
                  className={`ux-focus inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
                    isLastHeroDrop
                      ? "border-white/50 bg-white text-[#101116] shadow-[0_8px_28px_rgba(255,255,255,0.22)] hover:opacity-90"
                      : "border-white/18 bg-[#101116]/82 text-white/85 hover:border-white/45 hover:text-white"
                  }`}
                >
                  <span className="tabular-nums">
                    {isLastHeroDrop
                      ? `All ${HERO_PRODUCTS.length} Hero Items Viewed · Scroll Down for Storefront`
                      : `Scroll ${String(
                          Math.min(activeProductIndex + 1, HERO_PRODUCTS.length)
                        ).padStart(2, "0")} / ${String(
                          HERO_PRODUCTS.length
                        ).padStart(2, "0")} · Explore All Brands`}
                  </span>
                  <motion.span
                    animate={{ y: [0, 2.5, 0] }}
                    transition={{
                      duration: 1.8,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="inline-flex"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </motion.span>
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* ================================================================ */}
        {/* LIGHT MULTI-PAGE CLOTHING BRAND STOREFRONT (BELOW 5 HERO ITEMS)  */}
        {/* ================================================================ */}
        <div ref={storefrontRef}>
          <BrandStorefront
            scrollContainerRef={scrollRootRef}
            activePage={activeStorefrontPage}
            selectedProductPage={selectedProductPage}
            activePolicyPage={activePolicyPage}
            cartCount={cartCount}
            cartPulseKey={cartPulseKey}
            wishlistIds={wishlistIds}
            loggedInUserName={loggedInUser?.name ?? null}
            onSelectPage={handleSelectStorefrontPage}
            onReturnToHero={scrollToHero}
            onOpenSearch={() => openOverlay("search")}
            onOpenAccount={() => {
              setAccountInitialSection("menu");
              openOverlay("account");
            }}
            onOpenCart={() => openOverlay("cart")}
            onInspectProduct={(prod, cardSlotId) => {
              handleOpenQuickView(prod, cardSlotId);
            }}
            onOpenProductPage={handleOpenProductPage}
            onCloseProductPage={handleCloseProductPage}
            onOpenPolicyPage={handleOpenPolicyPage}
            onClosePolicyPage={handleClosePolicyPage}
            onQuickAddToCart={handleAddCatalogProductToCart}
            onBuyNowProduct={(prod, size, colorName, swatchHex, previewUrl) => {
              handleAddCatalogProductToCart(
                prod,
                size,
                colorName,
                swatchHex,
                previewUrl
              );
              openOverlay("checkout");
            }}
            onToggleWishlist={handleToggleProductWishlist}
          />
        </div>

        {/* Smooth Framer Motion status / add-to-bag toast */}
        <AnimatePresence>
          {socialToast && (
            <motion.div
              key={socialToast}
              role="status"
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={SOFT_SPRING}
              className="fixed bottom-5 left-5 z-[50] rounded-full border border-white/15 bg-[#121318]/95 px-4 py-2 text-[12px] font-medium text-white shadow-xl"
            >
              {socialToast}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Accessible live announcements */}
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {liveStatus}
        </p>

        {/* Interactive Overlays: Lookbook Turntable, Customise 3D, Cart Drawer, Search */}
        <UrbanxOverlays
          activeOverlay={activeOverlay}
          lookbookOpen={lookbookOpen}
          activeCameraPreset={activeCameraPreset}
          activeColorway={activeColorway}
          customization={customization}
          cart={cart}
          wishlistIds={wishlistIds}
          thumbnails={thumbnails}
          onCloseOverlay={closeOverlay}
          onCloseLookbook={handleCloseLookbook}
          onSelectCameraPreset={handleSelectCameraPreset}
          onUpdateCustomization={setCustomization}
          onSelectHeroProduct={(idx) => handleSelectProduct(idx)}
          onSelectColorway={handleSelectColorway}
          onSelectCatalogProduct={(prod) => {
            handleOpenProductPage(prod);
          }}
          onUpdateCartQty={handleUpdateCartQty}
          onRemoveCartItem={handleRemoveCartItem}
          onProceedToCheckout={() => openOverlay("checkout")}
        />

        {/* Login Modal (logged out) & Multi-Option Account Drawer (logged in) */}
        <AccountModalDrawer
          isOpen={activeOverlay === "account"}
          initialSection={accountInitialSection}
          user={loggedInUser}
          orders={orders}
          wishlistIds={wishlistIds}
          cartCount={cartCount}
          onClose={closeOverlay}
          onLoginSuccess={(nextUser) => {
            setLoggedInUser(nextUser);
            try {
              window.localStorage.setItem(
                AUTH_SESSION_KEY,
                JSON.stringify(nextUser)
              );
            } catch {
              // Ignore storage quota errors
            }
            setSocialToast(
              nextUser.name && nextUser.name !== "Member"
                ? `Signed in as ${nextUser.name}`
                : `Signed in with ${nextUser.phone}`
            );
            window.setTimeout(() => setSocialToast(null), 2600);
          }}
          onUpdateUser={(updatedUser) => {
            setLoggedInUser(updatedUser);
            try {
              window.localStorage.setItem(
                AUTH_SESSION_KEY,
                JSON.stringify(updatedUser)
              );
            } catch {
              // Ignore storage quota errors
            }
          }}
          onLogout={() => {
            setLoggedInUser(null);
            try {
              window.localStorage.removeItem(AUTH_SESSION_KEY);
            } catch {
              // Ignore storage errors
            }
            setSocialToast("Signed out of your account");
            window.setTimeout(() => setSocialToast(null), 2400);
          }}
          onOpenCart={() => openOverlay("cart")}
          onSelectHeroProduct={(idx) => handleSelectProduct(idx)}
          onSelectColorway={handleSelectColorway}
          onSelectCatalogProduct={(prod) => {
            handleOpenProductPage(prod);
          }}
          onToggleWishlist={handleToggleProductWishlist}
        />
      </motion.div>

      {/* Product Detail Modal mounted outside scrollRootRef for exact viewport layoutRoot shared transitions */}
      <ProductDetailModal
        product={inspectedProduct}
        cardSlotId={inspectedCardSlotId}
        isWishlisted={
          inspectedProduct ? wishlistIds.includes(inspectedProduct.id) : false
        }
        onClose={handleCloseQuickView}
        onToggleWishlist={handleToggleProductWishlist}
        onAddToCart={handleAddCatalogProductToCart}
      />

      {/* Full Multi-Section Checkout Modal mounted outside scrollRootRef */}
      <CheckoutModal
        isOpen={activeOverlay === "checkout"}
        cart={cart}
        thumbnails={thumbnails}
        user={loggedInUser}
        onClose={closeOverlay}
        onBackToCart={() =>
          navigate((prev) => ({ ...prev, overlay: "cart" }), { replace: true })
        }
        onCompleteOrder={handleCompleteCheckoutOrder}
        onViewOrders={() => {
          setAccountInitialSection("orders");
          navigate((prev) => ({ ...prev, overlay: "account" }), {
            replace: true,
          });
        }}
      />

      {/* Minimal Interactive Preloader — waits until 3D Hero textures & fonts are fully loaded */}
      {preloaderVisible && (
        <StudioPreloader
          progress={heroLoadPercent}
          isHeroReady={heroPaintReady}
          onComplete={handlePreloaderComplete}
        />
      )}
    </MotionConfig>
  );
}
