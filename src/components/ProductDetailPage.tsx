import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  MapPin,
  RotateCcw,
  Ruler,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Tag,
  ThumbsUp,
  Truck,
  X,
  ZoomIn,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  CATALOG_PRODUCTS,
  SIZE_CHARTS,
  type CatalogProduct,
  type StorefrontPageId,
} from "../config/catalog";
import { formatInr } from "../config/hoodies";
import { SmoothImage } from "./SmoothImage";
import { SILKY_EASE, SNAPPY_SPRING, TACTILE_SPRING } from "../utils/motion";

interface GalleryFrame {
  id: string;
  src: string;
  label: string;
  caption: string;
  objectPosition: string;
  zoomScale?: number;
  imageFit: "cover" | "contain";
  swatchIndex?: number;
}

interface ProductReview {
  id: string;
  author: string;
  city: string;
  rating: number;
  date: string;
  sizeBought: string;
  title: string;
  body: string;
  helpful: number;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function formatDeliveryDate(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function buildProductGallery(product: CatalogProduct): GalleryFrame[] {
  const fit: "cover" | "contain" = product.imageFit ?? "cover";
  const basePos = product.imagePosition || "center center";

  const frames: GalleryFrame[] = [
    {
      id: `${product.id}-front`,
      src: product.imageUrl,
      label: "Studio View",
      caption: `${product.brandLineName} ${product.name} in ${product.colorName}`,
      objectPosition: basePos,
      imageFit: fit,
      swatchIndex: 0,
    },
  ];

  const seenUrls = new Set<string>([product.imageUrl]);

  // Add all real alternate colorway photographs for this product
  product.altSwatches.forEach((sw, idx) => {
    if (sw.imageUrl && !seenUrls.has(sw.imageUrl)) {
      seenUrls.add(sw.imageUrl);
      frames.push({
        id: `${product.id}-swatch-${idx}`,
        src: sw.imageUrl,
        label: sw.name,
        caption: `${sw.name} colorway edition`,
        objectPosition: basePos,
        imageFit: fit,
        swatchIndex: idx,
      });
    }
  });

  // Add curated close-up fabric / construction detail frame
  frames.push({
    id: `${product.id}-detail`,
    src: product.imageUrl,
    label: "Fabric Detail",
    caption: `Close-up texture & finish — ${product.fabric}`,
    objectPosition: fit === "contain" ? "center 36%" : "center 24%",
    zoomScale: 1.48,
    imageFit: fit,
    swatchIndex: 0,
  });

  // Add lower silhouette / drape detail frame
  frames.push({
    id: `${product.id}-drape`,
    src: product.imageUrl,
    label: "Silhouette & Cut",
    caption: `${product.fit} — tailored proportion and hem finish`,
    objectPosition: fit === "contain" ? "center 68%" : "center 72%",
    zoomScale: 1.32,
    imageFit: fit,
    swatchIndex: 0,
  });

  // If fewer than 5 frames, enrich with 1 same-brand / same-category editorial pairing photo
  if (frames.length < 5) {
    const companion =
      CATALOG_PRODUCTS.find(
        (p) =>
          p.id !== product.id &&
          p.brandLine === product.brandLine &&
          p.department === product.department &&
          !seenUrls.has(p.imageUrl)
      ) ||
      CATALOG_PRODUCTS.find(
        (p) =>
          p.id !== product.id &&
          p.category === product.category &&
          p.department === product.department &&
          !seenUrls.has(p.imageUrl)
      );

    if (companion) {
      frames.push({
        id: `${product.id}-lookbook`,
        src: companion.imageUrl,
        label: "Style Pairing",
        caption: `Paired from the ${product.brandLineName} ${product.departmentLabel} edit`,
        objectPosition: companion.imagePosition || "center center",
        imageFit: companion.imageFit ?? "cover",
      });
    }
  }

  return frames;
}

function buildProductReviews(product: CatalogProduct): ProductReview[] {
  const seed = hashSeed(product.id);
  const sampleSize =
    product.sizes[Math.min(1, product.sizes.length - 1)] || product.sizes[0];
  const altSize =
    product.sizes[Math.min(2, product.sizes.length - 1)] || product.sizes[0];

  const reviewers = [
    { author: "Aarav Mehta", city: "Mumbai" },
    { author: "Ananya Nair", city: "Bengaluru" },
    { author: "Rohan Kapoor", city: "New Delhi" },
    { author: "Meera Kulkarni", city: "Pune" },
    { author: "Kabir Malhotra", city: "Gurugram" },
    { author: "Diya Chatterjee", city: "Kolkata" },
  ];

  const r1 = reviewers[seed % reviewers.length];
  const r2 = reviewers[(seed + 2) % reviewers.length];
  const r3 = reviewers[(seed + 4) % reviewers.length];

  return [
    {
      id: `${product.id}-rev-1`,
      author: r1.author,
      city: r1.city,
      rating: 5,
      date: "2 weeks ago",
      sizeBought: sampleSize,
      title: `Superb ${product.brandLineName} finish and true-to-size drape`,
      body: `The ${product.fabric.toLowerCase()} feels substantial right out of the box. Stitching is clean and the ${product.colorName.toLowerCase()} shade matches the studio photos accurately.`,
      helpful: 14 + (seed % 19),
    },
    {
      id: `${product.id}-rev-2`,
      author: r2.author,
      city: r2.city,
      rating: 5,
      date: "1 month ago",
      sizeBought: altSize,
      title: `Comfortable ${product.fit.toLowerCase()} for all-day wear`,
      body: `Ordered size ${altSize} and it fits effortlessly without feeling bulky. Packaging was neat and dispatch arrived a day ahead of the estimate.`,
      helpful: 8 + (seed % 11),
    },
    {
      id: `${product.id}-rev-3`,
      author: r3.author,
      city: r3.city,
      rating: 4,
      date: "2 months ago",
      sizeBought: sampleSize,
      title: "Great silhouette, holds shape after wash",
      body: `Followed the ${product.care.toLowerCase()} guidance and there was zero shrinkage or fading. Easily one of the cleanest ${product.subCategory.toLowerCase()} pieces in my rotation.`,
      helpful: 5 + (seed % 9),
    },
  ];
}

interface ProductDetailPageProps {
  product: CatalogProduct;
  previousPageLabel: string;
  wishlistIds: string[];
  onBack: () => void;
  onNavigateDepartment: (page: StorefrontPageId) => void;
  onSelectProduct: (product: CatalogProduct) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (
    product: CatalogProduct,
    size: string,
    colorName: string,
    swatchHex: string,
    previewImageUrl?: string
  ) => void;
  onBuyNow: (
    product: CatalogProduct,
    size: string,
    colorName: string,
    swatchHex: string,
    previewImageUrl?: string
  ) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  previousPageLabel,
  wishlistIds,
  onBack,
  onNavigateDepartment,
  onSelectProduct,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
}) => {
  const galleryFrames = useMemo(() => buildProductGallery(product), [product]);
  const reviews = useMemo(() => buildProductReviews(product), [product]);
  const seed = useMemo(() => hashSeed(product.id), [product.id]);

  const [activeFrameIdx, setActiveFrameIdx] = useState(0);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>(
    () =>
      product.sizes[Math.min(1, product.sizes.length - 1)] || product.sizes[0]
  );
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [sharedFeedback, setSharedFeedback] = useState(false);
  const [copiedPromo, setCopiedPromo] = useState<string | null>(null);

  // Interactive hover zoom & fullscreen lightbox
  const [isHoverZooming, setIsHoverZooming] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Size guide drawer/modal toggle
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // PIN code serviceability state
  const [pinCode, setPinCode] = useState("");
  const [pinChecked, setPinChecked] = useState<string | null>(null);
  const [pinError, setPinError] = useState("");

  // Accordion panels
  const [openAccordion, setOpenAccordion] = useState<
    "details" | "care" | "shipping" | null
  >("details");
  const [helpfulClicked, setHelpfulClicked] = useState<Record<string, boolean>>(
    {}
  );

  const reviewsRef = useRef<HTMLDivElement | null>(null);

  // Reset local interactive state when switching to a different product
  useEffect(() => {
    setActiveFrameIdx(0);
    setSelectedColorIdx(0);
    setSelectedSize(
      product.sizes[Math.min(1, product.sizes.length - 1)] || product.sizes[0]
    );
    setAddedFeedback(false);
    setLightboxOpen(false);
    setSizeGuideOpen(false);
    setOpenAccordion("details");
  }, [product]);

  // Preload all gallery frames so switching thumbnails is instantaneous
  useEffect(() => {
    for (const frame of galleryFrames) {
      const img = new Image();
      img.src = frame.src;
    }
  }, [galleryFrames]);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setLightboxOpen(false);
      } else if (e.key === "ArrowRight") {
        setActiveFrameIdx((prev) => (prev + 1) % galleryFrames.length);
      } else if (e.key === "ArrowLeft") {
        setActiveFrameIdx(
          (prev) => (prev - 1 + galleryFrames.length) % galleryFrames.length
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [galleryFrames.length, lightboxOpen]);

  const activeFrame = galleryFrames[activeFrameIdx] ?? galleryFrames[0];
  const activeSwatch = product.altSwatches[selectedColorIdx] ?? {
    name: product.colorName,
    hex: product.swatchHex,
    imageUrl: product.imageUrl,
  };
  const activeColorImageUrl =
    selectedColorIdx === 0
      ? product.imageUrl
      : activeSwatch.imageUrl || product.imageUrl;

  const isWishlisted = wishlistIds.includes(product.id);
  const savings =
    product.originalPrice && product.originalPrice > product.price
      ? product.originalPrice - product.price
      : 0;
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round((savings / product.originalPrice) * 100)
      : 0;

  const skuCode = `PC-${product.brandLine.slice(0, 3).toUpperCase()}-${String(
    (seed % 8999) + 1000
  )}`;

  const sizeChart =
    SIZE_CHARTS.find((c) => c.id === product.department) ?? SIZE_CHARTS[0];

  const relatedProducts = useMemo(() => {
    const scored = CATALOG_PRODUCTS.filter((p) => p.id !== product.id)
      .map((p) => {
        let score = 0;
        if (p.department === product.department) score += 3;
        if (p.category === product.category) score += 2;
        if (p.brandLine === product.brandLine) score += 2;
        if (Boolean(p.isEthnic) === Boolean(product.isEthnic)) score += 1;
        return { p, score };
      })
      .sort((a, b) => b.score - a.score);
    return scored.slice(0, 4).map((x) => x.p);
  }, [product]);

  const handleSelectColor = (idx: number) => {
    setSelectedColorIdx(idx);
    const matchingFrame = galleryFrames.findIndex((f) => f.swatchIndex === idx);
    if (matchingFrame >= 0) {
      setActiveFrameIdx(matchingFrame);
    } else {
      setActiveFrameIdx(0);
    }
  };

  const handleSelectFrame = (idx: number) => {
    setActiveFrameIdx(idx);
    const frame = galleryFrames[idx];
    if (frame && typeof frame.swatchIndex === "number") {
      setSelectedColorIdx(frame.swatchIndex);
    }
  };

  const handleAdd = () => {
    onAddToCart(
      product,
      selectedSize,
      activeSwatch.name,
      activeSwatch.hex,
      activeColorImageUrl
    );
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1400);
  };

