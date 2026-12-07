import React from "react";
import {
  HOODIE_COLORWAYS,
  HOODIE_SIZES,
  RAIL_ITEMS,
  type HoodieColorway,
  type HoodieSize,
} from "../config/hoodies";

interface PurchaseColumnProps {
  activeIndex: number;
  activeColorway: HoodieColorway;
  selectedSize: HoodieSize;
  isWishlisted: boolean;
  justAdded: boolean;
  thumbnails: Record<string, string>;
  onSelectColorway: (index: number) => void;
  onSelectSize: (size: HoodieSize) => void;
  onAddToCart: () => void;
  onToggleWishlist: () => void;
  onStepDrop: (dir: -1 | 1) => void;
}

export const PurchaseColumn: React.FC<PurchaseColumnProps> = ({
  activeIndex,
  activeColorway,
  selectedSize,
  isWishlisted,
  justAdded,
  thumbnails,
  onSelectColorway,
  onSelectSize,
  onAddToCart,
  onToggleWishlist,
  onStepDrop,
}) => {
  const railLen = RAIL_ITEMS.length;
  const activeRailIdx = Math.min(activeIndex, railLen - 1);
  const nextOneIdx = (activeIndex + 1) % railLen;
  const nextTwoIdx = (activeIndex + 2) % railLen;
  const nextOne = HOODIE_COLORWAYS[nextOneIdx];
  const nextTwo = HOODIE_COLORWAYS[nextTwoIdx];

  const nextTwoThumb =
    nextTwo.id === "bone-chalk" && thumbnails["bone-chalk-back"]
      ? thumbnails["bone-chalk-back"]
      : thumbnails[nextTwo.id];

  return (
    <aside
      aria-label="Product configuration and purchase"
      className="pointer-events-auto flex w-full flex-col justify-between sm:w-auto"
      style={{
        width: "min(100%, calc(348px * var(--s)))",
        paddingTop: "calc(34px * var(--s))",
      }}
    >
      <div>
        {/* NEW ARRIVAL outlined pill matching reference */}
        <div
          className="inline-block rounded-full border border-white/30 bg-white/[0.04] font-semibold tracking-[0.12em] text-white/95"
          style={{
            fontSize: "calc(10.5px * var(--s))",
            padding: "calc(5px * var(--s)) calc(14px * var(--s))",
          }}
        >
          NEW ARRIVAL
        </div>

        {/* Price + Rating row */}
        <div
          className="flex items-start justify-between"
          style={{ marginTop: "calc(12px * var(--s))" }}
        >
          <div
            className="tabular-nums font-bold leading-none tracking-[-0.02em] text-white"
            style={{ fontSize: "calc(38px * var(--s))" }}
          >
            ${activeColorway.price.toFixed(2)}
          </div>
          <div className="text-right">
            <div
              className="tabular-nums flex items-center justify-end font-semibold text-white"
              style={{
                fontSize: "calc(14px * var(--s))",
                gap: "calc(4px * var(--s))",
              }}
            >
              <span>{activeColorway.rating.toFixed(1)}</span>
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
              ({activeColorway.reviewCount})
            </div>
          </div>
        </div>

        {/* Colour Selector */}
        <div style={{ marginTop: "calc(18px * var(--s))" }}>
          <div
            className="font-medium text-white/70"
            style={{ fontSize: "calc(12px * var(--s))" }}
          >
            Colour :
          </div>
          <div
            className="font-semibold text-white"
            style={{
              fontSize: "calc(13.5px * var(--s))",
              marginTop: "calc(2px * var(--s))",
            }}
          >
            {activeColorway.name}
          </div>
          <div
            role="radiogroup"
            aria-label="Select hoodie colour"
            className="flex items-center"
            style={{
              marginTop: "calc(10px * var(--s))",
              gap: "calc(12px * var(--s))",
            }}
          >
            {HOODIE_COLORWAYS.map((cw, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={cw.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={cw.name}
                  title={cw.name}
                  onClick={() => onSelectColorway(idx)}
                  className={`ux-focus flex cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-110 ${
                    selected
                      ? "ring-[1.5px] ring-white"
                      : "ring-1 ring-white/25"
                  }`}
                  style={{
                    width: "calc(32px * var(--s))",
                    height: "calc(32px * var(--s))",
                    padding: "calc(3px * var(--s))",
                  }}
                >
                  <span
                    className="h-full w-full rounded-full"
                    style={{ backgroundColor: cw.swatchHex }}
                  />
                </button>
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
                <button
                  key={sz}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectSize(sz)}
                  className={`ux-focus cursor-pointer font-semibold transition-colors ${
                    active
                      ? "border border-white bg-white/10 text-white"
                      : "border border-white/18 bg-black/25 text-white/75 hover:border-white/45 hover:text-white"
                  }`}
                  style={{
                    height: "calc(34px * var(--s))",
                    borderRadius: "calc(6px * var(--s))",
                    fontSize: "calc(12px * var(--s))",
                  }}
                >
                  {sz}
                </button>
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
          <button
            type="button"
            onClick={onAddToCart}
            className="ux-focus flex flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-full font-semibold text-white shadow-[0_10px_28px_rgba(0,0,0,0.28)] transition-transform hover:scale-[1.015] active:scale-[0.985]"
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
            <span>{justAdded ? "Added to Cart" : "Add to Cart"}</span>
          </button>

          <button
            type="button"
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
          </button>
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
          {/* Card 1: Next Drop (Obsidian Black with white circular arrow button) */}
          <button
            type="button"
            onClick={() => onSelectColorway(nextOneIdx)}
            aria-label={`Preview ${nextOne.name}`}
            className="ux-focus group relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden border border-white/10 bg-[#23252c]/92 transition-colors hover:border-white/35"
            style={{
              borderRadius: "calc(14px * var(--s))",
              padding: "calc(10px * var(--s))",
            }}
          >
            {thumbnails[nextOne.id] && (
              <img
                src={thumbnails[nextOne.id]}
                alt={nextOne.name}
                className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
              />
            )}
            <span
              className="absolute flex items-center justify-center rounded-full bg-white text-[#141519] shadow-md transition-transform group-hover:translate-x-0.5"
              style={{
                right: "calc(12px * var(--s))",
                bottom: "calc(12px * var(--s))",
                width: "calc(32px * var(--s))",
                height: "calc(32px * var(--s))",
              }}
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  width: "calc(14px * var(--s))",
                  height: "calc(14px * var(--s))",
                }}
                aria-hidden="true"
              >
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </span>
          </button>

          {/* Card 2: Following Drop (Bone Chalk back graphic matching reference) */}
          <button
            type="button"
            onClick={() => onSelectColorway(nextTwoIdx)}
            aria-label={`Preview ${nextTwo.name}`}
            className="ux-focus group relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden border border-white/10 bg-[#23252c]/92 transition-colors hover:border-white/35"
            style={{
              borderRadius: "calc(14px * var(--s))",
              padding: "calc(10px * var(--s))",
            }}
          >
            {nextTwoThumb && (
              <img
                src={nextTwoThumb}
                alt={nextTwo.name}
                className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
              />
            )}
          </button>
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
            <span className="h-[1px] flex-1 bg-white/22" aria-hidden="true" />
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
            <button
              type="button"
              onClick={() => onStepDrop(-1)}
              aria-label="Previous hoodie drop"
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
            </button>
            <button
              type="button"
              onClick={() => onStepDrop(1)}
              aria-label="Next hoodie drop"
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
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
