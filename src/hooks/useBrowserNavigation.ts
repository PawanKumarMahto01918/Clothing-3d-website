import { useCallback, useEffect, useRef, useState } from "react";
import {
  areRoutesEqual,
  initializeHistoryState,
  isHistoryEnvelope,
  parseHashToRoute,
  pushHistoryRoute,
  readHistoryEnvelope,
  replaceHistoryRoute,
  type AppRouteState,
} from "../utils/navigation";

export interface NavigateOptions {
  /** Replace the current history entry instead of pushing a new one */
  replace?: boolean;
}

export interface PopstateContext {
  route: AppRouteState;
  prevRoute: AppRouteState;
  savedScrollY: number;
}

interface UseBrowserNavigationOptions {
  /** Reads the active vertical scroll offset (window on mobile, scroll container on desktop) */
  getScrollY: () => number;
  /** Runs whenever browser Back / Forward restores a history entry */
  onPopRoute?: (ctx: PopstateContext) => void;
}

/**
 * Synchronizes PEHNAWA COLLECTIONS view state with real browser history (`pushState` / `popstate`)
 * so mobile and desktop Back buttons step cleanly through overlays, product pages, policies,
 * storefront departments, and the 3D Hero instead of exiting the site.
 */
export function useBrowserNavigation({
  getScrollY,
  onPopRoute,
}: UseBrowserNavigationOptions) {
  const [route, setRoute] = useState<AppRouteState>(() => {
    const existing = readHistoryEnvelope();
    if (existing) return existing.__pehnawaRoute;
    return parseHashToRoute(window.location.hash);
  });

  const routeRef = useRef<AppRouteState>(route);
  routeRef.current = route;

  const historyDepthRef = useRef<number>(
    readHistoryEnvelope()?.__pehnawaDepth ?? 0
  );

  const getScrollYRef = useRef(getScrollY);
  getScrollYRef.current = getScrollY;

  const onPopRouteRef = useRef(onPopRoute);
  onPopRouteRef.current = onPopRoute;

  // Guard to skip auto scroll-tracking while popstate scroll restoration is in flight
  const isPoppingRef = useRef(false);

  // Stamp initial history state once on mount so depth=0 is cleanly tracked
  useEffect(() => {
    const envelope = initializeHistoryState(routeRef.current);
    historyDepthRef.current = envelope.__pehnawaDepth;
  }, []);

  // Listen to browser / mobile hardware Back & Forward navigation
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const prevRoute = routeRef.current;
      let nextRoute: AppRouteState;
      let savedScrollY = 0;

      if (isHistoryEnvelope(event.state)) {
        nextRoute = event.state.__pehnawaRoute;
        historyDepthRef.current = event.state.__pehnawaDepth;
        savedScrollY = event.state.__pehnawaScrollY;
      } else {
        nextRoute = parseHashToRoute(window.location.hash);
        historyDepthRef.current = 0;
        savedScrollY = 0;
      }

      isPoppingRef.current = true;
      routeRef.current = nextRoute;
      setRoute(nextRoute);

      onPopRouteRef.current?.({
        route: nextRoute,
        prevRoute,
        savedScrollY,
      });

      window.setTimeout(() => {
        isPoppingRef.current = false;
      }, 650);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = useCallback(
    (
      updater: AppRouteState | ((prev: AppRouteState) => AppRouteState),
      options?: NavigateOptions
    ) => {
      const prev = routeRef.current;
      const next =
        typeof updater === "function" ? updater(prev) : { ...updater };

      if (areRoutesEqual(prev, next)) return;

      routeRef.current = next;
      setRoute(next);

      const scrollY = getScrollYRef.current();
      const envelope = options?.replace
        ? replaceHistoryRoute(next, scrollY)
        : pushHistoryRoute(prev, next, scrollY);

      historyDepthRef.current = envelope.__pehnawaDepth;
    },
    []
  );

  /**
   * Used by in-app Back & Close buttons:
   * - If we pushed history to get here, pops the real browser history stack so Back/Forward stay clean.
   * - If the user landed directly on this URL (depth === 0), safely navigates to `fallback` instead of closing the app.
   */
  const goBack = useCallback(
    (fallback: AppRouteState | ((prev: AppRouteState) => AppRouteState)) => {
      if (historyDepthRef.current > 0) {
        window.history.back();
        return;
      }
      navigate(fallback, { replace: true });
    },
    [navigate]
  );

  return {
    route,
    routeRef,
    isPoppingRef,
    navigate,
    goBack,
  };
}