  const handleBuyNow = () => {
    onBuyNow(
      product,
      selectedSize,
      activeSwatch.name,
      activeSwatch.hex,
      activeColorImageUrl
    );
  };

  const handleShare = () => {
    try {
      navigator.clipboard?.writeText(
        `${product.brandLineName} ${product.name} — ${formatInr(product.price)} at PEHNAWA COLLECTIONS`
      );
    } catch {
      // Clipboard fallback
    }
    setSharedFeedback(true);
    window.setTimeout(() => setSharedFeedback(false), 1800);
  };

  const handleCheckPin = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = pinCode.replace(/\D/g, "");
    if (digits.length !== 6) {
      setPinError("Enter a valid 6-digit Indian PIN code.");
      setPinChecked(null);
      return;
    }
    setPinError("");
    setPinChecked(digits);
  };

  const handleCopyPromo = (code: string) => {
    try {
      navigator.clipboard?.writeText(code);
    } catch {
      // Ignore clipboard failure
    }
    setCopiedPromo(code);
    window.setTimeout(() => setCopiedPromo(null), 1600);
  };

  const handleMouseMoveZoom = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    });
  };

  const deptTargetPage: StorefrontPageId = product.isEthnic
    ? "ethnic"
    : product.department;

  const ratingBars = [
    { stars: 5, pct: 76 },
    { stars: 4, pct: 16 },
    { stars: 3, pct: 5 },
    { stars: 2, pct: 2 },
    { stars: 1, pct: 1 },
  ];

  const baseZoomScale = activeFrame.zoomScale ?? 1;
  const effectiveScale = isHoverZooming
    ? Math.max(1.62, baseZoomScale * 1.28)
    : baseZoomScale;

  return (
    <motion.article
      key={product.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28, ease: SILKY_EASE }}
      className="space-y-16 pb-8"
    >
      {/* TOP BACK BAR & EDITORIAL BREADCRUMB */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6d7079]">
          <motion.button
            type="button"
            whileHover={{ x: -2 }}
            whileTap={{ scale: 0.96 }}
            transition={TACTILE_SPRING}
            onClick={onBack}
            className="ux-focus inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#111216] transition-colors hover:text-[#f05f16]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to {previousPageLabel}</span>
          </motion.button>
          <span aria-hidden="true" className="text-black/25">
            /
          </span>
          <button
            type="button"
            onClick={() => onNavigateDepartment(deptTargetPage)}
            className="ux-focus cursor-pointer transition-colors hover:text-[#111216]"
          >
            {product.departmentLabel}
          </button>
          <span aria-hidden="true" className="text-black/25">
            /
          </span>
          <span className="font-medium text-[#111216]">
            {product.brandLineName}
          </span>
          <span aria-hidden="true" className="hidden text-black/25 sm:inline">
            /
          </span>
          <span className="hidden truncate text-[#585b63] sm:inline">
            {product.name}
          </span>
        </div>

        <span className="tabular-nums text-[11px] font-medium tracking-[0.08em] text-[#6d7079] uppercase">
          SKU · {skuCode}
        </span>
      </div>

      {/* ================================================================== */}
      {/* MAIN 2-COLUMN PDP HERO: MULTI-IMAGE GALLERY + STICKY BUY PANEL     */}
      {/* ================================================================== */}
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        {/* LEFT COLUMN (7 cols): VERTICAL THUMBNAIL RAIL + MAIN ZOOMABLE VIEWER */}
        <div className="flex flex-col-reverse gap-4 sm:flex-row lg:col-span-7">
          {/* Thumbnail Strip */}
          <div className="ux-no-scrollbar flex flex-row gap-2.5 overflow-x-auto pb-1 sm:w-[88px] sm:shrink-0 sm:flex-col sm:overflow-visible sm:pb-0">
            {galleryFrames.map((frame, idx) => {
              const active = idx === activeFrameIdx;
              return (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => handleSelectFrame(idx)}
                  aria-label={`View image ${idx + 1}: ${frame.label}`}
                  className={`ux-focus group relative aspect-[3/4] w-[72px] shrink-0 cursor-pointer overflow-hidden rounded-xl bg-[#efede8] transition-all sm:w-full ${
                    active
                      ? "ring-2 ring-[#111216] ring-offset-2 ring-offset-[#f8f7f4]"
                      : "opacity-75 ring-1 ring-black/10 hover:opacity-100 hover:ring-black/30"
                  }`}
                >
                  <div
                    className="h-full w-full overflow-hidden"
                    style={{
                      transform: frame.zoomScale
                        ? `scale(${frame.zoomScale})`
                        : undefined,
                      transformOrigin: frame.objectPosition,
                    }}
                  >
                    <SmoothImage
                      src={frame.src}
                      alt={frame.label}
                      className={
                        frame.imageFit === "contain"
                          ? "object-contain p-1.5"
                          : "object-cover"
                      }
                      style={{ objectPosition: frame.objectPosition }}
                    />
                  </div>
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-1.5 pt-3 pb-1 text-center text-[9.5px] font-semibold tracking-[0.04em] text-white">
                    {frame.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Primary Studio Image Stage */}
          <div className="flex-1 space-y-3">
            <div
              onMouseEnter={() => setIsHoverZooming(true)}
              onMouseLeave={() => setIsHoverZooming(false)}
              onMouseMove={handleMouseMoveZoom}
              onClick={() => setLightboxOpen(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setLightboxOpen(true);
                }
              }}
              aria-label={`Zoom ${product.name} (${activeFrame.label})`}
              className="ux-focus group relative aspect-[3/4] w-full cursor-zoom-in overflow-hidden rounded-2xl bg-[#efede8] ring-1 ring-black/[0.08]"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeFrame.id}
                  initial={{ opacity: 0.35 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.35 }}
                  transition={{ duration: 0.22, ease: SILKY_EASE }}
                  className="h-full w-full"
                >
                  <div
                    className="h-full w-full transition-transform duration-200 ease-out"
                    style={{
                      transform: `scale(${effectiveScale})`,
                      transformOrigin: isHoverZooming
                        ? `${zoomOrigin.x}% ${zoomOrigin.y}%`
                        : activeFrame.objectPosition,
                    }}
                  >
                    <SmoothImage
                      src={activeFrame.src}
                      alt={`${product.brandLineName} ${product.name} — ${activeFrame.label}`}
                      priority
                      className={
                        activeFrame.imageFit === "contain"
                          ? "object-contain p-10 sm:p-14"
                          : "object-cover"
                      }
                      style={{ objectPosition: activeFrame.objectPosition }}
                    />
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Top-left Offer / Edition Label */}
              {(product.offerBadge || product.tag) && (
                <div className="pointer-events-none absolute top-4 left-4 z-10 flex items-center gap-2">
                  {product.offerBadge && (
                    <span className="rounded-md bg-[#f05f16] px-2.5 py-1 text-[10.5px] font-bold tracking-[0.08em] text-white uppercase">
                      {product.offerBadge}
                    </span>
                  )}
                  {product.tag && (
                    <span className="rounded-md bg-[#111216]/88 px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.08em] text-white uppercase">
                      {product.tag}
                    </span>
                  )}
                </div>
              )}

              {/* Top-right Fullscreen Zoom Hint */}
              <span className="pointer-events-none absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/88 text-[#111216] shadow-sm backdrop-blur-xs transition-transform duration-200 group-hover:scale-105">
                <ZoomIn className="h-4 w-4" />
              </span>

              {/* Prev / Next Gallery Arrows */}
              {galleryFrames.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectFrame(
                        (activeFrameIdx - 1 + galleryFrames.length) %
                          galleryFrames.length
                      );
                    }}
                    aria-label="Previous image"
                    className="ux-focus absolute top-1/2 left-3 z-20 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/88 text-[#111216] shadow-sm backdrop-blur-xs transition-all hover:bg-[#111216] hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectFrame(
                        (activeFrameIdx + 1) % galleryFrames.length
                      );
                    }}
                    aria-label="Next image"
                    className="ux-focus absolute top-1/2 right-3 z-20 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/88 text-[#111216] shadow-sm backdrop-blur-xs transition-all hover:bg-[#111216] hover:text-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}

              {/* Bottom Caption & Frame Counter */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/65 via-black/20 to-transparent px-4 pt-10 pb-3.5 text-white">
                <div>
                  <div className="text-[10.5px] font-bold tracking-[0.12em] text-[#ff8e4f] uppercase">
                    {activeFrame.label}
                  </div>
                  <div className="text-xs text-white/85">
                    {activeFrame.caption}
                  </div>
                </div>
                <span className="tabular-nums text-xs font-semibold text-white/90">
                  {String(activeFrameIdx + 1).padStart(2, "0")} /{" "}
                  {String(galleryFrames.length).padStart(2, "0")}
                </span>
              </div>
            </div>

            {/* Secondary 2-Up Editorial Detail Grid below main photo on desktop */}
            <div className="hidden grid-cols-2 gap-3 lg:grid">
              {galleryFrames.slice(1, 3).map((frame, i) => {
                const targetIdx = i + 1;
                return (
                  <button
                    key={`grid-${frame.id}`}
                    type="button"
                    onClick={() => {
                      handleSelectFrame(targetIdx);
                      setLightboxOpen(true);
                    }}
                    className="ux-focus group relative aspect-[4/5] cursor-pointer overflow-hidden rounded-xl bg-[#efede8] text-left ring-1 ring-black/[0.07]"
                  >
                    <div
                      className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                      style={{
                        transform: frame.zoomScale
                          ? `scale(${frame.zoomScale})`
                          : undefined,
                        transformOrigin: frame.objectPosition,
                      }}
                    >
                      <SmoothImage
                        src={frame.src}
                        alt={frame.label}
                        className={
                          frame.imageFit === "contain"
                            ? "object-contain p-7"
                            : "object-cover"
                        }
                        style={{ objectPosition: frame.objectPosition }}
                      />
                    </div>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-3.5 pt-8 pb-2.5 text-white">
                      <span className="text-[11px] font-semibold tracking-[0.06em]">
                        {frame.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5 cols): STICKY PRODUCT DETAILS, OPTIONS & CONVERSION */}
        <div className="space-y-6 lg:sticky lg:top-20 lg:col-span-5">
          {/* Header Identity & Rating */}
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs font-bold tracking-[0.14em] text-[#f05f16] uppercase">
                {product.brandLineName} · {product.subCategory}
              </div>
              <button
                type="button"
                onClick={handleShare}
                aria-label="Share product"
                className="ux-focus inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#585b63] transition-colors hover:text-[#111216]"
              >
                {sharedFeedback ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share</span>
                  </>
                )}
              </button>
            </div>

            <h1 className="font-display mt-2 text-3xl leading-[1.08] font-normal tracking-tight text-[#111216] sm:text-4xl">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() =>
                  reviewsRef.current?.scrollIntoView({ behavior: "smooth" })
                }
                className="ux-focus inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#111216] transition-colors hover:text-[#f05f16]"
              >
                <span className="inline-flex items-center gap-0.5 text-[#f05f16]">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  <span className="tabular-nums">{product.rating.toFixed(1)}</span>
                </span>
                <span className="text-[#6d7079] underline decoration-black/20 underline-offset-4">
                  {product.reviewCount} verified reviews
                </span>
              </button>
              <span aria-hidden="true" className="text-black/20">
                |
              </span>
              <span className="font-semibold text-emerald-700">
                In Stock · Ready to Dispatch
              </span>
            </div>
          </div>

          {/* Price Block */}
          <div className="border-y border-black/10 py-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="tabular-nums text-3xl font-bold tracking-tight text-[#111216]">
                {formatInr(product.price)}
              </span>
              {product.originalPrice && (
                <span className="tabular-nums text-base font-medium text-[#8a8d96] line-through">
                  MRP {formatInr(product.originalPrice)}
                </span>
              )}
              {discountPct > 0 && (
                <span className="tabular-nums text-sm font-bold text-[#f05f16]">
                  ({discountPct}% OFF · Save {formatInr(savings)})
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#6d7079]">
              Inclusive of all taxes · Free standard shipping on orders over
              ₹2,999
            </p>
          </div>

          {/* Editorial Description */}
          <p className="text-sm leading-relaxed text-[#3a3d45]">
            {product.description} Crafted by {product.brandLineName} in{" "}
            {product.fabric.toLowerCase()} with a{" "}
            {product.fit.toLowerCase()} for enduring structure and comfort.
          </p>

          {/* Colorway Selector */}
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#585b63]">
                Color:{" "}
                <strong className="font-bold text-[#111216]">
                  {activeSwatch.name}
                </strong>
              </span>
              <span className="tabular-nums text-[11px] text-[#6d7079]">
                {product.altSwatches.length} shade
                {product.altSwatches.length > 1 ? "s" : ""}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
              {product.altSwatches.map((sw, idx) => {
                const active = idx === selectedColorIdx;
                return (
                  <motion.button
                    key={`${sw.name}-${idx}`}
                    type="button"
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.92 }}
                    transition={TACTILE_SPRING}
                    onClick={() => handleSelectColor(idx)}
                    aria-label={`Select color ${sw.name}`}
                    className={`ux-focus flex h-10 cursor-pointer items-center gap-2 rounded-full border px-2.5 pr-3.5 text-xs font-medium transition-colors ${
                      active
                        ? "border-[#111216] bg-white text-[#111216] shadow-xs"
                        : "border-black/12 bg-white/60 text-[#585b63] hover:border-black/35"
                    }`}
                  >
                    <span
                      className="h-5 w-5 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <span>{sw.name}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Size Selector + Inline Size Guide Trigger */}
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#585b63]">
                Select Size:{" "}
                <strong className="font-bold text-[#111216]">
                  {selectedSize}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen((prev) => !prev)}
                className="ux-focus inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#111216] underline decoration-black/25 underline-offset-4 transition-colors hover:text-[#f05f16]"
              >
                <Ruler className="h-3.5 w-3.5" />
                <span>{sizeGuideOpen ? "Hide Size Guide" : "Size Guide"}</span>
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {product.sizes.map((sz) => {
                const active = sz === selectedSize;
                return (
                  <motion.button
                    key={sz}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setSelectedSize(sz)}
                    className={`ux-focus relative h-11 cursor-pointer rounded-xl border text-xs font-semibold transition-colors ${
                      active
                        ? "border-transparent text-white"
                        : "border-black/14 bg-white text-[#111216] hover:border-[#111216]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId={`pdp-size-pill-${product.id}`}
                        transition={SNAPPY_SPRING}
                        className="absolute inset-0 rounded-xl bg-[#111216]"
                      />
                    )}
                    <span className="relative z-10">{sz}</span>
                  </motion.button>
                );
              })}
            </div>

            {/* Expandable Inline Size Chart */}
            <AnimatePresence initial={false}>
              {sizeGuideOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.24, ease: SILKY_EASE }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 rounded-xl border border-black/10 bg-white p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#111216]">
                        {sizeChart.label} Measurement Chart
                      </span>
                      <span className="text-[11px] text-[#6d7079]">
                        {sizeChart.unitNote}
                      </span>
                    </div>
                    <div className="mt-2.5 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-black/10 text-[10.5px] font-semibold tracking-[0.06em] text-[#6d7079] uppercase">
                            {sizeChart.headers.map((h) => (
                              <th key={h} className="py-2 pr-3">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.06]">
                          {sizeChart.rows.map((row) => (
                            <tr
                              key={row[0]}
                              className={
                                row[0] === selectedSize
                                  ? "bg-[#fff4ee] font-semibold text-[#111216]"
                                  : "text-[#3a3d45]"
                              }
                            >
                              {row.map((cell, ci) => (
                                <td
                                  key={`${row[0]}-${ci}`}
                                  className="tabular-nums py-2 pr-3"
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Primary Conversion Actions: Add to Bag, Buy Now, Wishlist */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-2.5">
              <motion.button
                type="button"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.97 }}
                transition={TACTILE_SPRING}
                onClick={handleAdd}
                className="ux-focus flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#f05f16] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#ff7226]"
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Added to Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    <span>Add to Bag</span>
                  </>
                )}
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.92 }}
                transition={TACTILE_SPRING}
                onClick={() => onToggleWishlist(product.id)}
                aria-label={
                  isWishlisted ? "Remove from wishlist" : "Save to wishlist"
                }
                className={`ux-focus flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                  isWishlisted
                    ? "border-[#f05f16] bg-[#fff3ec] text-[#f05f16]"
                    : "border-black/14 bg-white text-[#111216] hover:border-[#111216]"
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isWishlisted ? "fill-current" : ""}`}
                />
              </motion.button>
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              transition={TACTILE_SPRING}
              onClick={handleBuyNow}
              className="ux-focus flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#111216] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#23252d]"
            >
              <span>Buy Now · Express Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </div>

          {/* Delivery & PIN Code Serviceability Checker */}
          <div className="rounded-2xl border border-black/[0.08] bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111216]">
              <MapPin className="h-4 w-4 text-[#f05f16]" />
              <span>Delivery &amp; Serviceability</span>
            </div>
            <form onSubmit={handleCheckPin} className="mt-2.5 flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinCode}
                onChange={(e) => {
                  setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  if (pinError) setPinError("");
                }}
                placeholder="Enter 6-digit PIN code (e.g. 835103)"
                className="ux-focus tabular-nums h-10 flex-1 rounded-xl border border-black/12 bg-[#f8f7f4] px-3 text-xs font-medium text-[#111216] placeholder:text-[#8a8d96]"
              />
              <button
                type="submit"
                className="ux-focus h-10 cursor-pointer rounded-xl bg-[#111216] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#f05f16]"
              >
                Check
              </button>
            </form>
            {pinError && (
              <p className="mt-1.5 text-[11px] font-medium text-[#d9480f]">
                {pinError}
              </p>
            )}
            {pinChecked ? (
              <div className="mt-3 space-y-1.5 border-t border-black/[0.06] pt-3 text-xs text-[#3a3d45]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-emerald-700">
                    Delivering to PIN {pinChecked}
                  </span>
                  <span className="text-[11px] text-[#6d7079]">
                    COD Available
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11.5px]">
                  <Truck className="h-3.5 w-3.5 shrink-0 text-[#f05f16]" />
                  <span>
                    Standard by{" "}
                    <strong className="text-[#111216]">
                      {formatDeliveryDate(4)}
                    </strong>{" "}
                    · Express by{" "}
                    <strong className="text-[#111216]">
                      {formatDeliveryDate(2)}
                    </strong>
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-black/[0.06] pt-3 text-[11px] text-[#585b63]">
                <div className="flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 shrink-0 text-[#111216]" />
                  <span>Free over ₹2,999</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5 shrink-0 text-[#111216]" />
                  <span>14-Day Returns</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#111216]" />
                  <span>100% Authentic</span>
                </div>
              </div>
            )}
          </div>

          {/* Active Member Offers */}
          <div className="rounded-2xl border border-black/[0.08] bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111216]">
              <Tag className="h-3.5 w-3.5 text-[#f05f16]" />
              <span>Available Studio Offers</span>
            </div>
            <div className="mt-2.5 space-y-2">
              {[
                {
                  code: "PEHNAWA15",
                  text: "Extra 15% off when you pair 2 or more styles",
                },
                {
                  code: "WELCOME10",
                  text: "Flat 10% off on your order at checkout",
                },
              ].map((offer) => (
                <div
                  key={offer.code}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#f8f7f4] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-[#111216]">
                      {offer.code}
                    </span>
                    <span className="ml-2 text-[11.5px] text-[#585b63]">
                      {offer.text}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyPromo(offer.code)}
                    className="ux-focus inline-flex shrink-0 cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#f05f16] hover:underline"
                  >
                    {copiedPromo === offer.code ? (
                      <>
                        <Check className="h-3 w-3" />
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
              ))}
            </div>
          </div>

          {/* Expandable Product Information Accordions */}
          <div className="divide-y divide-black/10 border-y border-black/10">
            {(
              [
                {
                  id: "details",
                  title: "Material, Fit & Construction",
                  content: (
                    <ul className="space-y-1.5 text-xs leading-relaxed text-[#454852]">
                      <li>
                        <strong className="text-[#111216]">Fabric:</strong>{" "}
                        {product.fabric}
                      </li>
                      <li>
                        <strong className="text-[#111216]">Silhouette:</strong>{" "}
                        {product.fit}
                      </li>
                      <li>
                        <strong className="text-[#111216]">Design House:</strong>{" "}
                        {product.brandLineName} · {product.category}
                      </li>
                      <li>
                        <strong className="text-[#111216]">Finishing:</strong>{" "}
                        Reinforced seams, colorfast studio dye, and quality-inspected
                        dispatch.
                      </li>
                    </ul>
                  ),
                },
                {
                  id: "care",
                  title: "Wash & Care Instructions",
                  content: (
                    <p className="text-xs leading-relaxed text-[#454852]">
                      {product.care}. Turn garment inside out prior to cleaning to
                      preserve surface texture and tonal richness. Avoid harsh
                      bleach and direct high-heat tumble drying.
                    </p>
                  ),
                },
                {
                  id: "shipping",
                  title: "Shipping, Exchange & Returns",
                  content: (
                    <p className="text-xs leading-relaxed text-[#454852]">
                      Dispatched from our flagship studio at Gondli Pokhar, Near
                      Baba Palace Hotel, Ranchi, Jharkhand - 835103.
                      Complimentary Standard Delivery on orders ₹2,999 and above
                      (3–5 business days). Express 2-Day Dispatch available at
                      checkout. Enjoy hassle-free 14-day size exchanges and returns
                      on unworn items with original tags intact.
                    </p>
                  ),
                },
              ] as const
            ).map((item) => {
              const open = openAccordion === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(open ? null : item.id)}
                    className="ux-focus flex w-full cursor-pointer items-center justify-between py-3.5 text-left text-xs font-bold tracking-[0.04em] text-[#111216] uppercase"
                  >
                    <span>{item.title}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#6d7079] transition-transform duration-200 ${
                        open ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: SILKY_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="pb-4">{item.content}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* FULL-WIDTH SPECIFICATIONS & CRAFT OVERVIEW                         */}
      {/* ================================================================== */}
      <section className="grid grid-cols-1 gap-8 border-t border-black/10 pt-12 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="text-xs font-semibold tracking-[0.14em] text-[#f05f16] uppercase">
            Editorial Specifications
          </div>
          <h2 className="font-display text-2xl font-normal text-[#111216] sm:text-3xl">
            Crafted for Everyday Permanence
          </h2>
          <p className="text-sm leading-relaxed text-[#454852]">
            Every piece in the PEHNAWA COLLECTIONS archive is curated directly
            from flagship partner labels and verified for fabric density, drape
            accuracy, and stitch longevity before dispatch.
          </p>
        </div>

        <div className="lg:col-span-7">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-2xl border border-black/[0.08] bg-white p-6 sm:grid-cols-3">
            {[
              { label: "Brand Label", value: product.brandLineName },
              { label: "Department", value: product.departmentLabel },
              { label: "Category", value: product.category },
              { label: "Sub-Style", value: product.subCategory },
              { label: "Primary Color", value: activeSwatch.name },
              { label: "Fit Profile", value: product.fit },
              { label: "Material", value: product.fabric },
              { label: "Care Guide", value: product.care },
              { label: "Style Code", value: skuCode },
            ].map((spec) => (
              <div
                key={spec.label}
                className="border-b border-black/[0.06] pb-3"
              >
                <div className="text-[10.5px] font-semibold tracking-[0.1em] text-[#6d7079] uppercase">
                  {spec.label}
                </div>
                <div className="mt-1 text-xs font-semibold text-[#111216]">
                  {spec.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* CUSTOMER RATINGS & VERIFIED REVIEWS SECTION                        */}
      {/* ================================================================== */}
      <section
        ref={reviewsRef}
        className="scroll-mt-24 space-y-8 border-t border-black/10 pt-12"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs font-semibold tracking-[0.14em] text-[#f05f16] uppercase">
              Verified Community Feedback
            </div>
            <h2 className="font-display mt-1 text-2xl font-normal text-[#111216] sm:text-3xl">
              Ratings &amp; Reviews
            </h2>
          </div>
          <span className="tabular-nums text-xs font-medium text-[#6d7079]">
            Based on {product.reviewCount} verified purchases
          </span>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Score Summary Card */}
          <div className="space-y-5 rounded-2xl border border-black/[0.08] bg-white p-6 lg:col-span-4">
            <div className="flex items-end gap-3">
              <span className="font-display tabular-nums text-5xl leading-none font-normal text-[#111216]">
                {product.rating.toFixed(1)}
              </span>
              <div className="pb-1">
                <div className="flex items-center gap-0.5 text-[#f05f16]">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-4 w-4 ${
                        n <= Math.round(product.rating)
                          ? "fill-current"
                          : "opacity-25"
                      }`}
                    />
                  ))}
                </div>
                <div className="mt-1 text-xs text-[#6d7079]">
                  {product.reviewCount} verified ratings
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {ratingBars.map((bar) => (
                <div
                  key={bar.stars}
                  className="flex items-center gap-2.5 text-xs"
                >
                  <span className="tabular-nums w-6 font-semibold text-[#111216]">
                    {bar.stars}★
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.08]">
                    <div
                      className="h-full rounded-full bg-[#111216]"
                      style={{ width: `${bar.pct}%` }}
                    />
                  </div>
                  <span className="tabular-nums w-8 text-right text-[11px] text-[#6d7079]">
                    {bar.pct}%
                  </span>
                </div>
              ))}
            </div>

            {/* Fit Consensus Meter */}
            <div className="border-t border-black/[0.08] pt-4">
              <div className="text-[11px] font-bold tracking-[0.08em] text-[#111216] uppercase">
                Customer Fit Consensus
              </div>
              <div className="relative mt-3 h-1.5 rounded-full bg-black/10">
                <div className="absolute top-1/2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#f05f16] shadow-xs" />
              </div>
              <div className="mt-2 flex items-center justify-between text-[10.5px] font-medium text-[#6d7079]">
                <span>Runs Small</span>
                <span className="font-bold text-[#111216]">True to Size</span>
                <span>Runs Large</span>
              </div>
            </div>
          </div>

          {/* Individual Review Cards */}
          <div className="space-y-4 lg:col-span-8">
            {reviews.map((rev) => {
              const liked = Boolean(helpfulClicked[rev.id]);
              return (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-black/[0.08] bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-0.5 text-[#f05f16]">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-3.5 w-3.5 ${
                              n <= rev.rating ? "fill-current" : "opacity-25"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-bold text-[#111216]">
                        {rev.title}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#6d7079]">
                      {rev.date}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#454852]">
                    {rev.body}
                  </p>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-3 text-[11px] text-[#6d7079]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#111216]">
                        {rev.author}
                      </span>
                      <span>· {rev.city}</span>
                      <span>· Size {rev.sizeBought}</span>
                      <span className="font-semibold text-emerald-700">
                        · Verified Buyer
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setHelpfulClicked((prev) => ({
                          ...prev,
                          [rev.id]: !prev[rev.id],
                        }))
                      }
                      className={`ux-focus inline-flex cursor-pointer items-center gap-1.5 font-medium transition-colors ${
                        liked
                          ? "text-[#f05f16]"
                          : "text-[#6d7079] hover:text-[#111216]"
                      }`}
                    >
                      <ThumbsUp className="h-3 w-3" />
                      <span className="tabular-nums">
                        Helpful ({rev.helpful + (liked ? 1 : 0)})
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* YOU MAY ALSO LIKE / COMPLETE THE LOOK                              */}
      {/* ================================================================== */}
      {relatedProducts.length > 0 && (
        <section className="space-y-6 border-t border-black/10 pt-12">
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold tracking-[0.14em] text-[#f05f16] uppercase">
                Curated Pairings
              </div>
              <h2 className="font-display mt-1 text-2xl font-normal text-[#111216] sm:text-3xl">
                You May Also Like
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateDepartment(deptTargetPage)}
              className="ux-focus inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#111216] transition-colors hover:text-[#f05f16]"
            >
              <span>Explore {product.departmentLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4">
            {relatedProducts.map((rel) => {
              const relWish = wishlistIds.includes(rel.id);
              return (
                <div
                  key={rel.id}
                  className="group flex flex-col overflow-hidden"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#efede8]">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(rel)}
                      aria-label={`View ${rel.name}`}
                      className="ux-focus block h-full w-full cursor-pointer"
                    >
                      <SmoothImage
                        src={rel.imageUrl}
                        alt={rel.name}
                        className={`transition-transform duration-300 group-hover:scale-[1.03] ${
                          rel.imageFit === "contain"
                            ? "object-contain p-6"
                            : "object-cover"
                        }`}
                        style={{
                          objectPosition: rel.imagePosition || "center center",
                        }}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(rel.id)}
                      aria-label={
                        relWish ? "Remove from wishlist" : "Add to wishlist"
                      }
                      className={`ux-focus absolute top-3 right-3 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/90 transition-colors ${
                        relWish
                          ? "text-[#f05f16]"
                          : "text-[#111216] hover:text-[#f05f16]"
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          relWish ? "fill-current" : ""
                        }`}
                      />
                    </button>
                    {rel.offerBadge && (
                      <span className="pointer-events-none absolute top-3 left-3 rounded-md bg-[#f05f16] px-2 py-0.5 text-[10px] font-bold tracking-[0.06em] text-white uppercase">
                        {rel.offerBadge}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProduct(rel)}
                    className="ux-focus mt-3 cursor-pointer text-left"
                  >
                    <div className="text-[10.5px] font-bold tracking-[0.12em] text-[#6d7079] uppercase">
                      {rel.brandLineName}
                    </div>
                    <div className="mt-0.5 truncate text-sm font-semibold text-[#111216] transition-colors group-hover:text-[#f05f16]">
                      {rel.name}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs">
                      <span className="tabular-nums font-bold text-[#111216]">
                        {formatInr(rel.price)}
                      </span>
                      {rel.originalPrice && (
                        <span className="tabular-nums text-[#8a8d96] line-through">
                          {formatInr(rel.originalPrice)}
                        </span>
                      )}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ================================================================== */}
      {/* FULLSCREEN IMAGE LIGHTBOX                                          */}
      {/* ================================================================== */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            key="pdp-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`${product.name} fullscreen gallery`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: SILKY_EASE }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setLightboxOpen(false);
            }}
            className="fixed inset-0 z-[55] flex flex-col items-center justify-center bg-[#0d0e13]/94 p-4 backdrop-blur-md sm:p-8"
          >
            <div className="flex w-full max-w-[1100px] items-center justify-between pb-4 text-white">
              <div>
                <div className="text-[11px] font-bold tracking-[0.14em] text-[#ff8e4f] uppercase">
                  {product.brandLineName} · {activeFrame.label}
                </div>
                <div className="text-sm font-semibold">{product.name}</div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close fullscreen gallery"
                className="ux-focus flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white hover:text-[#111216]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative flex w-full max-w-[1100px] flex-1 items-center justify-center overflow-hidden">
              <div className="relative h-full max-h-[72vh] aspect-[3/4] overflow-hidden rounded-2xl bg-[#efede8]">
                <div
                  className="h-full w-full"
                  style={{
                    transform: activeFrame.zoomScale
                      ? `scale(${activeFrame.zoomScale})`
                      : undefined,
                    transformOrigin: activeFrame.objectPosition,
                  }}
                >
                  <SmoothImage
                    src={activeFrame.src}
                    alt={`${product.name} — ${activeFrame.label}`}
                    className={
                      activeFrame.imageFit === "contain"
                        ? "object-contain p-10"
                        : "object-cover"
                    }
                    style={{ objectPosition: activeFrame.objectPosition }}
                  />
                </div>
              </div>

              {galleryFrames.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectFrame(
                        (activeFrameIdx - 1 + galleryFrames.length) %
                          galleryFrames.length
                      )
                    }
                    aria-label="Previous fullscreen image"
                    className="ux-focus absolute left-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/50 text-white transition-colors hover:bg-white hover:text-[#111216] sm:left-4"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectFrame(
                        (activeFrameIdx + 1) % galleryFrames.length
                      )
                    }
                    aria-label="Next fullscreen image"
                    className="ux-focus absolute right-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/50 text-white transition-colors hover:bg-white hover:text-[#111216] sm:right-4"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {/* Bottom Thumbnail Filmstrip inside Lightbox */}
            <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
              {galleryFrames.map((frame, idx) => {
                const active = idx === activeFrameIdx;
                return (
                  <button
                    key={`lb-${frame.id}`}
                    type="button"
                    onClick={() => handleSelectFrame(idx)}
                    className={`relative h-16 w-12 shrink-0 cursor-pointer overflow-hidden rounded-lg bg-[#efede8] transition-all ${
                      active
                        ? "ring-2 ring-[#f05f16] opacity-100"
                        : "opacity-55 hover:opacity-95"
                    }`}
                  >
                    <SmoothImage
                      src={frame.src}
                      alt={frame.label}
                      className={
                        frame.imageFit === "contain"
                          ? "object-contain p-1"
                          : "object-cover"
                      }
                      style={{ objectPosition: frame.objectPosition }}
                    />
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
};
