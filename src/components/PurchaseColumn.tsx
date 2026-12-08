import React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  HERO_PRODUCTS,
  HOODIE_COLORWAYS,
  HOODIE_SIZES,
  formatInr,
  type HeroProduct,
  type HoodieColorway,
  type HoodieSize,
} from "../config/hoodies";
import { SILKY_EASE, SNAPPY_SPRING, TACTILE_SPRING } from "../utils/motion";

interface PurchaseColumnProps {
  activeProductIndex: number;
  activeProduct: HeroProduct;
  activeColorIndex: number;
  activeColorway: HoodieColorway;
  selectedSize: HoodieSize;
  isWishlisted: boolean;
  justAdded: boolean;
  thumbnails: Record<string, string>;
  onSelectProduct: (index: number) => void;
  onSelectColorway: (index: number) => void;
  onSelectSize: (size: HoodieSize) => void;
  onAddToCart: () => void;
  onToggleWishlist: () => void;
  onStepDrop: (dir: -1 | 1) => void;
}

export const PurchaseColumn: React.FC<PurchaseColumnProps> = ({
  activeProductIndex,
  activeProduct,
  activeColorIndex,
  activeColorway,
  selectedSize,
  isWishlisted,
  justAdded,
  thumbnails,
  onSelectProduct,
  onSelectColorway,
  onSelectSize,
  onAddToCart,
  onToggleWishlist,
  onStepDrop,
}) => {
  const railLen = HERO_PRODUCTS.length;
  const activeRailIdx = Math.min(activeProductIndex, railLen - 1);
  const nextOneIdx = (activeProductIndex + 1) % railLen;
  const nextTwoIdx = (activeProductIndex + 2) % railLen;
  const nextOne = HERO_PRODUCTS[nextOneIdx];
  const nextTwo = HERO_PRODUCTS[nextTwoIdx];

  return (
    <motion.aside
      aria-label="Product configuration and purchase"
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.56, ease: SILKY_EASE }}
      className="pointer-events-auto flex w-full flex-col justify-between sm:w-auto"
      style={{
        width: "min(100%, calc(348px * var(--s)))",
        paddingTop: "calc(34px * var(--s))",
      }}
    >
      <div>
        {/* NEW ARRIVAL outlined badge */}
        <div
          className="inline-block rounded-full border border-white/30 bg-white/[0.04] font-semibold tracking-[0.12em] text-white/95"
          style={{
            fontSize: "calc(10.5px * var(--s))",
            padding: "calc(5px * var(--s)) calc(14px * var(--s))",
          }}
        >
          NEW ARRIVAL
        </div>

        {/* Price + Rating row with smooth Framer Motion product swap */}
        <div
          className="flex items-start justify-between"
          style={{ marginTop: "calc(12px * var(--s))" }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeProduct.id}-price`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: SILKY_EASE }}
              className="tabular-nums font-bold leading-none tracking-[-0.02em] text-white"
              style={{ fontSize: "calc(38px * var(--s))" }}
            >
              {formatInr(activeProduct.price)}
            </motion.div>
          </AnimatePresence>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeProduct.id}-rating`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: SILKY_EASE }}
              className="text-right"
            >
              <div
                className="tabular-nums flex items-center justify-end font-semibold text-white"
                style={{
                  fontSize: "calc(14px * var(--s))",
                  gap: "calc(4px * var(--s))",
                }}
              >
                <span>{activeProduct.rating.toFixed(1)}</span>
                <span className="text-white" aria-hidden="true">
                  ★
                </span>
              </div>
              <div
                className="text-white/60"
                style={{
                  fontSize: "calc(11.5px * var(--s))",
                  marginTop: "calc(2px * var(--s))",
                }}
              >
                ({activeProduct.reviewCount})
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Colour Selector (desktop only — mobile renders below hero product thumbnails) */}
        <div className="hidden sm:block" style={{ marginTop: "calc(18px * var(--s))" }}>
          <div
            className="font-medium text-white/70"
            style={{ fontSize: "calc(12px * var(--s))" }}
          >
            Colour :
          </div>
          <div
            className="overflow-hidden"
            style={{ marginTop: "calc(2px * var(--s))" }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeColorway.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: SILKY_EASE }}
                className="font-semibold text-white"
                style={{ fontSize: "calc(13.5px * var(--s))" }}
              >
                {activeColorway.name}
              </motion.div>
            </AnimatePresence>
          </div>
          <div
            role="radiogroup"
            aria-label="Select garment colour"
            className="flex items-center"
            style={{
              marginTop: "calc(10px * var(--s))",
              gap: "calc(12px * var(--s))",
            }}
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
                  onClick={() => onSelectColorway(idx)}
                  className="ux-focus relative flex cursor-pointer items-center justify-center rounded-full"
                  style={{
                    width: "calc(32px * var(--s))",
                    height: "calc(32px * var(--s))",
                    padding: "calc(3px * var(--s))",
                  }}
                >
                  {selected ? (
                    <motion.span
                      layoutId="hero-color-ring"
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

        {/* Size Selector */}
        <div style={{ marginTop: "calc(18px * var(--s))" }}>
          <div
            className="font-medium text-white/70"
            style={{ fontSize: "calc(12px * var(--s))" }}
          >
            Size :
          </div>
          <div
            role="radiogroup"
            aria-label="Select size"
            className="grid grid-cols-5"
            style={{
              marginTop: "calc(8px * var(--s))",
              gap: "calc(8px * var(--s))",
            }}
          >
            {HOODIE_SIZES.map((sz) => {
              const active = sz === selectedSize;
              return (
                <motion.button
                  key={sz}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.94 }}
                  transition={TACTILE_SPRING}
                  onClick={() => onSelectSize(sz)}
                  className={`ux-focus relative cursor-pointer font-semibold transition-colors ${
                    active
                      ? "text-white"
                      : "border border-white/18 bg-black/25 text-white/75 hover:border-white/45 hover:text-white"
                  }`}
                  style={{
                    height: "calc(34px * var(--s))",
                    borderRadius: "calc(6px * var(--s))",
                    fontSize: "calc(12px * var(--s))",
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="hero-size-pill"
                      transition={SNAPPY_SPRING}
                      className="pointer-events-none absolute inset-0 border border-white bg-white/12"
                      style={{ borderRadius: "calc(6px * var(--s))" }}
                    />
                  )}
                  <span className="relative z-10">{sz}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Add to Cart + Wishlist Heart Row */}
        <div
          className="flex items-center"
          style={{
            marginTop: "calc(18px * var(--s))",
            gap: "calc(12px * var(--s))",
          }}
        >
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={TACTILE_SPRING}
            onClick={onAddToCart}
            className="ux-focus flex flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-full font-semibold text-white shadow-[0_10px_28px_rgba(0,0,0,0.28)]"
            style={{
              backgroundColor: activeColorway.accentHex,
              height: "calc(48px * var(--s))",
              fontSize: "calc(14.5px * var(--s))",
              gap: "calc(9px * var(--s))",
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              style={{
                width: "calc(17px * var(--s))",
                height: "calc(17px * var(--s))",
              }}
              aria-hidden="true"
            >
              <path d="M7 7V6a5 5 0 0 1 10 0v1h2.2a1.8 1.8 0 0 1 1.79 1.98l-1.1 11A2.2 2.2 0 0 1 17.7 22H6.3a2.2 2.2 0 0 1-2.19-2.02l-1.1-11A1.8 1.8 0 0 1 4.8 7H7zm2 0h6V6a3 3 0 0 0-6 0v1z" />
            </svg>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={justAdded ? "added" : "default"}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.16, ease: SILKY_EASE }}
              >
                {justAdded ? "Added to Cart" : "Add to Cart"}
              </motion.span>
            </AnimatePresence>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.9 }}
            animate={isWishlisted ? { scale: [1, 1.15, 1] } : { scale: 1 }}
            transition={TACTILE_SPRING}
            onClick={onToggleWishlist}
            aria-label={
              isWishlisted ? "Remove from wishlist" : "Save to wishlist"
            }
            aria-pressed={isWishlisted}
            className={`ux-focus flex shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors ${
              isWishlisted
                ? "border-white bg-white text-[#141519]"
                : "border-white/25 bg-black/30 text-white hover:border-white/60"
            }`}
            style={{
              width: "calc(48px * var(--s))",
              height: "calc(48px * var(--s))",
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill={isWishlisted ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                width: "calc(19px * var(--s))",
                height: "calc(19px * var(--s))",
              }}
              aria-hidden="true"
            >
              <path d="M12 21s-7-4.5-9.2-8.5C1.2 9.4 2.8 5.5 6.4 5.5c2.1 0 3.6 1.2 4.6 2.6 1-1.4 2.5-2.6 4.6-2.6 3.6 0 5.2 3.9 3.6 7-2.2 4-9.2 8.5-9.2 8.5z" />
            </svg>
          </motion.button>
        </div>

        {/* 3 Craft Highlights Row */}
        <div
          className="grid grid-cols-3"
          style={{
            marginTop: "calc(22px * var(--s))",
            gap: "calc(10px * var(--s))",
          }}
        >
          <div
            className="flex flex-col items-start"
            style={{ gap: "calc(7px * var(--s))" }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-white/80"
              style={{
                width: "calc(21px * var(--s))",
                height: "calc(21px * var(--s))",
              }}
              aria-hidden="true"
            >
              <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" />
              <path d="M16 8L2 22" />
              <path d="M17.5 15H9" />
            </svg>
            <span
              className="leading-snug text-white/75"
              style={{ fontSize: "calc(12px * var(--s))" }}
            >
              Premium
              <br />
              Fabric
            </span>
          </div>

          <div
            className="flex flex-col items-start"
            style={{ gap: "calc(7px * var(--s))" }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-white/80"
              style={{
                width: "calc(21px * var(--s))",
                height: "calc(21px * var(--s))",
              }}
              aria-hidden="true"
            >
              <path d="M8 4c-1.5 2-1.5 4 0 6s1.5 4 0 6" />
              <path d="M12 4c-1.5 2-1.5 4 0 6s1.5 4 0 6" />
              <path d="M16 4c-1.5 2-1.5 4 0 6s1.5 4 0 6" />
            </svg>
            <span
              className="leading-snug text-white/75"
              style={{ fontSize: "calc(12px * var(--s))" }}
            >
              All Season
              <br />
              Comfort
            </span>
          </div>

          <div
            className="flex flex-col items-start"
            style={{ gap: "calc(7px * var(--s))" }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-white/80"
              style={{
                width: "calc(21px * var(--s))",
                height: "calc(21px * var(--s))",
              }}
              aria-hidden="true"
            >
              <path d="M6 3h12l4 6-10 12L2 9l4-6z" />
              <path d="M2 9h20" />
              <path d="M12 21L8 9l4-6 4 6-4 12z" />
            </svg>
            <span
              className="leading-snug text-white/75"
              style={{ fontSize: "calc(12px * var(--s))" }}
            >
              Streetwear
              <br />
              Design
            </span>
          </div>
        </div>
      </div>

      {/* Bottom-Right 2 Next-Drop Preview Cards + Next Item Pagination */}
      <div style={{ marginTop: "calc(18px * var(--s))" }}>
        <div
          className="grid grid-cols-2"
          style={{ gap: "calc(14px * var(--s))" }}
        >
          {/* Card 1: Next Hero Product */}
          <motion.button
            type="button"
            whileHover={{ y: -3, scale: 1.015 }}
            whileTap={{ scale: 0.97 }}
            transition={TACTILE_SPRING}
            onClick={() => onSelectProduct(nextOneIdx)}
            aria-label={`Preview ${nextOne.shortTitle}`}
            className="ux-focus group relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden border border-white/12 bg-[#23252c]/92 transition-colors hover:border-white/35"
            style={{
              borderRadius: "calc(14px * var(--s))",
              padding: "calc(10px * var(--s))",
            }}
          >
            <AnimatePresence mode="wait">
              {thumbnails[nextOne.id] && (
                <motion.img
                  key={nextOne.id}
                  src={thumbnails[nextOne.id]}
                  alt={nextOne.shortTitle}
                  referrerPolicy="no-referrer"
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.24, ease: SILKY_EASE }}
                  className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                />
              )}
            </AnimatePresence>
          </motion.button>

          {/* Card 2: Following Hero Product */}
          <motion.button
            type="button"
            whileHover={{ y: -3, scale: 1.015 }}
            whileTap={{ scale: 0.97 }}
            transition={TACTILE_SPRING}
            onClick={() => onSelectProduct(nextTwoIdx)}
            aria-label={`Preview ${nextTwo.shortTitle}`}
            className="ux-focus group relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden border border-white/12 bg-[#23252c]/92 transition-colors hover:border-white/35"
            style={{
              borderRadius: "calc(14px * var(--s))",
              padding: "calc(10px * var(--s))",
            }}
          >
            <AnimatePresence mode="wait">
              {thumbnails[nextTwo.id] && (
                <motion.img
                  key={nextTwo.id}
                  src={thumbnails[nextTwo.id]}
                  alt={nextTwo.shortTitle}
                  referrerPolicy="no-referrer"
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.24, ease: SILKY_EASE }}
                  className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                />
              )}
            </AnimatePresence>
          </motion.button>
        </div>

        {/* Next Item Pagination Bar */}
        <div
          className="flex items-center justify-between"
          style={{
            marginTop: "calc(16px * var(--s))",
            gap: "calc(10px * var(--s))",
          }}
        >
          <div
            className="flex flex-1 items-center text-white/75"
            style={{
              fontSize: "calc(12px * var(--s))",
              gap: "calc(10px * var(--s))",
            }}
          >
            <span className="whitespace-nowrap font-medium">Next Item</span>
            <span className="relative h-[1px] flex-1 overflow-hidden bg-white/20" aria-hidden="true">
              <motion.span
                className="absolute inset-y-0 left-0 bg-white/75"
                animate={{ scaleX: (activeRailIdx + 1) / railLen }}
                transition={SNAPPY_SPRING}
                style={{ width: "100%", transformOrigin: "left center" }}
              />
            </span>
            <span className="tabular-nums whitespace-nowrap font-semibold text-white">
              {String(activeRailIdx + 1).padStart(2, "0")}{" "}
              <span className="font-normal text-white/45">
                / {String(railLen).padStart(2, "0")}
              </span>
            </span>
          </div>

          <div
            className="flex items-center"
            style={{ gap: "calc(8px * var(--s))" }}
          >
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.9 }}
              transition={TACTILE_SPRING}
              onClick={() => onStepDrop(-1)}
              aria-label="Previous hero drop"
              className="ux-focus flex cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/30 text-white transition-colors hover:border-white hover:bg-white/15"
              style={{
                width: "calc(34px * var(--s))",
                height: "calc(34px * var(--s))",
              }}
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  width: "calc(14px * var(--s))",
                  height: "calc(14px * var(--s))",
                }}
                aria-hidden="true"
              >
                <path d="M10 3.5L5.5 8 10 12.5" />
              </svg>
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.9 }}
              transition={TACTILE_SPRING}
              onClick={() => onStepDrop(1)}
              aria-label="Next hero drop"
              className="ux-focus flex cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/30 text-white transition-colors hover:border-white hover:bg-white/15"
              style={{
                width: "calc(34px * var(--s))",
                height: "calc(34px * var(--s))",
              }}
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  width: "calc(14px * var(--s))",
                  height: "calc(14px * var(--s))",
                }}
                aria-hidden="true"
              >
                <path d="M6 3.5L10.5 8 6 12.5" />
              </svg>
            </motion.button>
          </div>
        </div>
      </div>
    </motion.aside>
  );
};
