import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { NAV_CATEGORIES, type HoodieNavCategory } from "../config/hoodies";
import { SILKY_EASE, SNAPPY_SPRING, TACTILE_SPRING } from "../utils/motion";

interface UrbanxHeaderProps {
  activeCategory: HoodieNavCategory;
  cartCount: number;
  cartPulseKey: number;
  loggedInUserName: string | null;
  onLogoClick: () => void;
  onSelectCategory: (cat: HoodieNavCategory) => void;
  onOpenSearch: () => void;
  onOpenAccount: () => void;
  onOpenCart: () => void;
}

export const UrbanxLogoMark: React.FC<{
  className?: string;
  style?: React.CSSProperties;
}> = ({ className = "h-6 w-6", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M5 7H14.5V23.5"
      stroke="currentColor"
      strokeWidth="3.6"
      strokeLinecap="square"
    />
    <path
      d="M25 7V18.5C25 22.1 22.2 25 18.6 25C16.9 25 15.4 24.3 14.3 23.2"
      stroke="currentColor"
      strokeWidth="3.6"
      strokeLinecap="square"
    />
  </svg>
);

export const UrbanxHeader: React.FC<UrbanxHeaderProps> = ({
  activeCategory,
  cartCount,
  cartPulseKey,
  loggedInUserName,
  onLogoClick,
  onSelectCategory,
  onOpenSearch,
  onOpenAccount,
  onOpenCart,
}) => {
  const firstName = loggedInUserName?.trim().split(/\s+/)[0] || null;
  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.52, ease: SILKY_EASE }}
      className="pointer-events-none relative z-[10] flex w-full items-center justify-between"
      style={{
        paddingLeft: "calc(44px * var(--s))",
        paddingRight: "calc(44px * var(--s))",
        paddingTop: "calc(26px * var(--s))",
      }}
    >
      {/* Zone 1 + Zone 2: PEHNAWA COLLECTIONS brand + 5 nav links aligned over editorial column */}
      <div
        className="flex items-center"
        style={{ gap: "calc(48px * var(--s))" }}
      >
        <motion.a
          href="#top"
          whileHover={{ opacity: 0.9 }}
          whileTap={{ scale: 0.97 }}
          transition={TACTILE_SPRING}
          onClick={(e) => {
            e.preventDefault();
            onLogoClick();
          }}
          className="ux-focus pointer-events-auto inline-flex shrink-0 items-center text-white no-underline"
          style={{ gap: "calc(9px * var(--s))" }}
        >
          <UrbanxLogoMark
            style={{
              width: "calc(22px * var(--s))",
              height: "calc(22px * var(--s))",
            }}
          />
          <span
            className="font-display whitespace-nowrap tracking-[0.05em]"
            style={{ fontSize: "calc(16.5px * var(--s))" }}
          >
            PEHNAWA COLLECTIONS
          </span>
        </motion.a>

        <nav
          aria-label="Primary categories"
          className="pointer-events-auto hidden items-center sm:flex"
          style={{ gap: "calc(34px * var(--s))" }}
        >
          {NAV_CATEGORIES.map((cat) => {
            const isActive = cat === activeCategory;
            return (
              <motion.button
                key={cat}
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                transition={TACTILE_SPRING}
                onClick={() => onSelectCategory(cat)}
                className={`ux-focus relative cursor-pointer whitespace-nowrap bg-transparent font-medium transition-colors ${
                  isActive ? "text-white" : "text-white/75 hover:text-white"
                }`}
                style={{
                  fontSize: "calc(14px * var(--s))",
                  paddingBottom: "calc(5px * var(--s))",
                }}
              >
                {cat}
                {isActive && (
                  <motion.span
                    layoutId="hero-header-underline"
                    transition={SNAPPY_SPRING}
                    className="absolute right-0 bottom-0 left-0 rounded-full bg-white"
                    style={{ height: "max(1.5px, calc(2px * var(--s)))" }}
                  />
                )}
              </motion.button>
            );
          })}
        </nav>
      </div>

      {/* Zone 3: Search, My Account, Solid White Shopping Bag with dark count badge */}
      <div
        className="pointer-events-auto flex shrink-0 items-center"
        style={{ gap: "calc(32px * var(--s))" }}
      >
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.95 }}
          transition={TACTILE_SPRING}
          onClick={onOpenSearch}
          className="ux-focus inline-flex cursor-pointer items-center whitespace-nowrap bg-transparent font-medium text-white/85 transition-colors hover:text-white"
          style={{
            fontSize: "calc(13.5px * var(--s))",
            gap: "calc(8px * var(--s))",
          }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              width: "calc(16px * var(--s))",
              height: "calc(16px * var(--s))",
            }}
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <span className="hidden sm:inline">Search</span>
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.95 }}
          transition={TACTILE_SPRING}
          onClick={onOpenAccount}
          className="ux-focus hidden cursor-pointer items-center whitespace-nowrap bg-transparent font-medium text-white/85 transition-colors hover:text-white sm:inline-flex"
          style={{
            fontSize: "calc(13.5px * var(--s))",
            gap: "calc(7px * var(--s))",
          }}
        >
          {firstName ? (
            <>
              <span
                className="flex items-center justify-center rounded-full bg-[#f05f16] font-bold text-white"
                style={{
                  width: "calc(20px * var(--s))",
                  height: "calc(20px * var(--s))",
                  fontSize: "calc(10px * var(--s))",
                }}
              >
                {firstName[0]?.toUpperCase()}
              </span>
              <span>{firstName}</span>
            </>
          ) : (
            <span>Sign In</span>
          )}
        </motion.button>

        <motion.button
          key={cartPulseKey}
          data-urbanx-cart-target="true"
          type="button"
          onClick={onOpenCart}
          aria-label={`Shopping bag with ${cartCount} items`}
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.93 }}
          initial={cartPulseKey > 0 ? { scale: 1 } : false}
          animate={cartPulseKey > 0 ? { scale: [1, 1.12, 1] } : { scale: 1 }}
          transition={{ duration: 0.28, ease: SILKY_EASE }}
          className="ux-focus relative flex shrink-0 cursor-pointer items-center justify-center bg-transparent text-white"
          style={{
            width: "calc(32px * var(--s))",
            height: "calc(32px * var(--s))",
          }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            style={{
              width: "calc(26px * var(--s))",
              height: "calc(26px * var(--s))",
            }}
            aria-hidden="true"
          >
            <path d="M7 7V6a5 5 0 0 1 10 0v1h2.2a1.8 1.8 0 0 1 1.79 1.98l-1.1 11A2.2 2.2 0 0 1 17.7 22H6.3a2.2 2.2 0 0 1-2.19-2.02l-1.1-11A1.8 1.8 0 0 1 4.8 7H7zm2 0h6V6a3 3 0 0 0-6 0v1z" />
          </svg>
          <AnimatePresence mode="popLayout">
            {cartCount > 0 && (
              <motion.span
                key={cartCount}
                initial={{ scale: 0.65, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.65, opacity: 0 }}
                transition={SNAPPY_SPRING}
                className="tabular-nums absolute flex items-center justify-center rounded-full bg-[#111216] font-bold text-white"
                style={{
                  top: "calc(-2px * var(--s))",
                  right: "calc(-4px * var(--s))",
                  minWidth: "calc(19px * var(--s))",
                  height: "calc(19px * var(--s))",
                  fontSize: "calc(10.5px * var(--s))",
                  padding: "0 calc(4px * var(--s))",
                }}
              >
                {cartCount}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>
    </motion.header>
  );
};
