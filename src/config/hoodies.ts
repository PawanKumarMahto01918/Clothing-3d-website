import heroJacketFront from "../assets/images/hero_cutout_jacket_1796651309528.jpg";
import heroShirtFront from "../assets/images/hero_cutout_shirt_1796651309927.jpg";
import heroDressFront from "../assets/images/hero_cutout_dress_1796651312682.jpg";
import heroTraditionalFront from "../assets/images/hero_cutout_traditional_1796663729970.jpg";
import heroJacketBack from "../assets/images/hero_back_jacket_1796653420210.jpg";
import heroShirtBack from "../assets/images/hero_back_shirt_1796653422990.jpg";
import heroDressBack from "../assets/images/hero_back_dress_1796653426477.jpg";
import heroTraditionalBack from "../assets/images/hero_back_traditional_v2_1796666120948.jpg";

export type HoodieSize = "S" | "M" | "L" | "XL" | "XXL";

export type HoodieNavCategory =
  | "Men"
  | "Women"
  | "Kids"
  | "Collections"
  | "Customise";

export type AgletFinish = "gunmetal" | "gold" | "accent";

export interface HoodieCustomization {
  showChestGraphic: boolean;
  showSleeveX: boolean;
  showBackGraphic: boolean;
  agletFinish: AgletFinish;
}

export interface HoodieColorway {
  id: string;
  indexLabel: string;
  name: string;
  shortTitle: string;
  collectionTag: string;
  price: number;
  rating: number;
  reviewCount: string;
  description: string;
  swatchHex: string;
  accentHex: string;
  accentHoverHex: string;
  bgTopRgb: [number, number, number];
  bgGlowRgb: [number, number, number];
  bgBottomRgb: [number, number, number];
  fabricHex: string;
  fabricRibHex: string;
  fabricSheenHex: string;
  interiorHex: string;
  inkHex: string;
  drawstringHex: string;
  ribbonHex: string;
  ribbonTextHex: string;
  keyLightHex: string;
  rimLightHex: string;
  imageUrl: string;
  backImageUrl?: string;
  featuredInRail: boolean;
}

