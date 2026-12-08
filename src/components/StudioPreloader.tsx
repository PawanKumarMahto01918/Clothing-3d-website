import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { SILKY_EASE } from "../utils/motion";

interface StudioPreloaderProps {
  /** Real hero load progress from 0 to 100 */
  progress: number;
  /** True once all WebGL hero textures, cutouts, and fonts are completely loaded */
  isHeroReady: boolean;
  /** Called once the diagonal split reveal finishes */
  onComplete: () => void;
}

const ACCENT_HEX = "#f05f16";
const SPLIT_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];

export const StudioPreloader: React.FC<StudioPreloaderProps> = ({
  progress,
  isHeroReady,
  onComplete,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [displayPct, setDisplayPct] = useState(0);
  const [reachedComplete, setReachedComplete] = useState(false);
  const [exiting, setExiting] = useState(false);

  // Subtle interactive 3D magnetic tilt for the central orbital ring
  const normX = useMotionValue(0);
  const normY = useMotionValue(0);

  const tiltX = useSpring(normY, { stiffness: 140, damping: 22 });
  const tiltY = useSpring(normX, { stiffness: 140, damping: 22 });
  const ringShiftX = useSpring(normX, { stiffness: 130, damping: 20 });
  const ringShiftY = useSpring(normY, { stiffness: 130, damping: 20 });

  // Smoothly interpolate displayed percentage toward real hero loading progress
  useEffect(() => {
    const target = isHeroReady ? 100 : Math.min(96, Math.max(progress, 8));
    let rafId = 0;

    const tick = () => {
      setDisplayPct((prev) => {
        if (prev >= target) return prev;
        const delta = target - prev;
        const step = Math.max(0.85, delta * (isHeroReady ? 0.22 : 0.12));
        const next = prev + step;
        return next >= target - 0.15 ? target : next;
      });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [progress, isHeroReady]);

  // Latch once both hero assets are ready AND counter visually hits 100%
  useEffect(() => {
    if (isHeroReady && displayPct >= 99.5 && !reachedComplete) {
      setReachedComplete(true);
    }
  }, [isHeroReady, displayPct, reachedComplete]);

  // Dedicated single-run exit sequence (only depends on reachedComplete so timers can NEVER be cancelled)
  useEffect(() => {
    if (!reachedComplete) return;

    const splitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 180);

    const unmountTimer = window.setTimeout(() => {
      onCompleteRef.current();
    }, 1080);

    return () => {
      window.clearTimeout(splitTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [reachedComplete]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (exiting) return;
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const nx = (x / rect.width - 0.5) * 2;
      const ny = (y / rect.height - 0.5) * 2;
      normX.set(nx * 14);
      normY.set(-ny * 14);
    },
    [exiting, normX, normY]
  );

  const handlePointerLeave = useCallback(() => {
    normX.set(0);
    normY.set(0);
  }, [normX, normY]);

  const roundedPct = Math.round(displayPct);
  const phaseLabel =
    roundedPct >= 100
      ? "Studio Ready"
      : roundedPct >= 75
        ? "Calibrating 3D Lighting"
        : roundedPct >= 40
          ? "Weaving Garment Textures"
          : "Preparing 3D Studio";

  return (
    <div
      ref={containerRef}
      role="status"
      aria-live="polite"
      aria-label={`Loading PEHNAWA COLLECTIONS: ${roundedPct}%`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`fixed inset-0 z-[120] select-none overflow-hidden text-[#111216] ${
        exiting ? "pointer-events-none" : "touch-none"
      }`}
    >
      {/* ================================================================== */}
      {/* DIAGONAL SPLIT CURTAIN — UPPER-LEFT LIGHT ALABASTER HALF           */}
      {/* ================================================================== */}
      <motion.div
        aria-hidden="true"
        initial={{ x: "0%", y: "0%" }}
        animate={exiting ? { x: "-104%", y: "-104%" } : { x: "0%", y: "0%" }}
        transition={{ duration: 0.86, ease: SPLIT_EASE }}
        style={{
          clipPath: "polygon(0 0, 100.4% 0, 0 100.4%)",
        }}
        className="absolute inset-0 bg-[#f6f4ef]"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(17,18,22,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,18,22,0.05) 1px, transparent 1px)",
            backgroundSize: "96px 96px",
          }}
        />
      </motion.div>

      {/* ================================================================== */}
      {/* DIAGONAL SPLIT CURTAIN — LOWER-RIGHT LIGHT ALABASTER HALF          */}
      {/* ================================================================== */}
      <motion.div
        aria-hidden="true"
        initial={{ x: "0%", y: "0%" }}
        animate={exiting ? { x: "104%", y: "104%" } : { x: "0%", y: "0%" }}
        transition={{ duration: 0.86, ease: SPLIT_EASE }}
        style={{
          clipPath: "polygon(100% -0.4%, 100% 100%, -0.4% 100%)",
        }}
        className="absolute inset-0 bg-[#f1eee7]"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(17,18,22,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,18,22,0.05) 1px, transparent 1px)",
            backgroundSize: "96px 96px",
          }}
        />
      </motion.div>

      {/* Subtle Architectural Diagonal Seam Line that draws across before splitting */}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <motion.line
          x1="100"
          y1="0"
          x2="0"
          y2="100"
          stroke={ACCENT_HEX}
          strokeWidth="0.16"
          initial={{ pathLength: 0, opacity: 0.35 }}
          animate={
            exiting
              ? { pathLength: 1, opacity: 0 }
              : {
                  pathLength: Math.min(1, displayPct / 100),
                  opacity: reachedComplete ? 0.75 : 0.28,
                }
          }
          transition={{ duration: exiting ? 0.25 : 0.35, ease: SILKY_EASE }}
        />
      </svg>

      {/* Foreground Minimal UI (fades smoothly right as the diagonal panels divide) */}
      <motion.div
        initial={{ opacity: 1, scale: 1 }}
        animate={
          exiting ? { opacity: 0, scale: 0.94 } : { opacity: 1, scale: 1 }
        }
        transition={{ duration: 0.24, ease: SILKY_EASE }}
        className="relative z-10 flex h-full w-full flex-col justify-between px-6 py-7 sm:px-10 sm:py-9"
      >
        {/* Top Minimal Wordmark Bar */}
        <div className="flex items-center justify-between text-[11px] font-semibold tracking-[0.22em] text-[#585b63] uppercase">
          <span className="font-display tracking-[0.14em] text-[#111216]">
            PEHNAWA COLLECTIONS
          </span>
          <span className="hidden sm:inline">Ranchi Studio</span>
        </div>

        {/* Center Minimal Interactive Sculpture & Tabular Counter */}
        <div className="flex flex-col items-center justify-center">
          <motion.div
            style={{
              rotateX: tiltX,
              rotateY: tiltY,
              transformPerspective: 900,
            }}
            className="relative flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64"
          >
            {/* Outer hairline ring */}
            <div className="pointer-events-none absolute inset-0 rounded-full border border-black/[0.09] bg-white/45 backdrop-blur-[2px]" />

            {/* Progress-sweeping minimal SVG orbital arc */}
            <svg
              aria-hidden="true"
              viewBox="0 0 220 220"
              className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
            >
              <circle
                cx="110"
                cy="110"
                r="108"
                fill="none"
                stroke={ACCENT_HEX}
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 108}
                strokeDashoffset={
                  2 * Math.PI * 108 * (1 - Math.min(100, displayPct) / 100)
                }
              />
            </svg>

            {/* Inner magnetically offset subtle ring */}
            <motion.div
              aria-hidden="true"
              style={{ x: ringShiftX, y: ringShiftY }}
              className="pointer-events-none absolute inset-6 rounded-full border border-black/[0.06]"
            />

            {/* Central Percentage Readout */}
            <div className="relative flex flex-col items-center text-center">
              <div className="font-display tabular-nums text-6xl leading-none font-normal tracking-tight text-[#111216] sm:text-7xl">
                {String(roundedPct).padStart(2, "0")}
                <span className="ml-0.5 text-2xl font-light text-[#f05f16] sm:text-3xl">
                  %
                </span>
              </div>
              <div className="mt-3 text-[10.5px] font-semibold tracking-[0.2em] text-[#585b63] uppercase">
                {phaseLabel}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom Quiet Footer Bar */}
        <div className="flex items-center justify-between text-[11px] font-medium text-[#6d7079]">
          <span className="tracking-[0.14em] uppercase">
            Ranchi · Jharkhand
          </span>
          <span className="tabular-nums tracking-[0.14em] uppercase">
            {roundedPct >= 100 ? "Opening" : "Loading Hero"}
          </span>
        </div>
      </motion.div>
    </div>
  );
};
