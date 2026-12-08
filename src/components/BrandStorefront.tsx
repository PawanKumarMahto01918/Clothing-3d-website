import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  Mail,
  MapPin,
  Menu,
  Plus,
  Search,
  ShoppingBag,
  Tag,
  User,
  X,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
} from "motion/react";
import { SmoothImage } from "./SmoothImage";
import { Gallery, coverflow } from "./CoverflowGallery";
import { ProductDetailPage } from "./ProductDetailPage";
import {
  POLICY_TABS,
  PolicyPage,
  STORE_INFO,
  type PolicyPageId,
} from "./PolicyPage";
import {
  ALL_DRESS_CATEGORIES,
  BRAND_HOUSES,
  CAMPAIGN_SLIDES,
  CATALOG_PRODUCTS,
  EDITORIAL_IMAGES,
  OFFER_BANNERS,
  SIZE_CHARTS,
  STOREFRONT_PAGES,
  type BrandLineId,
  type CatalogProduct,
  type DepartmentId,
  type DressCategory,
  type StorefrontPageId,
} from "../config/catalog";
import { formatInr } from "../config/hoodies";
import {
  SHARED_MODAL_SPRING,
  SILKY_EASE,
  SNAPPY_SPRING,
  TACTILE_SPRING,
  smoothScrollHorizontalBy,
  smoothScrollVertical,
} from "../utils/motion";

interface BrandStorefrontProps {
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  activePage: StorefrontPageId;
  selectedProductPage: CatalogProduct | null;
  activePolicyPage: PolicyPageId | null;
  cartCount: number;
  cartPulseKey: number;
  wishlistIds: string[];
  loggedInUserName: string | null;
  onSelectPage: (page: StorefrontPageId) => void;
  onReturnToHero: () => void;
  onOpenSearch: () => void;
  onOpenAccount: () => void;
  onOpenCart: () => void;
  onInspectProduct: (product: CatalogProduct, cardSlotId?: string) => void;
  onOpenProductPage: (product: CatalogProduct) => void;
  onCloseProductPage: () => void;
  onOpenPolicyPage: (policy: PolicyPageId) => void;
  onClosePolicyPage: () => void;
  onQuickAddToCart: (
    product: CatalogProduct,
    size: string,
    colorName: string,
    swatchHex: string,
    previewImageUrl?: string
  ) => void;
  onBuyNowProduct: (
    product: CatalogProduct,
    size: string,
    colorName: string,
    swatchHex: string,
    previewImageUrl?: string
  ) => void;
  onToggleWishlist: (productId: string) => void;
}

const DEPARTMENT_CAROUSEL_ITEMS: Array<{
  id: StorefrontPageId;
  label: string;
  meta: string;
  imageUrl: string;
  imagePosition: string;
}> = [
  {
    id: "men",
    label: "Men",
    meta: "S – XXL",
    imageUrl: EDITORIAL_IMAGES.men,
    imagePosition: "center 18%",
  },
  {
    id: "women",
    label: "Women",
    meta: "XS – XL",
    imageUrl: EDITORIAL_IMAGES.womenSlip,
    imagePosition: "center 22%",
  },
  {
    id: "boys",
    label: "Boys",
    meta: "4Y – 14Y",
    imageUrl: EDITORIAL_IMAGES.boys,
    imagePosition: "center 18%",
  },
  {
    id: "girls",
    label: "Girls",
    meta: "4Y – 14Y",
    imageUrl: EDITORIAL_IMAGES.girlsSundress,
    imagePosition: "center 20%",
  },
  {
    id: "toddlers",
    label: "Kids & Toddlers",
    meta: "6M – 5Y",
    imageUrl: EDITORIAL_IMAGES.toddlerCardigan,
    imagePosition: "center 22%",
  },
  {
    id: "ethnic",
    label: "Ethnic & Festive",
    meta: "All Ages",
    imageUrl: EDITORIAL_IMAGES.ethnic,
    imagePosition: "center 20%",
  },
];

/* Zero-Shift Image-First Production Card with Synchronized Motion Shared-Layout Shell & Image Frame */
const ProductionCard: React.FC<{
  product: CatalogProduct;
  cardSlotId: string;
  isWishlisted: boolean;
  onInspect: () => void;
  onQuickAdd: () => void;
  onToggleWishlist: () => void;
}> = ({
  product,
  cardSlotId,
  isWishlisted,
  onInspect,
  onQuickAdd,
  onToggleWishlist,
}) => {
  const [added, setAdded] = useState(false);

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    onQuickAdd();
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1000);
  };

  return (
    <article
      onClick={onInspect}
      className="group flex cursor-pointer flex-col"
    >
      {/* Pure 3:4 Studio Production Photo Card — persistent base stays visible in grid while layoutId layer expands into modal */}
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#efede8] ring-1 ring-transparent transition-colors duration-200 group-hover:ring-black/15">
        {/* Persistent base photograph so the card never disappears behind the modal */}
        <SmoothImage
          src={product.imageUrl}
          alt={`${product.brandLineName} ${product.name}`}
          className={`pointer-events-none select-none ${
            product.imageFit === "contain"
              ? "object-contain p-8"
              : "object-cover"
          }`}
          style={{
            objectPosition: product.imagePosition || "center center",
          }}
        />

        {/* Shared-element Motion layer that expands cleanly into the ProductDetailModal */}
        <motion.div
          layoutId={`product-card-${cardSlotId}`}
          transition={SHARED_MODAL_SPRING}
          style={{ borderRadius: 12 }}
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <motion.div
            layoutId={`product-image-${cardSlotId}`}
            transition={SHARED_MODAL_SPRING}
            className="relative h-full w-full"
          >
            <img
              src={product.imageUrl}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              draggable={false}
              loading="lazy"
              decoding="async"
              className={`h-full w-full select-none ${
                product.imageFit === "contain"
                  ? "object-contain p-8"
                  : "object-cover"
              }`}
              style={{
                objectPosition: product.imagePosition || "center center",
              }}
            />
          </motion.div>
        </motion.div>

        {/* Crisp Top-Left Offer Tag (only on discounted styles) */}
        {product.offerBadge && (
          <span className="pointer-events-none absolute top-3 left-3 z-10 rounded-md bg-[#111216]/90 px-2 py-0.5 text-[10px] font-bold tracking-[0.08em] text-white uppercase">
            {product.offerBadge}
          </span>
        )}

        {/* Minimal Floating Wishlist */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.88 }}
          animate={isWishlisted ? { scale: [1, 1.15, 1] } : { scale: 1 }}
          transition={TACTILE_SPRING}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist();
          }}
          aria-label={isWishlisted ? "Remove from wishlist" : "Save item"}
          aria-pressed={isWishlisted}
          className={`ux-focus absolute top-3 right-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 ${
            isWishlisted
              ? "bg-[#111216] text-white"
              : "bg-white/88 text-[#111216] opacity-90 hover:bg-white"
          }`}
        >
          <Heart
            className="h-4 w-4"
            fill={isWishlisted ? "currentColor" : "none"}
          />
        </motion.button>

        {/* Hover Slide-Up Quick Add Bar */}
        <div className="absolute right-3 bottom-3 left-3 z-10 translate-y-2 opacity-0 transition-all duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleAdd}
            className="ux-focus flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#111216]/92 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-[#f05f16]"
          >
            {added ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>Quick Add</span>
              </>
            )}
          </motion.button>
        </div>
      </div>

      {/* Prominent Brand Label + Title + Swatches + Offer Pricing */}
      <div className="mt-3 flex items-start justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <div className="truncate text-[10.5px] font-bold tracking-[0.12em] text-[#6d7079] uppercase">
            {product.brandLineName}
          </div>
          <h3 className="mt-0.5 truncate text-[14px] font-semibold text-[#111216]">
            {product.name}
          </h3>
          <div className="mt-1 flex items-center gap-1.5">
            {product.altSwatches.map((sw) => (
              <span
                key={sw.name}
                title={sw.name}
                className="h-2.5 w-2.5 rounded-full border border-black/15"
                style={{ backgroundColor: sw.hex }}
              />
            ))}
            <span className="ml-1 truncate text-[11.5px] text-[#6d7079]">
              {product.departmentLabel}
            </span>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="tabular-nums text-[14px] font-semibold text-[#111216]">
            {formatInr(product.price)}
          </div>
          {product.originalPrice && (
            <div className="tabular-nums text-[11px] font-medium text-[#8a8d96] line-through">
              {formatInr(product.originalPrice)}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

/* Reusable Gliding Horizontal Carousel Strip (Static vertical position — zero scroll shift) */
const HorizontalCarousel: React.FC<{
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
}> = ({ title, eyebrow, children }) => {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const slide = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(300, el.clientWidth * 0.78);
    smoothScrollHorizontalBy(el, dir * distance, 0.58);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          {eyebrow && (
            <div className="text-xs font-medium text-[#6d7079]">{eyebrow}</div>
          )}
          <h2 className="font-display mt-1 text-2xl font-normal tracking-tight text-[#111216] sm:text-3xl">
            {title}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.9 }}
            transition={TACTILE_SPRING}
            type="button"
            onClick={() => slide(-1)}
            aria-label={`Scroll ${title} left`}
            className="ux-focus flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-black/12 bg-white text-[#111216] transition-colors hover:border-[#111216]"
          >
            <ChevronLeft className="h-4 w-4" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.9 }}
            transition={TACTILE_SPRING}
            type="button"
            onClick={() => slide(1)}
            aria-label={`Scroll ${title} right`}
            className="ux-focus flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-black/12 bg-white text-[#111216] transition-colors hover:border-[#111216]"
          >
            <ChevronRight className="h-4 w-4" />
          </motion.button>
        </div>
      </div>

      <motion.div
        layoutScroll
        ref={trackRef}
        className="ux-no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto overflow-y-hidden overscroll-x-contain pb-2"
      >
        {children}
      </motion.div>
    </div>
  );
};

