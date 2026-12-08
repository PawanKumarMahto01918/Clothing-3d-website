import {
  CATALOG_PRODUCTS,
  STOREFRONT_PAGES,
  type CatalogProduct,
  type StorefrontPageId,
} from "../config/catalog";
import type { PolicyPageId } from "../components/PolicyPage";
import type { ActiveOverlay } from "../components/UrbanxOverlays";

export type AppSection = "hero" | "storefront";

export interface AppRouteState {
  section: AppSection;
  storefrontPage: StorefrontPageId;
  productId: string | null;
  policyPage: PolicyPageId | null;
  overlay: ActiveOverlay;
  lookbookOpen: boolean;
  quickViewProductId: string | null;
}

export interface HistoryEntryEnvelope {
  __pehnawaRoute: AppRouteState;
  __pehnawaDepth: number;
  __pehnawaScrollY: number;
}

export const DEFAULT_HERO_ROUTE: AppRouteState = {
  section: "hero",
  storefrontPage: "overview",
  productId: null,
  policyPage: null,
  overlay: null,
  lookbookOpen: false,
  quickViewProductId: null,
};

const VALID_STOREFRONT_IDS = new Set<string>(
  STOREFRONT_PAGES.map((page) => page.id)
);

const VALID_POLICY_IDS = new Set<PolicyPageId>([
  "shipping",
  "returns",
  "care",
  "privacy",
  "terms",
]);

const PRODUCT_BY_ID = new Map<string, CatalogProduct>(
  CATALOG_PRODUCTS.map((prod) => [prod.id, prod])
);

export function findCatalogProductById(
  productId: string | null
): CatalogProduct | null {
  if (!productId) return null;
  return PRODUCT_BY_ID.get(productId) ?? null;
}

export function isValidStorefrontPage(id: string): id is StorefrontPageId {
  return VALID_STOREFRONT_IDS.has(id);
}

export function isValidPolicyPage(id: string): id is PolicyPageId {
  return VALID_POLICY_IDS.has(id as PolicyPageId);
}

export function areRoutesEqual(a: AppRouteState, b: AppRouteState): boolean {
  return (
    a.section === b.section &&
    a.storefrontPage === b.storefrontPage &&
    a.productId === b.productId &&
    a.policyPage === b.policyPage &&
    a.overlay === b.overlay &&
    a.lookbookOpen === b.lookbookOpen &&
    a.quickViewProductId === b.quickViewProductId
  );
}

/**
 * Serializes any active app view into a clean, shareable hash URL.
 * Transient overlays use short readable hashes while full underlying page state
 * is preserved in `history.state` so Back returns smoothly to the exact prior view.
 */
export function serializeRouteToHash(route: AppRouteState): string {
  if (route.overlay === "cart") return "#/bag";
  if (route.overlay === "checkout") return "#/checkout";
  if (route.overlay === "search") return "#/search";
  if (route.overlay === "account") return "#/account";
  if (route.overlay === "customise") return "#/customise";
  if (route.lookbookOpen) return "#/lookbook";
  if (route.quickViewProductId) {
    return `#/quick-view/${encodeURIComponent(route.quickViewProductId)}`;
  }
  if (route.productId) {
    return `#/product/${encodeURIComponent(route.productId)}`;
  }
  if (route.policyPage) {
    return `#/policy/${encodeURIComponent(route.policyPage)}`;
  }
  if (route.section === "storefront") {
    return route.storefrontPage === "overview"
      ? "#/shop"
      : `#/shop/${encodeURIComponent(route.storefrontPage)}`;
  }
  return "";
}

/**
 * Parses `window.location.hash` on initial page load or manual URL entry
 * into a validated `AppRouteState`.
 */
