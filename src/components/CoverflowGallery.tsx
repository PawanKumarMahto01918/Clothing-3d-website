import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import type { CatalogProduct } from "../config/catalog";
import { formatInr } from "../config/hoodies";
import { SmoothImage } from "./SmoothImage";

export interface CoverflowOptions {
  /** Rotation angle in degrees applied to side cards facing the center */
  turn?: number;
  /** Horizontal spacing between outer stacked cards as a fraction of card width */
  spread?: number;
  /** Z-axis recess depth of unselected side cards as a fraction of card width */
  depth?: number;
  /** Horizontal gap between the center card and its immediate neighbors as a fraction of card width */
  centerSpacing?: number;
}

export interface GalleryArrangementResult {
  x: number;
  z: number;
  rotateY: number;
  scale: number;
  opacity: number;
  zIndex: number;
}

export type GalleryArrangeFn = (
  offset: number,
  cardWidth: number
) => GalleryArrangementResult;

/**
 * Motion 3D Coverflow arrangement factory matching:
 * `<Gallery arrange={coverflow({ turn: 45, spread: 0.25, depth: 0.6, centerSpacing: 0.9 })} />`
 */
export function coverflow({
  turn = 45,
  spread = 0.25,
  depth = 0.6,
  centerSpacing = 0.9,
}: CoverflowOptions = {}): GalleryArrangeFn {
  return (offset: number, cardWidth: number): GalleryArrangementResult => {
    const abs = Math.abs(offset);
    const sign = offset < 0 ? -1 : 1;
    const clampedUnit = Math.max(-1, Math.min(1, offset));

    // Smooth X displacement: generous centerSpacing around focal card, tighter spread stack outward
    const x =
      abs <= 1
        ? offset * cardWidth * centerSpacing
        : sign * cardWidth * (centerSpacing + (abs - 1) * spread);

    // Push side cards back along the Z axis by depth * cardWidth
    const z =
      -Math.min(1, abs) * (cardWidth * depth) -
      Math.max(0, abs - 1) * (cardWidth * 0.14);

    // Classic angled coverflow turn facing inward toward center
    const rotateY = -clampedUnit * turn;

    // Gentle optical scale & edge-to-edge depth fade across full viewport width
    const scale = 1 - Math.min(1, abs) * 0.055 - Math.max(0, abs - 1) * 0.025;
    const opacity =
      abs > 6.5 ? 0 : Math.max(0.28, 1 - Math.max(0, abs - 1.8) * 0.17);
    const zIndex = Math.round(100 - abs * 10);

    return { x, z, rotateY, scale, opacity, zIndex };
  };
}

interface CoverflowCardProps {
  product: CatalogProduct;
  index: number;
  isActive: boolean;
  progress: MotionValue<number>;
  cardWidth: number;
  cardHeight: number;
  arrange: GalleryArrangeFn;
  shouldSuppressClick: () => boolean;
  onFocus: () => void;
  onInspect: () => void;
}