export const BrandStorefront: React.FC<BrandStorefrontProps> = ({
  scrollContainerRef,
  activePage,
  selectedProductPage,
  activePolicyPage,
  cartCount,
  cartPulseKey,
  wishlistIds,
  loggedInUserName,
  onSelectPage,
  onReturnToHero,
  onOpenSearch,
  onOpenAccount,
  onOpenCart,
  onOpenProductPage,
  onCloseProductPage,
  onOpenPolicyPage,
  onClosePolicyPage,
  onQuickAddToCart,
  onBuyNowProduct,
  onToggleWishlist,
}) => {
  const userFirstName = loggedInUserName?.trim().split(/\s+/)[0] || null;
  const [slideIdx, setSlideIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);

  const [selectedDeptFilter, setSelectedDeptFilter] = useState<
    DepartmentId | "all"
  >("all");
  const [selectedBrandFilter, setSelectedBrandFilter] = useState<
    BrandLineId | "all"
  >("all");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<
    DressCategory | "all"
  >("all");
  const [offersOnly, setOffersOnly] = useState(false);
  const [promoCopied, setPromoCopied] = useState(false);
  const [activeSizeChart, setActiveSizeChart] = useState<DepartmentId>("men");
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterState, setNewsletterState] = useState<
    "idle" | "error" | "subscribed"
  >("idle");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile hamburger menu on resize to desktop or Escape key
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false);
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

  // Smooth spring scroll progress bar tied directly to the page scroll container
  const { scrollYProgress } = useScroll({
    container: scrollContainerRef,
  });
  const smoothScrollProgress = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  // Preload all campaign slide photos so crossfades never flash empty background
  useEffect(() => {
    for (const slide of CAMPAIGN_SLIDES) {
      const img = new Image();
      img.src = slide.imageUrl;
    }
  }, []);

  // Auto-advance editorial campaign carousel on Overview page
  useEffect(() => {
    if (
      activePage !== "overview" ||
      carouselPaused ||
      selectedProductPage ||
      activePolicyPage
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % CAMPAIGN_SLIDES.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [activePage, carouselPaused, selectedProductPage, activePolicyPage]);

  const currentPageMeta =
    STOREFRONT_PAGES.find((p) => p.id === activePage) ?? STOREFRONT_PAGES[0];

  const scrollToLightGrid = () => {
    window.requestAnimationFrame(() => {
      const gridEl = document.getElementById("urbanx-light-grid");
      const root = scrollContainerRef.current;
      if (!gridEl) return;
      if (window.innerWidth < 640) {
        smoothScrollVertical(
          window,
          gridEl.getBoundingClientRect().top + window.scrollY - 72,
          0.68
        );
      } else if (root) {
        const targetTop =
          gridEl.getBoundingClientRect().top -
          root.getBoundingClientRect().top +
          root.scrollTop -
          72;
        smoothScrollVertical(root, targetTop, 0.68);
      }
    });
  };

  const handlePageSwitch = (nextPage: StorefrontPageId) => {
    setMobileMenuOpen(false);
    setSelectedCategoryFilter("all");
    setSelectedBrandFilter("all");
    setSelectedDeptFilter("all");
    setOffersOnly(false);
    onCloseProductPage();
    onClosePolicyPage();
    onSelectPage(nextPage);
  };

  const handleSelectBrandLabel = (brandId: BrandLineId) => {
    setSelectedBrandFilter(brandId);
    setSelectedDeptFilter("all");
    setSelectedCategoryFilter("all");
    setOffersOnly(false);
    onCloseProductPage();
    onClosePolicyPage();
    onSelectPage("overview");
    scrollToLightGrid();
  };

  const handleShowOffersOnly = () => {
    setOffersOnly(true);
    setSelectedDeptFilter("all");
    setSelectedBrandFilter("all");
    setSelectedCategoryFilter("all");
    onCloseProductPage();
    onClosePolicyPage();
    onSelectPage("overview");
    scrollToLightGrid();
  };

  const handleCopyPromoCode = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText("PEHNAWA15").catch(() => {});
    }
    setPromoCopied(true);
    window.setTimeout(() => setPromoCopied(false), 1800);
  };

  const displayedProducts = useMemo(() => {
    let list = [...CATALOG_PRODUCTS];

    if (activePage === "ethnic") {
      list = list.filter((p) => p.isEthnic || p.category === "Ethnic & Festive");
      if (selectedDeptFilter !== "all") {
        list = list.filter((p) => p.department === selectedDeptFilter);
      }
      if (selectedBrandFilter !== "all") {
        list = list.filter((p) => p.brandLine === selectedBrandFilter);
      }
    } else if (currentPageMeta.departmentFilter) {
      list = list.filter(
        (p) => p.department === currentPageMeta.departmentFilter
      );
      if (selectedCategoryFilter !== "all") {
        list = list.filter((p) => p.category === selectedCategoryFilter);
      }
      if (selectedBrandFilter !== "all") {
        list = list.filter((p) => p.brandLine === selectedBrandFilter);
      }
    } else {
      if (selectedDeptFilter !== "all") {
        list = list.filter((p) => p.department === selectedDeptFilter);
      }
      if (selectedBrandFilter !== "all") {
        list = list.filter((p) => p.brandLine === selectedBrandFilter);
      }
      if (selectedCategoryFilter !== "all") {
        list = list.filter((p) => p.category === selectedCategoryFilter);
      }
    }

    if (offersOnly) {
      list = list.filter((p) => p.originalPrice !== undefined);
    }

    return list;
  }, [
    activePage,
    currentPageMeta.departmentFilter,
    selectedDeptFilter,
    selectedBrandFilter,
    selectedCategoryFilter,
    offersOnly,
  ]);

  const departmentCategories = useMemo(() => {
    if (!currentPageMeta.departmentFilter) return ALL_DRESS_CATEGORIES;
    const set = new Set<DressCategory>();
    for (const p of CATALOG_PRODUCTS) {
      if (p.department === currentPageMeta.departmentFilter) {
        set.add(p.category);
      }
    }
    return ALL_DRESS_CATEGORIES.filter((c) => set.has(c));
  }, [currentPageMeta.departmentFilter]);

  const featuredCarouselItems = useMemo(() => {
    return [
      CATALOG_PRODUCTS.find((p) => p.id === "nike-air-court-hightops"),
      CATALOG_PRODUCTS.find((p) => p.id === "adidas-originals-track-jacket"),
      CATALOG_PRODUCTS.find((p) => p.id === "puma-rsx-motorsport-sneakers"),
      CATALOG_PRODUCTS.find((p) => p.id === "levis-vintage-trucker-jacket"),
      CATALOG_PRODUCTS.find((p) => p.id === "zara-khaki-trench-coat"),
      CATALOG_PRODUCTS.find((p) => p.id === "manyavar-velvet-bandhgala"),
      CATALOG_PRODUCTS.find((p) => p.id === "women-banarasi-anarkali"),
    ].filter((x): x is CatalogProduct => Boolean(x));
  }, []);

  const coverflowGalleryItems = useMemo(() => {
    const picked: CatalogProduct[] = [];
    const seenBrands = new Set<string>();
    const seenIds = new Set<string>();

    // First pass: pick one flagship look from each brand house
    for (const p of CATALOG_PRODUCTS) {
      if (!seenBrands.has(p.brandLine) && p.imageFit !== "contain") {
        picked.push(p);
        seenBrands.add(p.brandLine);
        seenIds.add(p.id);
      }
    }

    // Second pass: top up to 11 varied editorial styles across departments
    for (const p of CATALOG_PRODUCTS) {
      if (picked.length >= 11) break;
      if (!seenIds.has(p.id)) {
        picked.push(p);
        seenIds.add(p.id);
      }
    }

    return picked;
  }, []);

  const overviewGridProducts = useMemo(() => {
    const isUnfilteredOverview =
      activePage === "overview" &&
      !offersOnly &&
      selectedDeptFilter === "all" &&
      selectedBrandFilter === "all" &&
      selectedCategoryFilter === "all";
    if (!isUnfilteredOverview) return displayedProducts;
    const featuredIds = new Set(featuredCarouselItems.map((p) => p.id));
    return displayedProducts.filter((p) => !featuredIds.has(p.id));
  }, [
    activePage,
    displayedProducts,
    featuredCarouselItems,
    offersOnly,
    selectedBrandFilter,
    selectedCategoryFilter,
    selectedDeptFilter,
  ]);

  const activeBrandHouse = useMemo(
    () => BRAND_HOUSES.find((b) => b.id === selectedBrandFilter) ?? null,
    [selectedBrandFilter]
  );

  const hasActiveOverviewFilters =
    offersOnly ||
    selectedDeptFilter !== "all" ||
    selectedBrandFilter !== "all" ||
    selectedCategoryFilter !== "all";

  const activeSlide = CAMPAIGN_SLIDES[slideIdx] ?? CAMPAIGN_SLIDES[0];
  const activeChart =
    SIZE_CHARTS.find((c) => c.id === activeSizeChart) ?? SIZE_CHARTS[0];

  return (
    <section
      aria-label="PEHNAWA COLLECTIONS Fashion Storefront"
      className="relative w-full bg-[#f8f7f4] text-[#111216]"
    >
      {/* Sticky Crisp Light Navigation Bar — pinned cleanly at top:0 on mobile, tablet & desktop */}
      <div className="sticky top-0 z-[40] w-full border-b border-black/[0.08] bg-[#f8f7f4]/96 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-8 lg:px-12">
          {/* Left: Mobile Hamburger + Brand Return Button */}
          <div className="flex min-w-0 items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              transition={TACTILE_SPRING}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="ux-focus flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/12 bg-white text-[#111216] transition-colors hover:border-[#111216] lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={TACTILE_SPRING}
              onClick={() => {
                setMobileMenuOpen(false);
                onReturnToHero();
              }}
              className="ux-focus inline-flex min-w-0 shrink cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-[#111216] transition-opacity hover:opacity-75 sm:gap-2"
            >
              <ArrowUp className="h-3.5 w-3.5 shrink-0 text-[#f05f16]" />
              <span className="font-display tracking-[0.06em]">
                PEHNAWA
                <span className="hidden sm:inline"> COLLECTIONS</span>
              </span>
            </motion.button>
          </div>

          {/* Center: Desktop Department Tabs */}
          <nav
            aria-label="Storefront departments"
            className="ux-no-scrollbar hidden items-center gap-1 overflow-x-auto py-1 lg:flex"
          >
            {STOREFRONT_PAGES.map((page) => {
              const active =
                !selectedProductPage &&
                !activePolicyPage &&
                page.id === activePage;
              return (
                <motion.button
                  key={page.id}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handlePageSwitch(page.id)}
                  className={`ux-focus relative shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "text-white"
                      : "text-[#585b63] hover:text-[#111216]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="light-nav-active"
                      transition={SNAPPY_SPRING}
                      className="absolute inset-0 rounded-lg bg-[#111216]"
                    />
                  )}
                  <span className="relative z-10">{page.navLabel}</span>
                </motion.button>
              );
            })}
          </nav>

          {/* Right: Search, Account, Cart */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              transition={TACTILE_SPRING}
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSearch();
              }}
              aria-label="Search catalog"
              className="ux-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-white text-[#111216] transition-colors hover:border-[#111216]"
            >
              <Search className="h-4 w-4" />
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              transition={TACTILE_SPRING}
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAccount();
              }}
              aria-label={
                userFirstName ? `Account (${userFirstName})` : "Sign In"
              }
              className={`ux-focus inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-xs font-semibold transition-colors sm:px-3 ${
                userFirstName
                  ? "border-[#111216] bg-[#111216] text-white hover:bg-[#23252c]"
                  : "border-black/10 bg-white text-[#111216] hover:border-[#111216]"
              }`}
            >
              {userFirstName ? (
                <>
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#f05f16] text-[10px] font-bold text-white">
                    {userFirstName[0]?.toUpperCase()}
                  </span>
                  <span className="hidden md:inline">{userFirstName}</span>
                </>
              ) : (
                <>
                  <User className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Sign In</span>
                </>
              )}
            </motion.button>
            <motion.button
              key={cartPulseKey}
              data-urbanx-cart-target="true"
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenCart();
              }}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              initial={cartPulseKey > 0 ? { scale: 1 } : false}
              animate={
                cartPulseKey > 0 ? { scale: [1, 1.09, 1] } : { scale: 1 }
              }
              transition={{ duration: 0.26, ease: SILKY_EASE }}
              className="ux-focus inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[#f05f16] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#ff7226] sm:gap-2 sm:px-4"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="tabular-nums">{cartCount}</span>
            </motion.button>
          </div>
        </div>

        {/* Spring-driven scroll progress bar (desktop/tablet only) */}
        <motion.div
          aria-hidden="true"
          style={{
            scaleX: smoothScrollProgress,
            transformOrigin: "left center",
          }}
          className="pointer-events-none absolute right-0 bottom-0 left-0 hidden h-[2px] bg-[#f05f16] sm:block"
        />

        {/* Mobile Hamburger Navigation Dropdown anchored directly beneath the sticky top bar */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.div
                key="mobile-nav-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: SILKY_EASE }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-x-0 top-14 bottom-0 z-[38] bg-black/45 backdrop-blur-[2px] lg:hidden"
              />
              <motion.div
                key="mobile-nav-drawer"
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22, ease: SILKY_EASE }}
                className="absolute top-full right-0 left-0 z-[45] max-h-[calc(100svh-3.5rem)] overflow-y-auto border-b border-black/10 bg-[#f8f7f4] px-4 pt-4 pb-6 shadow-2xl sm:px-6 lg:hidden"
              >
                <div className="text-[10.5px] font-semibold tracking-[0.16em] text-[#6d7079] uppercase">
                  Departments
                </div>

                <nav
                  aria-label="Mobile storefront departments"
                  className="mt-2.5 space-y-1"
                >
                  {STOREFRONT_PAGES.map((page) => {
                    const active =
                      !selectedProductPage &&
                      !activePolicyPage &&
                      page.id === activePage;
                    return (
                      <button
                        key={page.id}
                        type="button"
                        onClick={() => handlePageSwitch(page.id)}
                        className={`ux-focus flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-4 text-left text-sm font-medium transition-colors ${
                          active
                            ? "bg-[#111216] font-semibold text-white"
                            : "bg-white text-[#111216] hover:bg-black/[0.04]"
                        }`}
                      >
                        <span>{page.navLabel}</span>
                        <ArrowRight
                          className={`h-3.5 w-3.5 ${
                            active ? "text-[#f05f16]" : "text-[#8a8d96]"
                          }`}
                        />
                      </button>
                    );
                  })}
                </nav>

                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-black/10 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onReturnToHero();
                    }}
                    className="ux-focus inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-black/12 bg-white text-xs font-semibold text-[#111216]"
                  >
                    <ArrowUp className="h-3.5 w-3.5 text-[#f05f16]" />
                    <span>3D Hero Studio</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAccount();
                    }}
                    className="ux-focus inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-black/12 bg-white text-xs font-semibold text-[#111216]"
                  >
                    <User className="h-3.5 w-3.5 text-[#f05f16]" />
                    <span>{userFirstName ? userFirstName : "Sign In"}</span>
                  </button>
                </div>

                <div className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-[#6d7079]">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f05f16]" />
                  <span>{STORE_INFO.fullAddress}</span>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Animated Minimalist Brand & Offer Marquee Strip */}
      <div className="overflow-hidden border-b border-black/[0.06] bg-white py-2.5">
        <div className="urbanx-marquee flex w-max items-center gap-10 text-[11px] font-semibold tracking-[0.18em] text-[#585b63] uppercase">
          {[...Array(2)].map((_, copy) => (
            <div key={copy} className="flex items-center gap-10">
              <span className="text-[#111216]">Nike</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#111216]">Adidas</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#111216]">Puma</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#111216]">Zara</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#111216]">Levi&apos;s</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#111216]">Ralph Lauren</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#111216]">Manyavar</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#111216]">Fabindia</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#f05f16]">Flat 30% Off Season Drop</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#f05f16]">
                Extra 15% Off Code PEHNAWA15
              </span>
              <span aria-hidden="true">·</span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Page View (Pure opacity transition — zero vertical shift) */}
      <AnimatePresence mode="wait">
        <motion.div
          key={
            selectedProductPage
              ? `product-${selectedProductPage.id}`
              : activePolicyPage
                ? `policy-${activePolicyPage}`
                : activePage
          }
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: SILKY_EASE }}
          className="mx-auto max-w-[1400px] px-4 py-10 sm:px-8 sm:py-14 lg:px-12"
        >
          {/* ========================================================== */}
          {/* COMPLETE DEDICATED PRODUCT DETAIL PAGE                     */}
          {/* ========================================================== */}
          {selectedProductPage ? (
            <ProductDetailPage
              product={selectedProductPage}
              previousPageLabel={currentPageMeta.navLabel}
              wishlistIds={wishlistIds}
              onBack={onCloseProductPage}
              onNavigateDepartment={handlePageSwitch}
              onSelectProduct={onOpenProductPage}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onQuickAddToCart}
              onBuyNow={onBuyNowProduct}
            />
          ) : activePolicyPage ? (
            <PolicyPage
              activePolicy={activePolicyPage}
              previousPageLabel={currentPageMeta.navLabel}
              onSelectPolicy={onOpenPolicyPage}
              onBack={onClosePolicyPage}
            />
          ) : (
            <>
              {/* ========================================================== */}
              {/* OVERVIEW PAGE: CAMPAIGN + OFFERS + BRANDS + CAROUSELS + GRID */}
              {/* ========================================================== */}
              {activePage === "overview" && (
            <div className="space-y-16 sm:space-y-20">
              {/* CAROUSEL 1: Full-Bleed Animated Editorial Campaign Banner (Static wrapper, zero scroll jump) */}
              <div
                onMouseEnter={() => setCarouselPaused(true)}
                onMouseLeave={() => setCarouselPaused(false)}
                className="relative min-h-[520px] w-full overflow-hidden rounded-2xl bg-[#efede8] lg:min-h-[620px]"
              >
                {/* Full-Bleed Production Photography — seamless 0.5s crossfade, zero blank splash */}
                <AnimatePresence initial={false} mode="sync">
                  <motion.img
                    key={activeSlide.id}
                    src={activeSlide.imageUrl}
                    alt={activeSlide.title}
                    referrerPolicy="no-referrer"
                    initial={{ opacity: 0, scale: 1.04 }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                      transition: {
                        opacity: { duration: 0.5, ease: SILKY_EASE },
                        scale: { duration: 5.2, ease: "linear" },
                      },
                    }}
                    exit={{
                      opacity: 0,
                      transition: { duration: 0.5, ease: SILKY_EASE },
                    }}
                    className="absolute inset-0 h-full w-full object-cover"
                    style={{ objectPosition: activeSlide.imagePosition }}
                  />
                </AnimatePresence>

                {/* Minimal Top Meta Inside Image */}
                <div className="relative z-10 flex items-center justify-between px-7 pt-6 text-xs font-medium text-white sm:px-10 sm:pt-8">
                  <span className="tabular-nums">
                    0{slideIdx + 1} / 0{CAMPAIGN_SLIDES.length}
                  </span>
                  <span>PEHNAWA COLLECTIONS · 2026</span>
                </div>

                {/* Bottom Overlay Text + CTA + Slide Controls Directly Inside Full Image */}
                <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col justify-between gap-6 p-7 sm:p-10 lg:flex-row lg:items-end">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSlide.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.26, ease: SILKY_EASE }}
                      className="max-w-xl"
                    >
                      <div className="overflow-hidden">
                        <motion.div
                          initial={{ y: "100%", opacity: 0 }}
                          animate={{ y: "0%", opacity: 1 }}
                          transition={{
                            duration: 0.42,
                            ease: SILKY_EASE,
                          }}
                          className="text-xs font-semibold tracking-[0.16em] text-[#ff8e4f] uppercase"
                        >
                          {activeSlide.eyebrow}
                        </motion.div>
                      </div>
                      <div className="mt-2 overflow-hidden">
                        <motion.h2
                          initial={{ y: "100%", opacity: 0 }}
                          animate={{ y: "0%", opacity: 1 }}
                          transition={{
                            duration: 0.52,
                            delay: 0.06,
                            ease: SILKY_EASE,
                          }}
                          className="font-display text-4xl leading-[1.03] font-normal text-white sm:text-5xl lg:text-6xl [text-wrap:balance]"
                        >
                          {activeSlide.title}
                        </motion.h2>
                      </div>
                      <motion.button
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.42,
                          delay: 0.14,
                          ease: SILKY_EASE,
                        }}
                        whileHover={{ x: 4 }}
                        whileTap={{ scale: 0.96 }}
                        type="button"
                        onClick={() => handlePageSwitch(activeSlide.targetPage)}
                        className="ux-focus mt-5 inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-white px-6 py-3 text-xs font-semibold text-[#111216] transition-colors hover:bg-[#f05f16] hover:text-white"
                      >
                        <span>{activeSlide.ctaLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </motion.button>
                    </motion.div>
                  </AnimatePresence>

                  {/* Timed Progress Bars & Prev/Next Arrows on Bottom Right */}
                  <div className="flex w-full items-center gap-4 lg:w-[320px]">
                    <div className="flex flex-1 items-center gap-2">
                      {CAMPAIGN_SLIDES.map((s, idx) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSlideIdx(idx)}
                          aria-label={`View ${s.title}`}
                          className="ux-focus relative h-1 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/30"
                        >
                          {idx < slideIdx && (
                            <span className="absolute inset-0 rounded-full bg-white/70" />
                          )}
                          {idx === slideIdx && (
                            <motion.span
                              key={`prog-${s.id}-${carouselPaused ? "p" : "r"}`}
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: carouselPaused ? 0.5 : 1 }}
                              transition={{
                                duration: carouselPaused ? 0.2 : 5.2,
                                ease: "linear",
                              }}
                              style={{ transformOrigin: "left center" }}
                              className="absolute inset-0 rounded-full bg-white"
                            />
                          )}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.9 }}
                        transition={TACTILE_SPRING}
                        onClick={() =>
                          setSlideIdx(
                            (prev) =>
                              (prev - 1 + CAMPAIGN_SLIDES.length) %
                              CAMPAIGN_SLIDES.length
                          )
                        }
                        aria-label="Previous slide"
                        className="ux-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-black/35 text-white backdrop-blur-xs transition-colors hover:border-white hover:bg-white hover:text-[#111216]"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </motion.button>
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.9 }}
                        transition={TACTILE_SPRING}
                        onClick={() =>
                          setSlideIdx(
                            (prev) => (prev + 1) % CAMPAIGN_SLIDES.length
                          )
                        }
                        aria-label="Next slide"
                        className="ux-focus flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-black/35 text-white backdrop-blur-xs transition-colors hover:border-white hover:bg-white hover:text-[#111216]"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </motion.button>
                    </div>
                  </div>
                </div>
              </div>

              {/* ========================================================== */}
              {/* SEASON OFFER BANNERS + PROMO CODE STRIP                    */}
              {/* ========================================================== */}
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  {OFFER_BANNERS.map((banner) => (
                    <button
                      key={banner.id}
                      type="button"
                      onClick={() => {
                        if (banner.actionType === "offers") {
                          handleShowOffersOnly();
                        } else if (banner.actionType === "ethnic") {
                          handlePageSwitch("ethnic");
                        } else if (banner.targetBrand) {
                          handleSelectBrandLabel(banner.targetBrand);
                        }
                      }}
                      className="ux-focus group relative min-h-[265px] w-full cursor-pointer overflow-hidden rounded-2xl border border-black/[0.06] bg-[#efede8] text-left sm:min-h-[295px]"
                    >
                      <SmoothImage
                        src={banner.imageUrl}
                        alt={banner.headline}
                        wrapperClassName="!absolute inset-0"
                        className="h-full w-full object-cover object-right"
                      />
                      {/* Uncluttered left-half dark-ink typography on sunlit studio backdrop (zero dark gradient, zero shadow) */}
                      <div className="relative z-10 flex h-full max-w-[60%] flex-col justify-between p-6 sm:max-w-[56%] sm:p-8">
                        <div>
                          <div className="text-[10.5px] font-bold tracking-[0.14em] text-[#d94e0c] uppercase">
                            {banner.eyebrow}
                          </div>
                          <h3 className="font-display mt-2 text-2xl leading-[1.08] font-normal text-[#111216] sm:text-3xl [text-wrap:balance]">
                            {banner.headline}
                          </h3>
                          <p className="mt-2.5 text-xs leading-relaxed text-[#3a3d45] sm:text-[13px]">
                            {banner.subline}
                          </p>
                        </div>

                        <div className="pt-5">
                          <span className="inline-flex items-center gap-2 rounded-full bg-[#111216] px-4 py-2 text-[11.5px] font-semibold text-white transition-colors duration-200 group-hover:bg-[#f05f16]">
                            <span>{banner.ctaLabel}</span>
                            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Dark Architectural Member Promo Offer Strip */}
                <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-[#111216] px-6 py-4 text-white sm:flex-row sm:items-center sm:px-8">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-[#ff8e4f] uppercase">
                      <Tag className="h-3.5 w-3.5" />
                      <span>Season Offer</span>
                    </span>
                    <span className="text-sm font-medium text-white/90">
                      Extra 15% off on 2+ branded wear items · Use code{" "}
                      <span className="font-mono font-bold tracking-[0.06em] text-white">
                        PEHNAWA15
                      </span>
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleCopyPromoCode}
                      className="ux-focus inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-4 text-xs font-semibold text-white transition-colors hover:border-white/45 hover:bg-white/12"
                    >
                      {promoCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Code</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleShowOffersOnly}
                      className="ux-focus inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#f05f16] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#ff7226]"
                    >
                      <span>Shop All Offers</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* CAROUSEL 2: Shop By Department */}
              <HorizontalCarousel title="Departments" eyebrow="All Ages">
                {DEPARTMENT_CAROUSEL_ITEMS.map((dept) => (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => handlePageSwitch(dept.id)}
                    className="ux-focus group relative aspect-[3/4] w-[72vw] shrink-0 snap-start cursor-pointer overflow-hidden rounded-xl bg-[#efede8] text-left transition-transform duration-150 active:scale-[0.985] sm:w-[270px] lg:w-[290px]"
                  >
                    <SmoothImage
                      src={dept.imageUrl}
                      alt={dept.label}
                      className="pointer-events-none select-none object-cover"
                      style={{ objectPosition: dept.imagePosition }}
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                    <div className="absolute right-4 bottom-4 left-4 flex items-end justify-between text-white">
                      <div>
                        <div className="text-[11px] font-medium text-white/75">
                          {dept.meta}
                        </div>
                        <div className="font-display mt-0.5 text-xl font-normal">
                          {dept.label}
                        </div>
                      </div>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#111216] transition-transform duration-200 group-hover:translate-x-1">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </button>
                ))}
              </HorizontalCarousel>

              {/* CAROUSEL 3: Branded New Arrivals Product Carousel */}
              <HorizontalCarousel
                title="Branded Drops"
                eyebrow="Nike · Adidas · Puma · Levi's · Zara · Manyavar"
              >
                {featuredCarouselItems.map((product) => (
                  <div
                    key={product.id}
                    className="w-[70vw] shrink-0 snap-start sm:w-[275px] lg:w-[295px]"
                  >
                    <ProductionCard
                      product={product}
                      cardSlotId={`carousel-${product.id}`}
                      isWishlisted={wishlistIds.includes(product.id)}
                      onInspect={() => onOpenProductPage(product)}
                      onQuickAdd={() =>
                        onQuickAddToCart(
                          product,
                          product.sizes[
                            Math.min(1, product.sizes.length - 1)
                          ] || product.sizes[0],
                          product.colorName,
                          product.swatchHex
                        )
                      }
                      onToggleWishlist={() => onToggleWishlist(product.id)}
                    />
                  </div>
                ))}
              </HorizontalCarousel>

              {/* 3D COVERFLOW EDITORIAL LOOKBOOK GALLERY */}
              <Gallery
                items={coverflowGalleryItems}
                arrange={coverflow({
                  turn: 45,
                  spread: 0.25,
                  depth: 0.6,
                  centerSpacing: 0.9,
                })}
                onInspectProduct={(product) => onOpenProductPage(product)}
                onQuickAddProduct={(product) =>
                  onQuickAddToCart(
                    product,
                    product.sizes[Math.min(1, product.sizes.length - 1)] ||
                      product.sizes[0],
                    product.colorName,
                    product.swatchHex
                  )
                }
              />

              {/* CAROUSEL 4: Brand Houses Visual Carousel */}
              <HorizontalCarousel
                title="Featured Brands"
                eyebrow="Eight Global & Indian Labels"
              >
                {BRAND_HOUSES.map((house) => (
                  <button
                    key={house.id}
                    type="button"
                    onClick={() => handleSelectBrandLabel(house.id)}
                    className="ux-focus group relative aspect-[3/4] w-[68vw] shrink-0 snap-start cursor-pointer overflow-hidden rounded-xl bg-[#efede8] text-left transition-transform duration-150 active:scale-[0.985] sm:w-[250px] lg:w-[265px]"
                  >
                    <SmoothImage
                      src={house.imageUrl}
                      alt={house.name}
                      className={`pointer-events-none select-none ${
                        house.imageFit === "contain"
                          ? "object-contain p-8"
                          : "object-cover"
                      }`}
                      style={{
                        objectPosition: house.imagePosition || "center center",
                      }}
                    />
                    {house.offerNote && (
                      <span className="pointer-events-none absolute top-3 left-3 z-10 rounded-md bg-[#111216]/90 px-2 py-0.5 text-[10px] font-bold tracking-[0.08em] text-white uppercase">
                        {house.offerNote}
                      </span>
                    )}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                    <div className="absolute right-4 bottom-4 left-4 text-white">
                      <div className="text-[11px] font-medium text-white/75">
                        {house.index} · {house.type}
                      </div>
                      <div className="font-display mt-0.5 text-lg font-normal">
                        {house.name}
                      </div>
                    </div>
                  </button>
                ))}
              </HorizontalCarousel>

              {/* MASTER ALL-CATEGORY PRODUCTION GRID (Audience + Brand + Offer + Category Filters) */}
              <div id="urbanx-light-grid" className="scroll-mt-20 space-y-6">
                <div className="flex flex-col justify-between gap-4 border-b border-black/10 pb-5 sm:flex-row sm:items-end">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-2xl font-normal text-[#111216] sm:text-3xl">
                        {offersOnly
                          ? "Season Offer Styles"
                          : activeBrandHouse
                            ? `${activeBrandHouse.name} Collection`
                            : "All Styles"}
                      </h2>
                      <span className="tabular-nums text-xs font-medium text-[#6d7079]">
                        ({overviewGridProducts.length} styles)
                      </span>
                      {hasActiveOverviewFilters && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDeptFilter("all");
                            setSelectedBrandFilter("all");
                            setSelectedCategoryFilter("all");
                            setOffersOnly(false);
                          }}
                          className="ux-focus cursor-pointer text-xs font-semibold text-[#f05f16] underline underline-offset-4 hover:opacity-80"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Audience Tabs with sliding layoutId */}
                  <div className="ux-no-scrollbar flex items-center gap-1.5 overflow-x-auto">
                    {(
                      [
                        { id: "all", label: "All" },
                        { id: "men", label: "Men" },
                        { id: "women", label: "Women" },
                        { id: "boys", label: "Boys" },
                        { id: "girls", label: "Girls" },
                        { id: "toddlers", label: "Toddlers" },
                      ] as const
                    ).map((opt) => {
                      const active = selectedDeptFilter === opt.id;
                      return (
                        <motion.button
                          key={opt.id}
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setSelectedDeptFilter(opt.id)}
                          className={`ux-focus relative shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? "text-white"
                              : "bg-white text-[#585b63] hover:text-[#111216]"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="overview-dept-pill"
                              transition={SNAPPY_SPRING}
                              className="absolute inset-0 rounded-full bg-[#111216]"
                            />
                          )}
                          <span className="relative z-10">{opt.label}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Single-Row Scrollable Category Filter with sliding layoutId */}
                <div className="ux-no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedCategoryFilter("all")}
                    className={`ux-focus relative shrink-0 cursor-pointer whitespace-nowrap rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      selectedCategoryFilter === "all"
                        ? "border-transparent text-white"
                        : "border-black/10 bg-white text-[#585b63] hover:border-black/35 hover:text-[#111216]"
                    }`}
                  >
                    {selectedCategoryFilter === "all" && (
                      <motion.span
                        layoutId="overview-cat-pill"
                        transition={SNAPPY_SPRING}
                        className="absolute inset-0 rounded-lg bg-[#f05f16]"
                      />
                    )}
                    <span className="relative z-10">All Categories</span>
                  </motion.button>
                  {ALL_DRESS_CATEGORIES.map((cat) => {
                    const active = selectedCategoryFilter === cat;
                    return (
                      <motion.button
                        key={cat}
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setSelectedCategoryFilter(cat)}
                        className={`ux-focus relative shrink-0 cursor-pointer whitespace-nowrap rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? "border-transparent text-white"
                            : "border-black/10 bg-white text-[#585b63] hover:border-black/35 hover:text-[#111216]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="overview-cat-pill"
                            transition={SNAPPY_SPRING}
                            className="absolute inset-0 rounded-lg bg-[#111216]"
                          />
                        )}
                        <span className="relative z-10">{cat}</span>
                      </motion.button>
                    );
                  })}
                </div>

                {overviewGridProducts.length === 0 ? (
                  <div className="rounded-xl border border-black/[0.08] bg-white py-14 text-center">
                    <p className="text-sm text-[#585b63]">
                      No matching styles for this filter combination.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDeptFilter("all");
                        setSelectedBrandFilter("all");
                        setSelectedCategoryFilter("all");
                        setOffersOnly(false);
                      }}
                      className="ux-focus mt-4 cursor-pointer rounded-full bg-[#111216] px-5 py-2 text-xs font-semibold text-white"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-4">
                    {overviewGridProducts.map((product) => (
                      <ProductionCard
                        key={product.id}
                        product={product}
                        cardSlotId={`grid-${product.id}`}
                        isWishlisted={wishlistIds.includes(product.id)}
                        onInspect={() => onOpenProductPage(product)}
                        onQuickAdd={() =>
                          onQuickAddToCart(
                            product,
                            product.sizes[
                              Math.min(1, product.sizes.length - 1)
                            ] || product.sizes[0],
                            product.colorName,
                            product.swatchHex
                          )
                        }
                        onToggleWishlist={() => onToggleWishlist(product.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* DEDICATED DEPARTMENT PAGES (LIGHT + IMAGE-FIRST)           */}
          {/* ========================================================== */}
          {activePage !== "overview" && activePage !== "atelier" && (
            <div className="space-y-14">
              {/* Full-Bleed Visual Department Header Banner with Smooth Skeleton Loader */}
              <div className="relative min-h-[400px] w-full overflow-hidden rounded-2xl bg-[#efede8] lg:min-h-[490px]">
                <SmoothImage
                  src={currentPageMeta.heroImage}
                  alt={currentPageMeta.title}
                  priority
                  wrapperClassName="!absolute inset-0"
                  className="h-full w-full object-cover"
                  style={{
                    objectPosition:
                      currentPageMeta.imagePosition || "center center",
                  }}
                />

                <div className="absolute inset-x-0 bottom-0 z-10 p-7 sm:p-10">
                  <div className="overflow-hidden">
                    <motion.div
                      initial={{ y: "100%", opacity: 0 }}
                      animate={{ y: "0%", opacity: 1 }}
                      transition={{ duration: 0.4, ease: SILKY_EASE }}
                      className="text-xs font-semibold tracking-[0.16em] text-[#ff8e4f] uppercase"
                    >
                      {currentPageMeta.eyebrow}
                    </motion.div>
                  </div>
                  <div className="mt-1.5 overflow-hidden">
                    <motion.h2
                      initial={{ y: "100%", opacity: 0 }}
                      animate={{ y: "0%", opacity: 1 }}
                      transition={{
                        duration: 0.48,
                        delay: 0.06,
                        ease: SILKY_EASE,
                      }}
                      className="font-display text-4xl font-normal text-white sm:text-5xl"
                    >
                      {currentPageMeta.title}
                    </motion.h2>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {activePage === "ethnic"
                      ? (
                          [
                            { id: "all", label: "All" },
                            { id: "men", label: "Men" },
                            { id: "women", label: "Women" },
                            { id: "boys", label: "Boys" },
                            { id: "girls", label: "Girls" },
                            { id: "toddlers", label: "Toddlers" },
                          ] as const
                        ).map((opt) => {
                          const active = selectedDeptFilter === opt.id;
                          return (
                            <motion.button
                              key={opt.id}
                              type="button"
                              whileTap={{ scale: 0.95 }}
                              onClick={() => setSelectedDeptFilter(opt.id)}
                              className={`ux-focus relative cursor-pointer whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                                active
                                  ? "text-[#111216]"
                                  : "border border-white/30 bg-black/35 text-white/90 backdrop-blur-xs hover:bg-white/20"
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="dept-banner-pill"
                                  transition={SNAPPY_SPRING}
                                  className="absolute inset-0 rounded-full bg-white"
                                />
                              )}
                              <span className="relative z-10">{opt.label}</span>
                            </motion.button>
                          );
                        })
                      : (
                          [
                            { id: "all", label: "All" },
                            ...departmentCategories.map((c) => ({
                              id: c,
                              label: c,
                            })),
                          ] as Array<{
                            id: DressCategory | "all";
                            label: string;
                          }>
                        ).map((opt) => {
                          const active = selectedCategoryFilter === opt.id;
                          return (
                            <motion.button
                              key={opt.id}
                              type="button"
                              whileTap={{ scale: 0.95 }}
                              onClick={() => setSelectedCategoryFilter(opt.id)}
                              className={`ux-focus relative cursor-pointer whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                                active
                                  ? "text-[#111216]"
                                  : "border border-white/30 bg-black/35 text-white/90 backdrop-blur-xs hover:bg-white/20"
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="dept-banner-pill"
                                  transition={SNAPPY_SPRING}
                                  className="absolute inset-0 rounded-full bg-white"
                                />
                              )}
                              <span className="relative z-10">{opt.label}</span>
                            </motion.button>
                          );
                        })}
                  </div>
                </div>
              </div>

              {/* Full Department Production Grid — unique outfits, zero duplicates, zero shift */}
              {displayedProducts.length === 0 ? (
                <div className="rounded-xl border border-black/[0.08] bg-white py-14 text-center">
                  <p className="text-sm text-[#585b63]">
                    No styles match this brand and category combination.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBrandFilter("all");
                      setSelectedCategoryFilter("all");
                      setSelectedDeptFilter("all");
                      setOffersOnly(false);
                    }}
                    className="ux-focus mt-4 cursor-pointer rounded-full bg-[#111216] px-5 py-2 text-xs font-semibold text-white"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-4">
                  {displayedProducts.map((product) => (
                    <ProductionCard
                      key={product.id}
                      product={product}
                      cardSlotId={`dept-${product.id}`}
                      isWishlisted={wishlistIds.includes(product.id)}
                      onInspect={() => onOpenProductPage(product)}
                      onQuickAdd={() =>
                        onQuickAddToCart(
                          product,
                          product.sizes[Math.min(1, product.sizes.length - 1)] ||
                            product.sizes[0],
                          product.colorName,
                          product.swatchHex
                        )
                      }
                      onToggleWishlist={() => onToggleWishlist(product.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========================================================== */}
          {/* CLEAN LIGHT SIZE GUIDE PAGE                                */}
          {/* ========================================================== */}
          {activePage === "atelier" && (
            <div className="space-y-10">
              <div className="flex flex-col justify-between gap-4 border-b border-black/10 pb-6 sm:flex-row sm:items-end">
                <h2 className="font-display text-3xl font-normal text-[#111216]">
                  Size Guide
                </h2>
                <div className="flex flex-wrap gap-2">
                  {SIZE_CHARTS.map((chart) => {
                    const active = chart.id === activeSizeChart;
                    return (
                      <motion.button
                        key={chart.id}
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setActiveSizeChart(chart.id)}
                        className={`ux-focus relative cursor-pointer whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? "text-white"
                            : "bg-white text-[#585b63] hover:text-[#111216]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="size-guide-pill"
                            transition={SNAPPY_SPRING}
                            className="absolute inset-0 rounded-full bg-[#111216]"
                          />
                        )}
                        <span className="relative z-10">{chart.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeChart.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: SILKY_EASE }}
                  className="overflow-hidden rounded-2xl border border-black/10 bg-white"
                >
                  <div className="flex items-center justify-between border-b border-black/10 px-6 py-4">
                    <span className="font-display text-base text-[#111216]">
                      {activeChart.label}
                    </span>
                    <span className="text-xs text-[#6d7079]">
                      {activeChart.unitNote}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-black/10 text-xs text-[#6d7079]">
                          {activeChart.headers.map((h) => (
                            <th key={h} className="px-6 py-3.5 font-semibold">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/[0.06]">
                        {activeChart.rows.map((row) => (
                          <tr
                            key={row[0]}
                            className="transition-colors hover:bg-[#f8f7f4]"
                          >
                            {row.map((cell, idx) => (
                              <td
                                key={`${row[0]}-${idx}`}
                                className={`tabular-nums px-6 py-3.5 ${
                                  idx === 0
                                    ? "font-semibold text-[#111216]"
                                    : "text-[#585b63]"
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          )}
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Complete Architectural Luxury Editorial Footer */}
      <footer className="border-t border-black/10 bg-[#111216] text-[#f5f3ee]">
        <div className="mx-auto max-w-[1400px] px-4 pt-16 pb-10 sm:px-8 lg:px-12">
          {/* Top Brand Manifesto & Atelier Dispatch Newsletter Row */}
          <div className="grid grid-cols-1 gap-10 border-b border-white/10 pb-12 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-6">
              <span className="font-display text-2xl tracking-[0.08em] text-white sm:text-3xl">
                PEHNAWA COLLECTIONS
              </span>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-white/65">
                Architectural silhouettes and Indian handloom heritage crafted
                across Men, Women, Kids &amp; Festive Couture.
              </p>
              <div className="mt-5 space-y-2 text-xs text-white/65">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f05f16]" />
                  <span>{STORE_INFO.fullAddress}</span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5 shrink-0 text-[#f05f16]" />
                  <span>
                    Proprietor:{" "}
                    <strong className="font-semibold text-white">
                      {STORE_INFO.ownerName}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 lg:pl-10">
              <div className="text-[11px] font-semibold tracking-[0.16em] text-[#f05f16] uppercase">
                Atelier Dispatch
              </div>
              <p className="mt-2 text-sm text-white/70">
                Receive private previews of seasonal handloom drops and festive
                editions.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = newsletterEmail.trim();
                  if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
                    setNewsletterState("error");
                    return;
                  }
                  setNewsletterState("subscribed");
                  setNewsletterEmail("");
                }}
                noValidate
                className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center"
              >
                <div className="relative flex-1">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                  <input
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => {
                      setNewsletterEmail(e.target.value);
                      if (newsletterState !== "idle") {
                        setNewsletterState("idle");
                      }
                    }}
                    placeholder="Enter your email address"
                    aria-label="Email address for Atelier Dispatch"
                    className="ux-focus h-11 w-full rounded-full border border-white/15 bg-white/[0.05] pr-4 pl-10 text-sm text-white placeholder:text-white/40 transition-colors focus:border-white/45"
                  />
                </div>
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={TACTILE_SPRING}
                  className="ux-focus inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#f05f16] px-6 text-xs font-semibold tracking-[0.06em] text-white uppercase transition-colors hover:bg-[#ff7226]"
                >
                  <span>Subscribe</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </motion.button>
              </form>

              <AnimatePresence mode="wait">
                {newsletterState === "error" && (
                  <motion.p
                    key="newsletter-error"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: SILKY_EASE }}
                    className="mt-2.5 text-xs text-[#ff8a4c]"
                  >
                    Please enter a valid email address.
                  </motion.p>
                )}
                {newsletterState === "subscribed" && (
                  <motion.p
                    key="newsletter-ok"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: SILKY_EASE }}
                    className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-emerald-400"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>
                      You are on the Atelier Dispatch list for upcoming drops.
                    </span>
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Middle 4-Column Storefront Directory */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-10 py-12 lg:grid-cols-4">
            {/* Column 1: Departments */}
            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.16em] text-white/45 uppercase">
                Departments
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {(
                  [
                    "overview",
                    "men",
                    "women",
                    "boys",
                    "girls",
                    "toddlers",
                    "ethnic",
                  ] as StorefrontPageId[]
                ).map((id) => {
                  const meta = STOREFRONT_PAGES.find((p) => p.id === id);
                  if (!meta) return null;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => handlePageSwitch(id)}
                        className="ux-focus cursor-pointer bg-transparent text-left text-white/70 transition-colors hover:text-white"
                      >
                        {meta.id === "overview"
                          ? "All Collections"
                          : meta.navLabel}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Column 2: Brand Houses */}
            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.16em] text-white/45 uppercase">
                Brand Houses
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {BRAND_HOUSES.map((house) => (
                  <li key={house.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectBrandLabel(house.id)}
                      className="ux-focus cursor-pointer bg-transparent text-left text-white/70 transition-colors hover:text-white"
                    >
                      {house.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Client Services */}
            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.16em] text-white/45 uppercase">
                Client Services
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={onOpenAccount}
                    className="ux-focus cursor-pointer bg-transparent text-left text-white/70 transition-colors hover:text-white"
                  >
                    {userFirstName ? "My Account" : "Sign In / Account"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handlePageSwitch("atelier")}
                    className="ux-focus cursor-pointer bg-transparent text-left text-white/70 transition-colors hover:text-white"
                  >
                    Size &amp; Fit Guide
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenSearch}
                    className="ux-focus cursor-pointer bg-transparent text-left text-white/70 transition-colors hover:text-white"
                  >
                    Search Catalog
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenCart}
                    className="ux-focus cursor-pointer bg-transparent text-left text-white/70 transition-colors hover:text-white"
                  >
                    Shopping Bag{cartCount > 0 ? ` (${cartCount})` : ""}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onReturnToHero}
                    className="ux-focus cursor-pointer bg-transparent text-left text-white/70 transition-colors hover:text-white"
                  >
                    3D Studio Showcase
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 4: Atelier & Support */}
            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.16em] text-white/45 uppercase">
                Store &amp; Client Care
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-white/70">
                <li className="text-white">
                  Proprietor: {STORE_INFO.ownerName}
                </li>
                <li className="text-xs leading-relaxed text-white/65">
                  {STORE_INFO.addressLine1}
                  <br />
                  {STORE_INFO.addressLine2}
                </li>
                <li>Free Standard Delivery above ₹2,999</li>
                <li>14-Day Complimentary Size Exchanges</li>
                <li className="pt-1 text-white">{STORE_INFO.email}</li>
                <li className="text-xs text-white/45">{STORE_INFO.hours}</li>
              </ul>
            </div>
          </div>

          {/* Bottom Legal & Back-to-3D-Hero Bar */}
          <div className="flex flex-col items-start justify-between gap-5 border-t border-white/10 pt-8 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/50">
              <span>
                © 2026 {STORE_INFO.brandName} · Prop. {STORE_INFO.ownerName}
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              {POLICY_TABS.map((item) => {
                const isOpen = activePolicyPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenPolicyPage(item.id)}
                    className={`ux-focus cursor-pointer bg-transparent transition-colors ${
                      isOpen
                        ? "font-semibold text-[#f05f16]"
                        : "text-white/55 hover:text-white"
                    }`}
                  >
                    {item.shortLabel}
                  </button>
                );
              })}
            </div>

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              transition={TACTILE_SPRING}
              onClick={onReturnToHero}
              className="ux-focus inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-white/40 hover:bg-white/[0.08]"
            >
              <ArrowUp className="h-3.5 w-3.5 text-[#f05f16]" />
              <span>3D Hero Stage</span>
            </motion.button>
          </div>
        </div>
      </footer>
    </section>
  );
};