export function parseHashToRoute(rawHash: string): AppRouteState {
  const cleaned = rawHash.replace(/^#\/?/, "").replace(/\/+$/, "").trim();
  if (!cleaned) return { ...DEFAULT_HERO_ROUTE };

  const segments = cleaned.split("/").map((seg) => {
    try {
      return decodeURIComponent(seg);
    } catch {
      return seg;
    }
  });

  const [head, tail] = segments;

  if (head === "shop") {
    const page: StorefrontPageId =
      tail && isValidStorefrontPage(tail) ? tail : "overview";
    return {
      ...DEFAULT_HERO_ROUTE,
      section: "storefront",
      storefrontPage: page,
    };
  }

  if (head === "product" && tail && PRODUCT_BY_ID.has(tail)) {
    return {
      ...DEFAULT_HERO_ROUTE,
      section: "storefront",
      productId: tail,
    };
  }

  if (head === "policy" && tail && isValidPolicyPage(tail)) {
    return {
      ...DEFAULT_HERO_ROUTE,
      section: "storefront",
      policyPage: tail,
    };
  }

  if (head === "quick-view" && tail && PRODUCT_BY_ID.has(tail)) {
    return {
      ...DEFAULT_HERO_ROUTE,
      section: "storefront",
      quickViewProductId: tail,
    };
  }

  if (head === "bag") {
    return { ...DEFAULT_HERO_ROUTE, section: "storefront", overlay: "cart" };
  }
  if (head === "checkout") {
    return {
      ...DEFAULT_HERO_ROUTE,
      section: "storefront",
      overlay: "checkout",
    };
  }
  if (head === "search") {
    return { ...DEFAULT_HERO_ROUTE, section: "storefront", overlay: "search" };
  }
  if (head === "account") {
    return {
      ...DEFAULT_HERO_ROUTE,
      section: "storefront",
      overlay: "account",
    };
  }
  if (head === "customise") {
    return { ...DEFAULT_HERO_ROUTE, section: "hero", overlay: "customise" };
  }
  if (head === "lookbook") {
    return { ...DEFAULT_HERO_ROUTE, section: "hero", lookbookOpen: true };
  }

  // Direct short department/policy aliases (e.g. #/men, #/terms)
  if (isValidStorefrontPage(head)) {
    return {
      ...DEFAULT_HERO_ROUTE,
      section: "storefront",
      storefrontPage: head,
    };
  }
  if (isValidPolicyPage(head)) {
    return {
      ...DEFAULT_HERO_ROUTE,
      section: "storefront",
      policyPage: head,
    };
  }

  return { ...DEFAULT_HERO_ROUTE };
}

function buildUrlForRoute(route: AppRouteState): string {
  const hash = serializeRouteToHash(route);
  const base = `${window.location.pathname}${window.location.search}`;
  return hash ? `${base}${hash}` : base;
}

export function isHistoryEnvelope(
  state: unknown
): state is HistoryEntryEnvelope {
  return (
    typeof state === "object" &&
    state !== null &&
    "__pehnawaRoute" in state &&
    "__pehnawaDepth" in state
  );
}

export function readHistoryEnvelope(): HistoryEntryEnvelope | null {
  try {
    const state = window.history.state;
    return isHistoryEnvelope(state) ? state : null;
  } catch {
    return null;
  }
}

export function initializeHistoryState(
  initialRoute: AppRouteState
): HistoryEntryEnvelope {
  const existing = readHistoryEnvelope();
  if (existing && areRoutesEqual(existing.__pehnawaRoute, initialRoute)) {
    return existing;
  }
  const envelope: HistoryEntryEnvelope = {
    __pehnawaRoute: initialRoute,
    __pehnawaDepth: existing ? existing.__pehnawaDepth : 0,
    __pehnawaScrollY: existing ? existing.__pehnawaScrollY : 0,
  };
  try {
    window.history.replaceState(envelope, "", buildUrlForRoute(initialRoute));
  } catch {
    // Ignore history API restrictions in sandboxed frames
  }
  return envelope;
}

/**
 * Stamps the user's current scroll position onto the active history entry,
 * then pushes a fresh browser history entry for the destination route.
 */
export function pushHistoryRoute(
  currentRoute: AppRouteState,
  nextRoute: AppRouteState,
  currentScrollY: number
): HistoryEntryEnvelope {
  const existing = readHistoryEnvelope();
  const currentDepth = existing ? existing.__pehnawaDepth : 0;

  try {
    const stampedCurrent: HistoryEntryEnvelope = {
      __pehnawaRoute: currentRoute,
      __pehnawaDepth: currentDepth,
      __pehnawaScrollY: Math.max(0, Math.round(currentScrollY)),
    };
    window.history.replaceState(
      stampedCurrent,
      "",
      buildUrlForRoute(currentRoute)
    );
  } catch {
    // Ignore sandboxed history errors
  }

  const nextEnvelope: HistoryEntryEnvelope = {
    __pehnawaRoute: nextRoute,
    __pehnawaDepth: currentDepth + 1,
    __pehnawaScrollY: 0,
  };

  try {
    window.history.pushState(nextEnvelope, "", buildUrlForRoute(nextRoute));
  } catch {
    // Ignore sandboxed history errors
  }

  return nextEnvelope;
}

export function replaceHistoryRoute(
  nextRoute: AppRouteState,
  scrollY = 0
): HistoryEntryEnvelope {
  const existing = readHistoryEnvelope();
  const depth = existing ? existing.__pehnawaDepth : 0;
  const envelope: HistoryEntryEnvelope = {
    __pehnawaRoute: nextRoute,
    __pehnawaDepth: depth,
    __pehnawaScrollY: Math.max(0, Math.round(scrollY)),
  };
  try {
    window.history.replaceState(envelope, "", buildUrlForRoute(nextRoute));
  } catch {
    // Ignore sandboxed history errors
  }
  return envelope;
}