export interface HeroProduct {
  id: string;
  indexLabel: string; // "01".."05"
  shortTitle: string; // Two words for stacked display headline
  verticalWord: string; // Monumental vertical typography word
  collectionTag: string;
  price: number;
  rating: number;
  reviewCount: string;
  description: string;
  defaultColorIndex: number;
  useNativeColorTextures: boolean; // True for Hoodie (uses 5 pre-rendered PNGs), false for dynamic shader recoloring
  baseCutoutUrl?: string; // Neutral grey garment packshot on white studio bg
  backCutoutUrl?: string; // Back-print view studio packshot for 3D Lookbook & Customise
  departmentLabel: string;
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export const HOODIE_SIZES: HoodieSize[] = ["S", "M", "L", "XL", "XXL"];

export const NAV_CATEGORIES: HoodieNavCategory[] = [
  "Men",
  "Women",
  "Kids",
  "Collections",
  "Customise",
];

export const HERO_PRODUCTS: HeroProduct[] = [
  {
    id: "hero-hoodie",
    indexLabel: "01",
    shortTitle: "STREET HOODIE",
    verticalWord: "HOODIES",
    collectionTag: "NEXT GENERATION",
    price: 4999,
    rating: 4.8,
    reviewCount: "1.2k reviews",
    description:
      "Heavyweight 500gsm French terry engineered for sculptural street drape across every season.",
    defaultColorIndex: 0, // White (Bone Chalk)
    useNativeColorTextures: true,
    backCutoutUrl: "/assets/hoodies/bone-chalk-back.png",
    departmentLabel: "Core Street",
  },
  {
    id: "hero-traditional",
    indexLabel: "02",
    shortTitle: "TRADITIONAL DRESS",
    verticalWord: "HERITAGE",
    collectionTag: "HERITAGE EDITION",
    price: 8999,
    rating: 4.9,
    reviewCount: "810 reviews",
    description:
      "Tailored festive Anarkali silhouette featuring tonal mandarin collar embroidery and fluid flared pleats.",
    defaultColorIndex: 1, // Orange (Blood Orange)
    useNativeColorTextures: false,
    baseCutoutUrl: heroTraditionalFront,
    backCutoutUrl: heroTraditionalBack,
    departmentLabel: "Heritage Couture",
  },
  {
    id: "hero-jacket",
    indexLabel: "03",
    shortTitle: "BOMBER JACKET",
    verticalWord: "JACKETS",
    collectionTag: "OUTERWEAR SERIES",
    price: 6499,
    rating: 4.9,
    reviewCount: "940 reviews",
    description:
      "Oversized MA-1 utility bomber with tonal ribbed cuffs, brushed metallic zip, and sleeve pocket.",
    defaultColorIndex: 2, // Obsidian Black (same as before)
    useNativeColorTextures: false,
    baseCutoutUrl: heroJacketFront,
    backCutoutUrl: heroJacketBack,
    departmentLabel: "Atelier Outerwear",
  },
  {
    id: "hero-shirt",
    indexLabel: "04",
    shortTitle: "OXFORD SHIRT",
    verticalWord: "SHIRTS",
    collectionTag: "ATELIER DROP 04",
    price: 3299,
    rating: 4.8,
    reviewCount: "780 reviews",
    description:
      "Structured two-ply cotton overshirt featuring relaxed drop shoulders and crisp architectural tailoring.",
    defaultColorIndex: 3, // Green (Tactical Olive)
    useNativeColorTextures: false,
    baseCutoutUrl: heroShirtFront,
    backCutoutUrl: heroShirtBack,
    departmentLabel: "Atelier Shirting",
  },
  {
    id: "hero-dress",
    indexLabel: "05",
    shortTitle: "PLEATED DRESS",
    verticalWord: "DRESSES",
    collectionTag: "STUDIO SILK 05",
    price: 5899,
    rating: 4.9,
    reviewCount: "630 reviews",
    description:
      "Sculpted cinched-waist sleeveless midi dress with precision knife pleats for fluid evening movement.",
    defaultColorIndex: 4, // Blue (Midnight Navy)
    useNativeColorTextures: false,
    baseCutoutUrl: heroDressFront,
    backCutoutUrl: heroDressBack,
    departmentLabel: "Studio Silk",
  },
];

export const HOODIE_COLORWAYS: HoodieColorway[] = [
  {
    id: "bone-chalk",
    indexLabel: "01",
    name: "Bone Chalk",
    shortTitle: "CHALK HOODIE",
    collectionTag: "ATELIER DROP 01",
    price: 5199,
    rating: 4.8,
    reviewCount: "840 reviews",
    description:
      "Unbleached architectural bone weave with crisp drape and clean tailored structure.",
    swatchHex: "#ece7dc",
    accentHex: "#eb5e18",
    accentHoverHex: "#ff722a",
    bgTopRgb: [162, 148, 132],
    bgGlowRgb: [118, 106, 92],
    bgBottomRgb: [15, 16, 19],
    fabricHex: "#e6e0d4",
    fabricRibHex: "#d1cab9",
    fabricSheenHex: "#ffffff",
    interiorHex: "#211f1c",
    inkHex: "#16171b",
    drawstringHex: "#18191d",
    ribbonHex: "#15161a",
    ribbonTextHex: "#f5f2eb",
    keyLightHex: "#fffaf2",
    rimLightHex: "#ffe6c8",
    imageUrl: "/assets/hoodies/bone-chalk.png",
    backImageUrl: "/assets/hoodies/bone-chalk-back.png",
    featuredInRail: true,
  },
  {
    id: "blood-orange",
    indexLabel: "02",
    name: "Blood Orange",
    shortTitle: "STREET HOODIE",
    collectionTag: "NEXT GENERATION",
    price: 4999,
    rating: 4.8,
    reviewCount: "1.2k reviews",
    description:
      "Crafted for comfort. Designed for self-expression. Premium silhouettes for every vibe, every season.",
    swatchHex: "#c95119",
    accentHex: "#f05f16",
    accentHoverHex: "#ff7226",
    bgTopRgb: [132, 62, 28],
    bgGlowRgb: [108, 48, 22],
    bgBottomRgb: [13, 14, 18],
    fabricHex: "#b34514",
    fabricRibHex: "#94360d",
    fabricSheenHex: "#cf7542",
    interiorHex: "#120401",
    inkHex: "#141518",
    drawstringHex: "#131417",
    ribbonHex: "#111215",
    ribbonTextHex: "#f5f5f5",
    keyLightHex: "#f5e3cf",
    rimLightHex: "#9e4f28",
    imageUrl: "/assets/hoodies/blood-orange.png",
    featuredInRail: true,
  },
  {
    id: "obsidian-black",
    indexLabel: "03",
    name: "Obsidian Black",
    shortTitle: "SHADOW HOODIE",
    collectionTag: "STEALTH EDITION",
    price: 5299,
    rating: 4.9,
    reviewCount: "980 reviews",
    description:
      "Heavyweight 500gsm carbon-dyed French terry with tactical utility pocket and matte hardware.",
    swatchHex: "#121317",
    accentHex: "#f05f16",
    accentHoverHex: "#ff7226",
    bgTopRgb: [58, 63, 74],
    bgGlowRgb: [40, 44, 54],
    bgBottomRgb: [10, 11, 14],
    fabricHex: "#202229",
    fabricRibHex: "#15171b",
    fabricSheenHex: "#555c6d",
    interiorHex: "#07080a",
    inkHex: "#eceef2",
    drawstringHex: "#0d0e11",
    ribbonHex: "#0d0e11",
    ribbonTextHex: "#ffffff",
    keyLightHex: "#eef4ff",
    rimLightHex: "#8da7d8",
    imageUrl: "/assets/hoodies/obsidian-black.png",
    featuredInRail: true,
  },
  {
    id: "tactical-olive",
    indexLabel: "04",
    name: "Tactical Olive",
    shortTitle: "UTILITY HOODIE",
    collectionTag: "FIELD SERIES 04",
    price: 5499,
    rating: 4.7,
    reviewCount: "615 reviews",
    description:
      "Garment-washed military olive finish engineered for crisp structure and effortless layering.",
    swatchHex: "#3a432e",
    accentHex: "#8ba352",
    accentHoverHex: "#9db860",
    bgTopRgb: [86, 102, 62],
    bgGlowRgb: [62, 74, 45],
    bgBottomRgb: [13, 15, 13],
    fabricHex: "#495638",
    fabricRibHex: "#37402b",
    fabricSheenHex: "#879a6b",
    interiorHex: "#11150d",
    inkHex: "#121410",
    drawstringHex: "#141612",
    ribbonHex: "#141612",
    ribbonTextHex: "#e8ecd9",
    keyLightHex: "#f7fae8",
    rimLightHex: "#a8c474",
    imageUrl: "/assets/hoodies/tactical-olive.png",
    featuredInRail: true,
  },
  {
    id: "midnight-cobalt",
    indexLabel: "05",
    name: "Midnight Navy",
    shortTitle: "COBALT HOODIE",
    collectionTag: "NIGHT ARCHIVE",
    price: 5399,
    rating: 4.9,
    reviewCount: "520 reviews",
    description:
      "Deep indigo garment-dyed finish built for crisp structure and effortless all-season layering.",
    swatchHex: "#142c57",
    accentHex: "#3b76e8",
    accentHoverHex: "#5188f2",
    bgTopRgb: [28, 66, 136],
    bgGlowRgb: [18, 46, 102],
    bgBottomRgb: [11, 13, 20],
    fabricHex: "#1d3d78",
    fabricRibHex: "#142a54",
    fabricSheenHex: "#5582d6",
    interiorHex: "#070e1d",
    inkHex: "#edf2ff",
    drawstringHex: "#0d1322",
    ribbonHex: "#0d121f",
    ribbonTextHex: "#edf2ff",
    keyLightHex: "#edf4ff",
    rimLightHex: "#5e97ff",
    imageUrl: "/assets/hoodies/midnight-cobalt.png",
    featuredInRail: false,
  },
];

export const RAIL_ITEMS = HERO_PRODUCTS;

export function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

export function buildUrbanxStudioBackground(
  topRgb: [number, number, number],
  glowRgb: [number, number, number],
  bottomRgb: [number, number, number]
): string {
  const top = `rgb(${topRgb[0]}, ${topRgb[1]}, ${topRgb[2]})`;
  const glow = `rgba(${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]}, 0.96)`;
  const glowSoft = `rgba(${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]}, 0.44)`;
  const mid = `rgb(${Math.round(topRgb[0] * 0.46 + bottomRgb[0] * 0.54)}, ${Math.round(
    topRgb[1] * 0.46 + bottomRgb[1] * 0.54
  )}, ${Math.round(topRgb[2] * 0.46 + bottomRgb[2] * 0.54)})`;
  const deepMid = `rgb(${Math.round(topRgb[0] * 0.14 + bottomRgb[0] * 0.86)}, ${Math.round(
    topRgb[1] * 0.14 + bottomRgb[1] * 0.86
  )}, ${Math.round(topRgb[2] * 0.14 + bottomRgb[2] * 0.86)})`;
  const bottom = `rgb(${bottomRgb[0]}, ${bottomRgb[1]}, ${bottomRgb[2]})`;

  return [
    `radial-gradient(54% 62% at 48% 24%, ${glow} 0%, ${glowSoft} 44%, rgba(${bottomRgb[0]}, ${bottomRgb[1]}, ${bottomRgb[2]}, 0) 78%)`,
    `radial-gradient(52% 48% at 14% 6%, ${top} 0%, rgba(${topRgb[0]}, ${topRgb[1]}, ${topRgb[2]}, 0) 76%)`,
    `linear-gradient(176deg, ${top} 0%, ${mid} 38%, ${deepMid} 68%, ${bottom} 94%)`,
  ].join(", ");
}
