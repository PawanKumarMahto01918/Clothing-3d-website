import React, { useEffect, useState } from "react";
import { Check, Heart, ShoppingBag, Star, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { CatalogProduct } from "../config/catalog";
import { formatInr } from "../config/hoodies";
import {
  SHARED_MODAL_SPRING,
  SILKY_EASE,
  SNAPPY_SPRING,
  TACTILE_SPRING,
} from "../utils/motion";

interface ProductDetailModalProps {
  product: CatalogProduct | null;
  cardSlotId?: string;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (
    product: CatalogProduct,
    size: string,
    colorName: string,
    swatchHex: string,
    previewImageUrl?: string
  ) => void;
}

interface ProductDetailModalContentProps {
  product: CatalogProduct;
  cardSlotId?: string;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (
    product: CatalogProduct,
    size: string,
    colorName: string,
    swatchHex: string,
    previewImageUrl?: string
  ) => void;
}

/**
 * Official Motion shared-layout card-to-modal pattern (motion.dev):
 * - Both the outer modal shell (`product-card-{slotId}`) and the 3:4 photo frame (`product-image-{slotId}`)
 *   morph in exact lockstep using `SHARED_MODAL_SPRING` (`visualDuration: 0.36, bounce: 0.08`).
 * - Fixed modal stage uses `layoutRoot` outside the scrollable container so coordinates stay pixel-accurate
 *   at any scroll offset, and explicit z-index layers keep the morphing modal cleanly above the backdrop.
 */
const ProductDetailModalContent: React.FC<ProductDetailModalContentProps> = ({
  product,
  cardSlotId,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToCart,
}) => {
  const [selectedSize, setSelectedSize] = useState<string>(
    () =>
      product.sizes[Math.min(1, product.sizes.length - 1)] || product.sizes[0]
  );
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [prevImageUrl, setPrevImageUrl] = useState<string>(
    () => product.imageUrl
  );
  const [heroImageReady, setHeroImageReady] = useState<boolean>(() =>
    Boolean(cardSlotId)
  );
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Preload and decode all real color photographs for this product so swatch clicks swap seamlessly without flash
  useEffect(() => {
    for (const sw of product.altSwatches) {
      if (sw.imageUrl) {
        const img = new Image();
        img.src = sw.imageUrl;
        if (typeof img.decode === "function") {
          img.decode().catch(() => undefined);
        }
      }
    }
  }, [product]);

  const activeSwatch = product.altSwatches[selectedColorIdx] ?? {
    name: product.colorName,
    hex: product.swatchHex,
    imageUrl: product.imageUrl,
  };

  const activeImageUrl =
    selectedColorIdx === 0
      ? product.imageUrl
      : activeSwatch.imageUrl || product.imageUrl;

  const handleSelectColor = (idx: number) => {
    if (idx === selectedColorIdx) return;
    setPrevImageUrl(activeImageUrl);
    setSelectedColorIdx(idx);
  };

  const imageFitClass =
    product.imageFit === "contain" ? "object-contain p-10" : "object-cover";
  const imagePositionStyle = {
    objectPosition: product.imagePosition || "center center",
  };
  const hasSharedCard = Boolean(cardSlotId);

  return (
    <motion.div
      layoutRoot
      role="dialog"
      aria-modal="true"
      aria-label={`${product.name} details`}
      className="fixed inset-0 z-[45]"
    >
      {/* 1. Backdrop Layer (z-40) synced with SHARED_MODAL_SPRING duration */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.32, ease: SILKY_EASE }}
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs"
      />

      {/* 2. Modal Stage Layer (z-50 — always above backdrop on both enter and exit) */}
      <div
        className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          layoutId={hasSharedCard ? `product-card-${cardSlotId}` : undefined}
          initial={hasSharedCard ? undefined : { opacity: 0, scale: 0.95, y: 16 }}
          animate={hasSharedCard ? undefined : { opacity: 1, scale: 1, y: 0 }}
          exit={hasSharedCard ? undefined : { opacity: 0, scale: 0.96, y: 10 }}
          transition={
            hasSharedCard
              ? SHARED_MODAL_SPRING
              : { duration: 0.28, ease: SILKY_EASE }
          }
          style={{ borderRadius: 20 }}
          className="ux-scroll pointer-events-auto relative grid max-h-[90svh] w-full max-w-[880px] grid-cols-1 overflow-y-auto border border-black/10 bg-[#faf9f6] text-[#111216] shadow-2xl md:grid-cols-2 md:overflow-hidden"
        >
          {/* Close Button with layout="position" so it never distorts during card expansion */}
          <motion.button
            layout="position"
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            transition={{
              layout: SHARED_MODAL_SPRING,
              opacity: { duration: 0.2, ease: SILKY_EASE },
            }}
            onClick={onClose}
            aria-label="Close product details"
            className="ux-focus absolute top-4 right-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/92 text-[#111216] shadow-sm"
          >
            <X className="h-4 w-4" />
          </motion.button>

          {/* Left: Exact 3:4 Studio Photograph Frame synced in lockstep with the card's 3:4 photo */}
          <motion.div
            layoutId={hasSharedCard ? `product-image-${cardSlotId}` : undefined}
            transition={SHARED_MODAL_SPRING}
            className="relative aspect-[3/4] w-full overflow-hidden bg-[#efede8]"
          >
            {!hasSharedCard && (
              <div
                aria-hidden="true"
                className={`ux-skeleton pointer-events-none absolute inset-0 z-0 transition-opacity duration-300 ${
                  heroImageReady ? "opacity-0" : "opacity-100"
                }`}
              />
            )}
            {selectedColorIdx > 0 && (
              <img
                src={prevImageUrl}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                decoding="async"
                className={`absolute inset-0 h-full w-full ${imageFitClass}`}
                style={imagePositionStyle}
              />
            )}
            <img
              src={activeImageUrl}
              alt={`${product.name} in ${activeSwatch.name}`}
              referrerPolicy="no-referrer"
              decoding="async"
              onLoad={() => setHeroImageReady(true)}
              className={`relative z-10 h-full w-full transition-opacity duration-200 ${
                hasSharedCard || heroImageReady ? "opacity-100" : "opacity-0"
              } ${imageFitClass}`}
              style={imagePositionStyle}
            />
          </motion.div>

          {/* Right: Single unified panel using layout="position" counter-scaling so content reveals smoothly INSIDE the expanding card with zero delay or distortion */}
          <motion.div
            layout="position"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.14, ease: "easeOut" } }}
            transition={{
              layout: SHARED_MODAL_SPRING,
              opacity: { duration: 0.22, ease: SILKY_EASE },
            }}
            className="ux-scroll flex flex-col justify-between p-6 sm:p-9 md:max-h-[588px] md:overflow-y-auto"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#6c6f78]">
                <span className="font-bold tracking-[0.14em] text-[#111216] uppercase">
                  {product.brandLineName}
                </span>
                <span aria-hidden="true">·</span>
                <span>{product.departmentLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{product.subCategory}</span>
              </div>

              <h2 className="font-display mt-2 text-2xl leading-tight font-normal text-[#111216]">
                {product.name}
              </h2>

              <div className="mt-4 flex items-center justify-between gap-3 border-b border-black/10 pb-4">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="tabular-nums text-2xl font-bold text-[#111216]">
                    {formatInr(product.price)}
                  </span>
                  {product.originalPrice && (
                    <span className="tabular-nums text-sm font-medium text-[#8a8d96] line-through">
                      {formatInr(product.originalPrice)}
                    </span>
                  )}
                  {product.offerBadge && (
                    <span className="text-xs font-bold tracking-[0.06em] text-[#f05f16] uppercase">
                      {product.offerBadge}
                    </span>
                  )}
                </div>
                <span className="tabular-nums flex shrink-0 items-center gap-1 text-xs font-semibold text-[#111216]">
                  <Star className="h-3.5 w-3.5 fill-[#111216]" />
                  {product.rating.toFixed(1)}
                </span>
              </div>

              {/* Swatches with sliding Framer Motion ring */}
              <div className="mt-5">
                <div className="text-xs text-[#6c6f78]">
                  {activeSwatch.name}
                </div>
                <div className="mt-2.5 flex items-center gap-2.5">
                  {product.altSwatches.map((sw, idx) => {
                    const active = idx === selectedColorIdx;
                    return (
                      <motion.button
                        key={sw.name}
                        type="button"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.92 }}
                        transition={TACTILE_SPRING}
                        onClick={() => handleSelectColor(idx)}
                        aria-label={`Select ${sw.name}`}
                        aria-pressed={active}
                        title={sw.name}
                        className="ux-focus relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full p-0.5"
                      >
                        {active ? (
                          <motion.span
                            layoutId={`modal-swatch-ring-${product.id}`}
                            transition={SNAPPY_SPRING}
                            className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-[#111216]"
                          />
                        ) : (
                          <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-black/15" />
                        )}
                        <span
                          className="h-full w-full rounded-full"
                          style={{ backgroundColor: sw.hex }}
                        />
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Sizes with sliding Framer Motion highlight */}
              <div className="mt-5">
                <div className="text-xs text-[#6c6f78]">Size</div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {product.sizes.map((sz) => {
                    const active = sz === selectedSize;
                    return (
                      <motion.button
                        key={sz}
                        type="button"
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.94 }}
                        transition={TACTILE_SPRING}
                        onClick={() => setSelectedSize(sz)}
                        className={`ux-focus relative min-w-[46px] cursor-pointer whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                          active
                            ? "border-transparent text-white"
                            : "border-black/12 bg-white text-[#111216] hover:border-black/40"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId={`modal-size-pill-${product.id}`}
                            transition={SNAPPY_SPRING}
                            className="absolute inset-0 rounded-lg bg-[#111216]"
                          />
                        )}
                        <span className="relative z-10">{sz}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Compact Spec Row */}
              <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-black/10 pt-4 text-xs text-[#6c6f78]">
                <span>{product.fabric}</span>
                <span aria-hidden="true">·</span>
                <span>{product.fit}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-8 flex items-center gap-3">
              <motion.button
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.96 }}
                transition={TACTILE_SPRING}
                type="button"
                onClick={() => {
                  onAddToCart(
                    product,
                    selectedSize || product.sizes[0],
                    activeSwatch.name,
                    activeSwatch.hex,
                    activeImageUrl
                  );
                  setAddedFeedback(true);
                  window.setTimeout(() => setAddedFeedback(false), 1100);
                }}
                className="ux-focus flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#f05f16] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#ff7226]"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {addedFeedback ? (
                    <motion.span
                      key="added"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.16, ease: SILKY_EASE }}
                      className="inline-flex items-center gap-2"
                    >
                      <Check className="h-4 w-4" />
                      <span>Added</span>
                    </motion.span>
                  ) : (
                    <motion.span
                      key="add"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.16, ease: SILKY_EASE }}
                      className="inline-flex items-center gap-2"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      <span>Add to Bag</span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.9 }}
                animate={isWishlisted ? { scale: [1, 1.15, 1] } : { scale: 1 }}
                transition={TACTILE_SPRING}
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label={
                  isWishlisted ? "Remove from wishlist" : "Save to wishlist"
                }
                aria-pressed={isWishlisted}
                className={`ux-focus flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                  isWishlisted
                    ? "border-[#111216] bg-[#111216] text-white"
                    : "border-black/15 bg-white text-[#111216] hover:border-black/45"
                }`}
              >
                <Heart
                  className="h-4 w-4"
                  fill={isWishlisted ? "currentColor" : "none"}
                />
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  cardSlotId,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToCart,
}) => {
  return (
    <AnimatePresence>
      {product && (
        <ProductDetailModalContent
          key={product.id}
          product={product}
          cardSlotId={cardSlotId}
          isWishlisted={isWishlisted}
          onClose={onClose}
          onToggleWishlist={onToggleWishlist}
          onAddToCart={onAddToCart}
        />
      )}
    </AnimatePresence>
  );
};
