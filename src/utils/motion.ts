import { animate, type AnimationPlaybackControls } from "motion/react";

export const SILKY_EASE = [0.22, 1, 0.36, 1] as const;

export const SNAPPY_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 34,
  mass: 0.8,
};

export const SOFT_SPRING = {
  type: "spring" as const,
  stiffness: 300,
  damping: 30,
  mass: 0.85,
};

export const TACTILE_SPRING = {
  type: "spring" as const,
  stiffness: 520,
  damping: 30,
};

export const SHARED_MODAL_SPRING = {
  type: "spring" as const,
  visualDuration: 0.34,
  bounce: 0.06,
};

const activeVerticalScrolls = new WeakMap<
  HTMLElement | Window,
  AnimationPlaybackControls
>();
const activeHorizontalScrolls = new WeakMap<
  HTMLElement,
  AnimationPlaybackControls
>();

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Framer Motion spring/bezier-driven vertical scroll for smooth Hero <-> Storefront
 * and section jumps. Automatically cancels if the user grabs the scrollbar or wheels.
 */
export function smoothScrollVertical(
  container: HTMLElement | Window,
  targetTop: number,
  duration = 0.72
): void {
  const prev = activeVerticalScrolls.get(container);
  prev?.stop();

  const isWin = container === window;
  const startTop = isWin
    ? window.scrollY
    : (container as HTMLElement).scrollTop;
  const clampedTarget = Math.max(0, targetTop);

  if (prefersReducedMotion() || Math.abs(clampedTarget - startTop) < 2) {
    if (isWin) {
      window.scrollTo(0, clampedTarget);
    } else {
      (container as HTMLElement).scrollTop = clampedTarget;
    }
    return;
  }

  let controls: AnimationPlaybackControls | null = null;
  const targetEl: EventTarget = isWin ? window : (container as HTMLElement);

  const cancel = () => {
    controls?.stop();
    cleanup();
  };

  const cleanup = () => {
    targetEl.removeEventListener("wheel", cancel);
    targetEl.removeEventListener("touchstart", cancel);
    targetEl.removeEventListener("pointerdown", cancel);
  };

  targetEl.addEventListener("wheel", cancel, { passive: true });
  targetEl.addEventListener("touchstart", cancel, { passive: true });
  targetEl.addEventListener("pointerdown", cancel, { passive: true });

  controls = animate(startTop, clampedTarget, {
    duration,
    ease: SILKY_EASE,
    onUpdate: (latest) => {
      if (isWin) {
        window.scrollTo(0, latest);
      } else {
        (container as HTMLElement).scrollTop = latest;
      }
    },
    onComplete: () => {
      cleanup();
      activeVerticalScrolls.delete(container);
    },
    onStop: () => {
      cleanup();
      activeVerticalScrolls.delete(container);
    },
  });

  activeVerticalScrolls.set(container, controls);
}

/**
 * Framer Motion driven horizontal glide for storefront carousels.
 */
export function smoothScrollHorizontalBy(
  el: HTMLElement,
  deltaX: number,
  duration = 0.56
): void {
  const prev = activeHorizontalScrolls.get(el);
  prev?.stop();

  const startLeft = el.scrollLeft;
  const maxLeft = Math.max(0, el.scrollWidth - el.clientWidth);
  const targetLeft = Math.max(0, Math.min(maxLeft, startLeft + deltaX));

  if (prefersReducedMotion() || Math.abs(targetLeft - startLeft) < 2) {
    el.scrollLeft = targetLeft;
    return;
  }

  const controls = animate(startLeft, targetLeft, {
    duration,
    ease: SILKY_EASE,
    onUpdate: (latest) => {
      el.scrollLeft = latest;
    },
    onComplete: () => {
      activeHorizontalScrolls.delete(el);
    },
  });

  activeHorizontalScrolls.set(el, controls);
}
