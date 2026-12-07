export type HoodieSize = "S" | "M" | "L" | "XL" | "XXL";

export type HoodieNavCategory =
  | "Men"
  | "Women"
  | "Oversized"
  | "Customise"
  | "Collections";

export type AgletFinish = "gunmetal" | "gold" | "accent";

export interface HoodieCustomization {
  showChestGraphic: boolean;
  showSleeveX: boolean;
  showBackGraphic: boolean;
  agletFinish: AgletFinish;
}

export interface HoodieColorway {
  id: string;
  indexLabel: string; // "01", "02", "03", "04", "05"
  name: string;
  shortTitle: string;
  collectionTag: string;
  price: number;
  rating: number;
  reviewCount: string;
  description: string;
  // Swatch & UI accents
  swatchHex: string;
  accentHex: string;
  accentHoverHex: string;
  // Studio backdrop gradient RGB stops (top-glow, mid-glow, dark-base)
  bgTopRgb: [number, number, number];
  bgGlowRgb: [number, number, number];
  bgBottomRgb: [number, number, number];
  // 3D Garment PBR colours
  fabricHex: string;
  fabricRibHex: string;
  fabricSheenHex: string;
  interiorHex: string;
  inkHex: string; // Chest print & X sleeve patch color
  drawstringHex: string;
  ribbonHex: string;
  ribbonTextHex: string;
  keyLightHex: string;
  rimLightHex: string;
  imageUrl: string;
  backImageUrl?: string;
  featuredInRail: boolean; // 01..04 shown on left rail
}

export const HOODIE_SIZES: HoodieSize[] = ["S", "M", "L", "XL", "XXL"];

export const NAV_CATEGORIES: HoodieNavCategory[] = [
  "Men",
  "Women",
  "Oversized",
  "Customise",
  "Collections",
];

export const HOODIE_COLORWAYS: HoodieColorway[] = [
  {
    id: "blood-orange",
    indexLabel: "01",
    name: "Blood Orange",
    shortTitle: "STREET HOODIE",
    collectionTag: "NEXT GENERATION",
    price: 125.0,
    rating: 4.8,
    reviewCount: "1.2k reviews",
    description:
      "Crafted for comfort. Designed for self-expression. Premium hoodies for every vibe, every season.",
    swatchHex: "#ea5b12",
    accentHex: "#f05f16",
    accentHoverHex: "#ff7226",
    bgTopRgb: [228, 96, 22],
    bgGlowRgb: [212, 82, 16],
    bgBottomRgb: [14, 15, 19],
    fabricHex: "#e8540a",
    fabricRibHex: "#cf4606",
    fabricSheenHex: "#ff9b4a",
    interiorHex: "#120401",
    inkHex: "#141518",
    drawstringHex: "#131417",
    ribbonHex: "#111215",
    ribbonTextHex: "#f5f5f5",
    keyLightHex: "#ffeed9",
    rimLightHex: "#ff7a29",
    imageUrl: "/assets/hoodies/blood-orange.png",
    featuredInRail: true,
  },
  {
    id: "obsidian-black",
    indexLabel: "02",
    name: "Obsidian Black",
    shortTitle: "SHADOW HOODIE",
    collectionTag: "STEALTH EDITION",
    price: 135.0,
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
    fabricHex: "#1c1e23",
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
    id: "bone-chalk",
    indexLabel: "03",
    name: "Bone Chalk",
    shortTitle: "CHALK HOODIE",
    collectionTag: "ATELIER DROP 03",
    price: 130.0,
    rating: 4.8,
    reviewCount: "840 reviews",
    description:
      "Unbleached architectural bone fleece with high-density puff ink graphics and drop-shoulder drape.",
    swatchHex: "#ece7dc",
    accentHex: "#eb5e18",
    accentHoverHex: "#ff722a",
    bgTopRgb: [162, 148, 132],
    bgGlowRgb: [118, 106, 92],
    bgBottomRgb: [15, 16, 19],
    fabricHex: "#e2dcd0",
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
    id: "tactical-olive",
    indexLabel: "04",
    name: "Tactical Olive",
    shortTitle: "UTILITY HOODIE",
    collectionTag: "FIELD SERIES 04",
    price: 138.0,
    rating: 4.7,
    reviewCount: "615 reviews",
    description:
      "Garment-washed military olive fleece paired with MA-1 sleeve cargo pocket and YKK brushed zip.",
    swatchHex: "#3a432e",
    accentHex: "#8ba352",
    accentHoverHex: "#9db860",
    bgTopRgb: [86, 102, 62],
    bgGlowRgb: [62, 74, 45],
    bgBottomRgb: [13, 15, 13],
    fabricHex: "#444f36",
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
    price: 132.0,
    rating: 4.9,
    reviewCount: "520 reviews",
    description:
      "Deep indigo garment-dyed heavyweight cotton built for crisp structure and effortless all-season layering.",
    swatchHex: "#142c57",
    accentHex: "#3b76e8",
    accentHoverHex: "#5188f2",
    bgTopRgb: [28, 66, 136],
    bgGlowRgb: [18, 46, 102],
    bgBottomRgb: [11, 13, 20],
    fabricHex: "#1a3568",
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

export const RAIL_ITEMS = HOODIE_COLORWAYS.filter((c) => c.featuredInRail);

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
    // Luminous fiery spotlight centered directly behind the hood & upper torso
    `radial-gradient(54% 62% at 48% 24%, ${glow} 0%, ${glowSoft} 44%, rgba(${bottomRgb[0]}, ${bottomRgb[1]}, ${bottomRgb[2]}, 0) 78%)`,
    // Warm top-left studio wash behind URBANX & top of HOODIES
    `radial-gradient(52% 48% at 14% 6%, ${top} 0%, rgba(${topRgb[0]}, ${topRgb[1]}, ${topRgb[2]}, 0) 76%)`,
    // Vertical warm-to-obsidian studio cyclorama transition matching reference
    `linear-gradient(176deg, ${top} 0%, ${mid} 38%, ${deepMid} 68%, ${bottom} 94%)`,
  ].join(", ");
}