const CoverflowCard: React.FC<CoverflowCardProps> = ({
  product,
  index,
  isActive,
  progress,
  cardWidth,
  cardHeight,
  arrange,
  shouldSuppressClick,
  onFocus,
  onInspect,
}) => {
  const x = useTransform(progress, (p) => arrange(index - p, cardWidth).x);
  const z = useTransform(progress, (p) => arrange(index - p, cardWidth).z);
  const rotateY = useTransform(
    progress,
    (p) => arrange(index - p, cardWidth).rotateY
  );
  const scale = useTransform(
    progress,
    (p) => arrange(index - p, cardWidth).scale
  );
  const opacity = useTransform(
    progress,
    (p) => arrange(index - p, cardWidth).opacity
  );
  const zIndex = useTransform(
    progress,
    (p) => arrange(index - p, cardWidth).zIndex
  );

  return (
    <motion.div
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        if (shouldSuppressClick()) return;
        if (isActive) {
          onInspect();
        } else {
          onFocus();
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (isActive) onInspect();
          else onFocus();
        }
      }}
      aria-label={
        isActive
          ? `View ${product.brandLineName} ${product.name}`
          : `Slide ${product.brandLineName} ${product.name} to center`
      }
      style={{
        width: cardWidth,
        height: cardHeight,
        left: `calc(50% - ${cardWidth / 2}px)`,
        top: `calc(50% - ${cardHeight / 2}px)`,
        x,
        z,
        rotateY,
        scale,
        opacity,
        zIndex,
      }}
      className={`ux-focus pointer-events-auto group absolute cursor-pointer overflow-hidden rounded-2xl bg-[#efede8] text-left ring-1 transition-[box-shadow,border-color] duration-200 ${
        isActive
          ? "ring-black/14 shadow-[0_26px_60px_rgba(17,18,22,0.24)]"
          : "ring-black/8 shadow-[0_14px_34px_rgba(17,18,22,0.14)] hover:ring-black/22"
      }`}
    >
      <div className="relative h-full w-full overflow-hidden bg-[#efede8]">
        <SmoothImage
          src={product.imageUrl}
          alt={`${product.brandLineName} ${product.name}`}
          className={`pointer-events-none select-none ${
            product.imageFit === "contain"
              ? "object-contain p-7"
              : "object-cover"
          }`}
          style={{
            objectPosition: product.imagePosition || "center center",
          }}
        />

        {/* Subtle side-card shade that lightens on hover to invite clicking */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-[#111216] transition-opacity duration-200 ${
            isActive ? "opacity-0" : "opacity-18 group-hover:opacity-4"
          }`}
        />

        {/* Bottom Editorial Scrim & Product Caption */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/82 via-black/32 to-transparent" />
        <div className="pointer-events-none absolute right-4 bottom-4 left-4 text-white">
          <div className="text-[10.5px] font-bold tracking-[0.14em] text-[#ff8e4f] uppercase">
            {product.brandLineName}
          </div>
          <div className="mt-0.5 truncate text-sm font-semibold text-white">
            {product.name}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-white/80">
            <span className="tabular-nums font-semibold text-white">
              {formatInr(product.price)}
            </span>
            {product.offerBadge && (
              <span className="text-[10px] font-bold tracking-[0.08em] text-[#ff8e4f] uppercase">
                {product.offerBadge}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export interface GalleryProps {
  items: CatalogProduct[];
  arrange?: GalleryArrangeFn;
  onInspectProduct: (product: CatalogProduct) => void;
  onQuickAddProduct?: (product: CatalogProduct) => void;
}

/**
 * Full Edge-to-Edge Interactive 3D Coverflow Product Gallery:
 * Supports horizontal touch swipe & pointer drag as well as side-card tap.
 * Swiping left/right smoothly scrubs the 3D cards and snaps with flick momentum;
 * tapping the centered card opens the full product detail view.
 */
export const Gallery: React.FC<GalleryProps> = ({
  items,
  arrange = coverflow({
    turn: 45,
    spread: 0.25,
    depth: 0.6,
    centerSpacing: 0.9,
  }),
  onInspectProduct,
}) => {
  const middleIndex = Math.min(
    Math.floor(items.length / 2),
    Math.max(0, items.length - 1)
  );
  const [activeIndex, setActiveIndex] = useState(middleIndex);
  const activeIndexRef = useRef(middleIndex);
  activeIndexRef.current = activeIndex;

  const [cardWidth, setCardWidth] = useState(292);
  const [isDragging, setIsDragging] = useState(false);

  const targetProgress = useMotionValue(middleIndex);
  const smoothProgress = useSpring(targetProgress, {
    stiffness: 175,
    damping: 25,
    mass: 0.85,
  });

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    startTime: number;
    startProgress: number;
    axis: "pending" | "horizontal" | "vertical";
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    startTime: 0,
    startProgress: middleIndex,
    axis: "pending",
  });

  const suppressClickUntilRef = useRef(0);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const updateSize = () => {
      if (window.innerWidth < 640) {
        setCardWidth(220);
      } else if (window.innerWidth < 1024) {
        setCardWidth(260);
      } else {
        setCardWidth(300);
      }
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const focusIndex = useCallback(
    (nextIdx: number) => {
      const maxIndex = Math.max(0, items.length - 1);
      const clamped = Math.max(0, Math.min(maxIndex, nextIdx));
      setActiveIndex(clamped);
      targetProgress.set(clamped);
    },
    [items.length, targetProgress]
  );

  // Mouse/pen horizontal drag gesture handlers (native touch listeners handle mobile touch swipes)
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "touch") return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        startTime: performance.now(),
        startProgress: targetProgress.get(),
        axis: "pending",
      };
    },
    [targetProgress]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;

      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      drag.lastX = e.clientX;

      if (drag.axis === "pending") {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.05) {
          drag.axis = "horizontal";
          setIsDragging(true);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Pointer capture optional on some mobile browsers
          }
        } else {
          drag.axis = "vertical";
          return;
        }
      }

      if (drag.axis !== "horizontal") return;

      const maxIndex = Math.max(0, items.length - 1);
      const stepPx = Math.max(120, cardWidth * 0.78);
      let nextProgress = drag.startProgress - dx / stepPx;

      // Soft rubber-band resistance past first/last card
      if (nextProgress < 0) {
        nextProgress = nextProgress * 0.3;
      } else if (nextProgress > maxIndex) {
        nextProgress = maxIndex + (nextProgress - maxIndex) * 0.3;
      }

      targetProgress.set(nextProgress);
    },
    [cardWidth, items.length, targetProgress]
  );

  const finishDrag = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;

      const wasHorizontal = drag.axis === "horizontal";
      const dx = e.clientX - drag.startX;
      const elapsed = Math.max(16, performance.now() - drag.startTime);
      const velocity = dx / elapsed; // px per ms

      drag.active = false;
      drag.pointerId = null;
      drag.axis = "pending";
      setIsDragging(false);

      if (wasHorizontal) {
        suppressClickUntilRef.current = performance.now() + 280;
        const current = targetProgress.get();
        let snapped = Math.round(current);

        // Quick flick advances at least one card in the swipe direction
        if (
          snapped === Math.round(drag.startProgress) &&
          (Math.abs(dx) > 32 || Math.abs(velocity) > 0.32)
        ) {
          snapped = Math.round(drag.startProgress) + (dx < 0 ? 1 : -1);
        }

        focusIndex(snapped);
      }
    },
    [focusIndex, targetProgress]
  );

  // Also support native touch events so iOS/Android Safari never swallows horizontal swipes
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;
    let touchStartProgress = 0;
    let touchAxis: "pending" | "horizontal" | "vertical" = "pending";

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchStartTime = performance.now();
      touchStartProgress = targetProgress.get();
      touchAxis = "pending";
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;

      if (touchAxis === "pending") {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        touchAxis = Math.abs(dx) > Math.abs(dy) * 1.05 ? "horizontal" : "vertical";
      }

      if (touchAxis !== "horizontal") return;
      e.preventDefault();

      const maxIndex = Math.max(0, items.length - 1);
      const stepPx = Math.max(120, cardWidth * 0.78);
      let nextProgress = touchStartProgress - dx / stepPx;
      if (nextProgress < 0) nextProgress = nextProgress * 0.3;
      else if (nextProgress > maxIndex)
        nextProgress = maxIndex + (nextProgress - maxIndex) * 0.3;
      targetProgress.set(nextProgress);
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (touchAxis !== "horizontal") return;
      touchAxis = "pending";
      suppressClickUntilRef.current = performance.now() + 280;

      const t = e.changedTouches[0];
      const dx = t ? t.clientX - touchStartX : 0;
      const elapsed = Math.max(16, performance.now() - touchStartTime);
      const velocity = dx / elapsed;

      let snapped = Math.round(targetProgress.get());
      if (
        snapped === Math.round(touchStartProgress) &&
        (Math.abs(dx) > 28 || Math.abs(velocity) > 0.28)
      ) {
        snapped = Math.round(touchStartProgress) + (dx < 0 ? 1 : -1);
      }
      focusIndex(snapped);
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [cardWidth, focusIndex, items.length, targetProgress]);

  const shouldSuppressClick = useCallback(
    () => performance.now() < suppressClickUntilRef.current,
    []
  );

  if (items.length === 0) return null;

  const cardHeight = Math.round((cardWidth * 4) / 3);

  return (
    <section
      aria-label="3D Product Coverflow Gallery"
      className="relative -mx-4 overflow-x-clip py-6 sm:left-1/2 sm:mx-0 sm:w-screen sm:-translate-x-1/2 sm:py-10"
    >
      {/* Perspective stage with smooth touch swipe & pointer drag (pan-y preserves vertical page scrolling) */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className={`relative h-[380px] w-full select-none sm:h-[445px] lg:h-[495px] ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{
          perspective: 1200,
          touchAction: "pan-y",
        }}
      >
        {items.map((product, idx) => (
          <CoverflowCard
            key={product.id}
            product={product}
            index={idx}
            isActive={idx === activeIndex}
            progress={smoothProgress}
            cardWidth={cardWidth}
            cardHeight={cardHeight}
            arrange={arrange}
            shouldSuppressClick={shouldSuppressClick}
            onFocus={() => focusIndex(idx)}
            onInspect={() => onInspectProduct(product)}
          />
        ))}
      </div>

      {/* Minimal hairline progress ticks below cards (also clickable) */}
      <div className="mt-5 flex items-center justify-center gap-1.5">
        {items.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => focusIndex(idx)}
              aria-label={`Slide ${item.name} to center`}
              className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                active
                  ? "w-6 bg-[#f05f16]"
                  : "w-1.5 bg-black/18 hover:bg-black/38"
              }`}
            />
          );
        })}
      </div>
    </section>
  );
};
