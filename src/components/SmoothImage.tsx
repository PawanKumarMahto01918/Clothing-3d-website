import React, { useEffect, useRef, useState } from "react";

/**
 * In-memory cache of image URLs that have finished loading in this session
 * so switching tabs, filtering brands/categories, or scrolling back never replays skeletons.
 */
const LOADED_IMAGE_URLS = new Set<string>();

export interface SmoothImageProps {
  src: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  skeletonClassName?: string;
  style?: React.CSSProperties;
  priority?: boolean;
  draggable?: boolean;
  ariaHidden?: boolean;
}

/**
 * Zero-layout-shift image loader:
 * - Positions both shimmer skeleton and <img> absolutely inside the locked parent aspect box
 *   so decoding an image never causes subpixel reflow, card shaking, or vertical shifting.
 * - Uses GPU-composited opacity fade-in only; cached images appear immediately.
 */
export const SmoothImage: React.FC<SmoothImageProps> = ({
  src,
  alt,
  className = "",
  wrapperClassName = "",
  skeletonClassName = "",
  style,
  priority = false,
  draggable = false,
  ariaHidden = false,
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState<boolean>(() =>
    LOADED_IMAGE_URLS.has(src)
  );

  useEffect(() => {
    if (LOADED_IMAGE_URLS.has(src)) {
      setLoaded(true);
      return;
    }
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      LOADED_IMAGE_URLS.add(src);
      setLoaded(true);
      return;
    }
    setLoaded(false);
  }, [src]);

  const handleReady = () => {
    LOADED_IMAGE_URLS.add(src);
    setLoaded(true);
  };

  return (
    <div
      className={`relative h-full w-full overflow-hidden ${wrapperClassName}`}
    >
      {/* Warm architectural shimmer skeleton locked to parent bounds */}
      <div
        aria-hidden="true"
        className={`ux-skeleton pointer-events-none absolute inset-0 transition-opacity duration-250 ease-out ${
          loaded ? "opacity-0" : "opacity-100"
        } ${skeletonClassName}`}
      />

      <img
        ref={imgRef}
        src={src}
        alt={alt}
        aria-hidden={ariaHidden || undefined}
        referrerPolicy="no-referrer"
        draggable={draggable}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onLoad={handleReady}
        onError={handleReady}
        className={`absolute inset-0 h-full w-full transition-opacity duration-250 ease-out ${
          loaded ? "opacity-100" : "opacity-0"
        } ${className}`}
        style={style}
      />
    </div>
  );
};
