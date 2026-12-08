import * as THREE from "three";
import {
  HERO_PRODUCTS,
  HOODIE_COLORWAYS,
  lerpRgb,
  type HoodieColorway,
  type HoodieCustomization,
} from "../config/hoodies";
import { CAROUSEL_EASE } from "../utils/easing";

export type GarmentCameraPreset = "hero" | "sleeve" | "back" | "spin";

export interface GarmentStageCallbacks {
  onReady: (thumbnails: Record<string, string>) => void;
  onBackgroundBlend: (
    topRgb: [number, number, number],
    glowRgb: [number, number, number],
    bottomRgb: [number, number, number]
  ) => void;
  onLoadProgress?: (
    loaded: number,
    total: number,
    isPrimaryReady: boolean
  ) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Edge flood-fill white background remover for studio packshots:
 * Cleanly keys out pure studio white from borders inward with feathered anti-aliased
 * alpha edges while keeping every interior garment pixel intact.
 */
function extractCutoutCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Background mask (1 = confirmed background)
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isNearWhiteBg = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    // Studio background is bright & neutral low-saturation white
    return minC >= 224 && maxC - minC <= 24;
  };

  const enqueue = (x: number, y: number) => {
    const idx = y * w + x;
    if (visited[idx]) return;
    if (isNearWhiteBg(idx)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Seed flood-fill from all 4 outer borders
  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) enqueue(x - 1, y);
    if (x < w - 1) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y < h - 1) enqueue(x, y + 1);
  }

  // Zero alpha on background and feather 1-2px border halo smoothly
  for (let i = 0; i < w * h; i++) {
    if (visited[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // Smooth anti-aliased edge pass to remove white fringe along garment silhouette
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (visited[idx]) continue;
      let bgNeighbors = 0;
      if (visited[idx - 1]) bgNeighbors++;
      if (visited[idx + 1]) bgNeighbors++;
      if (visited[idx - w]) bgNeighbors++;
      if (visited[idx + w]) bgNeighbors++;

      if (bgNeighbors > 0) {
        const o = idx * 4;
        const lum = (data[o] + data[o + 1] + data[o + 2]) / 3;
        if (lum > 185) {
          const factor = Math.max(0, Math.min(1, (238 - lum) / 60));
          data[o + 3] = Math.round(data[o + 3] * factor);
        } else if (bgNeighbors >= 2) {
          data[o + 3] = Math.round(data[o + 3] * 0.82);
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

/**
 * Generates a tinted transparent thumbnail dataURL from a neutral grey cutout canvas
 * so left-rail thumbnails, bag items, and fly-to-cart thumbnails match the active color!
 */
function buildTintedThumbnailDataUrl(
  srcCanvas: HTMLCanvasElement,
  hexColor: string
): string {
  const thumbSize = 240;
  const aspect = srcCanvas.width / srcCanvas.height;
  const tw = aspect >= 1 ? thumbSize : Math.round(thumbSize * aspect);
  const th = aspect >= 1 ? Math.round(thumbSize / aspect) : thumbSize;

  const c = document.createElement("canvas");
  c.width = tw;
  c.height = th;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(srcCanvas, 0, 0, tw, th);

  // Parse hex directly in sRGB (avoid THREE.Color linear conversion which double-darkens 2D canvas output)
  const cleanHex = hexColor.replace("#", "").trim();
  const parsed = parseInt(cleanHex, 16);
  const tr = ((parsed >> 16) & 255) / 255;
  const tg = ((parsed >> 8) & 255) / 255;
  const tb = (parsed & 255) / 255;
  const tintLum = tr * 0.299 + tg * 0.587 + tb * 0.114;

  const imgData = ctx.getImageData(0, 0, tw, th);
  const d = imgData.data;

  // Measure actual average luminance of opaque garment pixels for balanced exposure
  let lumSum = 0;
  let lumCount = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 24) continue;
    lumSum += (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255;
    lumCount++;
  }
  const refLum = Math.max(0.32, Math.min(0.72, lumCount > 0 ? lumSum / lumCount : 0.54));

  // Ensure dark fabrics (black bomber, olive shirt, navy dress) retain rich studio visibility
  const isVeryDark = tintLum < 0.16;
  const isDark = tintLum < 0.36;
  const baseLift = isVeryDark ? 0.09 : isDark ? 0.045 : 0.0;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 4) continue;
    const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255;
    const shade = Math.max(0, Math.min(1.65, lum / refLum));

    let r: number;
    let g: number;
    let b: number;

    if (tintLum > 0.72) {
      const s = 0.48 + 0.6 * shade;
      r = tr * s;
      g = tg * s;
      b = tb * s;
    } else {
      const shaped = isVeryDark
        ? 0.42 + 0.92 * Math.pow(shade, 0.92)
        : 0.28 + 0.88 * Math.pow(shade, 0.98);
      const hi =
        Math.pow(Math.max(0, shade - 0.84), 1.45) *
        (isVeryDark ? 0.26 : isDark ? 0.18 : 0.14);
      r = (tr + baseLift) * shaped + hi;
      g = (tg + baseLift) * shaped + hi;
      b = (tb + baseLift) * shaped + hi;
    }

    d[i] = Math.min(255, Math.max(0, Math.round(r * 255)));
    d[i + 1] = Math.min(255, Math.max(0, Math.round(g * 255)));
    d[i + 2] = Math.min(255, Math.max(0, Math.round(b * 255)));
  }

  ctx.putImageData(imgData, 0, 0);
  return c.toDataURL("image/png");
}

const VERTEX_SHADER = /* glsl */ `
  uniform sampler2D uTexFrom;
  uniform sampler2D uTexTo;
  uniform float uMix;
  uniform float uDepthScale;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;

    vec4 cFrom = texture2D(uTexFrom, uv);
    vec4 cTo = texture2D(uTexTo, uv);
    vec4 c = mix(cFrom, cTo, uMix);
    float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));

    vec2 centered = (uv - vec2(0.50, 0.48)) * vec2(2.0, 1.85);
    float r2 = clamp(dot(centered, centered), 0.0, 1.0);
    float dome = pow(1.0 - r2, 0.72) * 0.24;

    float zDisp = (dome + (lum - 0.35) * 0.055 * c.a) * uDepthScale;
    vec3 displaced = position + vec3(0.0, 0.0, zDisp);

    vec3 approxNorm = normalize(vec3(-centered.x * 0.55, -centered.y * 0.42, 1.0));
    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vNormalView = normalize(normalMatrix * approxNorm);
    vViewDir = normalize(-mvPos.xyz);

    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexFrom;
  uniform sampler2D uTexTo;
  uniform vec3 uTintFrom;
  uniform vec3 uTintTo;
  uniform float uUseTintFrom;
  uniform float uUseTintTo;
  uniform float uRefLumFrom;
  uniform float uRefLumTo;
  uniform float uPreserveGraphicFrom;
  uniform float uPreserveGraphicTo;
  uniform float uExposureFrom;
  uniform float uExposureTo;
  uniform float uMix;
  uniform float uOpacity;
  uniform vec3 uRimColor;
  uniform float uRimStrength;
  uniform float uSheenBoost;
  uniform vec2 uLightDir;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  vec3 applyGarmentDye(
    vec3 baseRgb,
    vec3 tintRgb,
    float useTint,
    float refLum,
    float preserveGraphic
  ) {
    if (useTint < 0.01) return baseRgb;

    // WebGL2 SRGB8_ALPHA8 textures & THREE.Color uniforms arrive in linear space;
    // convert to perceptual sRGB for accurate fabric shading and graphic chroma masking.
    vec3 baseSrgb = pow(max(baseRgb, vec3(0.0)), vec3(1.0 / 2.2));
    vec3 tintSrgb = pow(max(tintRgb, vec3(0.0)), vec3(1.0 / 2.2));

    float lum = dot(baseSrgb, vec3(0.299, 0.587, 0.114));
    float maxC = max(baseSrgb.r, max(baseSrgb.g, baseSrgb.b));
    float minC = min(baseSrgb.r, min(baseSrgb.g, baseSrgb.b));
    float sat = maxC - minC;

    float tintLum = dot(tintSrgb, vec3(0.299, 0.587, 0.114));
    float shade = clamp(lum / max(refLum, 0.2), 0.0, 1.32);

    vec3 dyedSrgb;
    if (tintLum > 0.72) {
      // Bright Bone Chalk: preserve airy chalk highlights while keeping true black ink crisp
      float darkInkDrop = smoothstep(0.05, 0.24, lum);
      dyedSrgb = tintSrgb * (0.36 + 0.66 * shade) * darkInkDrop;
    } else {
      // Rich saturated & obsidian dyes keeping all cloth pleats, ribs & folds 100% uniform
      float curvedShade = pow(shade, 1.18);
      float hiBoost =
        pow(clamp(lum - (refLum + 0.08), 0.0, 1.0), 1.8) *
        (tintLum < 0.22 ? 0.24 : 0.11);
      dyedSrgb = tintSrgb * curvedShade + vec3(hiBoost);
    }

    if (preserveGraphic > 0.5) {
      // Only protect genuinely saturated graphic ink (e.g. vermilion-orange artwork);
      // neutral grey / warm bone fabric has low saturation (< 0.12) and always dyes cleanly.
      float colorInkMask = smoothstep(0.16, 0.30, sat);

      // When garment fabric itself is warm blood-orange, shift orange ink to crisp ivory so it pops
      float isOrangeFabric =
        smoothstep(0.54, 0.68, tintSrgb.r) *
        (1.0 - smoothstep(0.36, 0.52, tintSrgb.g)) *
        (1.0 - smoothstep(0.18, 0.30, tintSrgb.b));
      vec3 vividInkSrgb = mix(
        baseSrgb,
        vec3(0.95, 0.92, 0.86),
        isOrangeFabric * 0.92
      );

      dyedSrgb = mix(dyedSrgb, vividInkSrgb, colorInkMask);
    }

    vec3 dyedLinear = pow(clamp(dyedSrgb, 0.0, 1.0), vec3(2.2));
    return mix(baseRgb, dyedLinear, useTint);
  }

  void main() {
    vec4 rawFrom = texture2D(uTexFrom, vUv);
    vec4 rawTo = texture2D(uTexTo, vUv);

    vec3 colFromRgb = applyGarmentDye(
      rawFrom.rgb,
      uTintFrom,
      uUseTintFrom,
      uRefLumFrom,
      uPreserveGraphicFrom
    );
    vec3 colToRgb = applyGarmentDye(
      rawTo.rgb,
      uTintTo,
      uUseTintTo,
      uRefLumTo,
      uPreserveGraphicTo
    );

    vec4 cFrom = vec4(colFromRgb * uExposureFrom, rawFrom.a);
    vec4 cTo = vec4(colToRgb * uExposureTo, rawTo.a);
    vec4 col = mix(cFrom, cTo, uMix);

    float finalAlpha = col.a * uOpacity;
    if (finalAlpha < 0.015) discard;

    vec3 n = normalize(vNormalView);
    vec3 v = normalize(vViewDir);
    float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.8);

    vec3 lightVec = normalize(vec3(uLightDir.x, uLightDir.y, 0.85));
    float spec = pow(clamp(dot(n, lightVec), 0.0, 1.0), 4.0) * 0.07 * uSheenBoost;

    vec3 lit = col.rgb * (1.0 + spec) + uRimColor * (fresnel * 0.16 * uRimStrength);
    gl_FragColor = vec4(lit, finalAlpha);
    #include <colorspace_fragment>
  }
`;

export class GarmentStage {
  private container: HTMLElement;
  private callbacks: GarmentStageCallbacks;
  private isSoftwareGl: boolean;
  private reducedMotion: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private hoodiePivot: THREE.Group;
  private hoodieMesh: THREE.Mesh;
  private outgoingMesh: THREE.Mesh;
  private shadowMesh: THREE.Mesh;
  private shaderMaterial: THREE.ShaderMaterial;
  private outgoingMaterial: THREE.ShaderMaterial;

  // Texture & cutout canvas registries
  private hoodieTextures = new Map<string, THREE.Texture>();
  private productCutoutTextures = new Map<string, THREE.Texture>();
  private productBackTextures = new Map<string, THREE.Texture>();
  private productCutoutCanvases = new Map<string, HTMLCanvasElement>();
  private placeholderTex: THREE.DataTexture;
  private thumbMap: Record<string, string> = {};

  // Active Product (0..3) & Colorway (0..4)
  private currentProductIdx = 0;
  private currentColorIdx = HERO_PRODUCTS[0].defaultColorIndex;
  private showingBackView = false;
  private showBackGraphicEnabled = true;

  private transition: {
    active: boolean;
    mode: "product" | "color";
    startTime: number;
    duration: number;
    fromProductIdx: number;
    toProductIdx: number;
    fromColorIdx: number;
    toColorIdx: number;
    spinDir: 1 | -1;
  } = {
    active: false,
    mode: "color",
    startTime: 0,
    duration: 1180,
    fromProductIdx: 0,
    toProductIdx: 0,
    fromColorIdx: HERO_PRODUCTS[0].defaultColorIndex,
    toColorIdx: HERO_PRODUCTS[0].defaultColorIndex,
    spinDir: 1,
  };

  // Interactive 3D tilt, pointer drag & camera presets
  private dragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragBaseYaw = 0;
  private dragBasePitch = 0;
  private targetYaw = 0;
  private targetPitch = 0;
  private currentYaw = 0;
  private currentPitch = 0;
  private hoverParallaxX = 0;
  private hoverParallaxY = 0;

  private autoSpinMode = false;
  private camPreset: GarmentCameraPreset = "hero";
  private targetCamPos = new THREE.Vector3(0, 0.16, 4.18);
  private targetLookAt = new THREE.Vector3(0, 0.16, 0);
  private currentCamPos = new THREE.Vector3(0, 0.16, 4.18);
  private currentLookAt = new THREE.Vector3(0, 0.16, 0);
  private baseDistance = 4.18;
  private isPhoneViewport = false;
  private phoneShiftY = 0;

  private clockStart = performance.now();
  private disposed = false;
  private frameId = 0;

  private readonly _colA = new THREE.Color();
  private readonly _colB = new THREE.Color();

  constructor(
    container: HTMLElement,
    reducedMotion: boolean,
    callbacks: GarmentStageCallbacks
  ) {
    this.container = container;
    this.reducedMotion = reducedMotion;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(320, container.clientWidth || window.innerWidth);
    const height = Math.max(360, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !this.isSoftwareGl,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setSize(width, height, false);
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);

    this.placeholderTex = new THREE.DataTexture(
      new Uint8Array([0, 0, 0, 0]),
      1,
      1,
      THREE.RGBAFormat
    );
    this.placeholderTex.needsUpdate = true;

    const initialColor =
      HOODIE_COLORWAYS[HERO_PRODUCTS[0].defaultColorIndex] ?? HOODIE_COLORWAYS[0];

    const createGarmentMaterial = () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTexFrom: { value: this.placeholderTex },
          uTexTo: { value: this.placeholderTex },
          uTintFrom: { value: new THREE.Color(initialColor.fabricHex) },
          uTintTo: { value: new THREE.Color(initialColor.fabricHex) },
          uUseTintFrom: { value: 0.0 },
          uUseTintTo: { value: 0.0 },
          uRefLumFrom: { value: 0.54 },
          uRefLumTo: { value: 0.54 },
          uPreserveGraphicFrom: { value: 0.0 },
          uPreserveGraphicTo: { value: 0.0 },
          uExposureFrom: { value: 1.0 },
          uExposureTo: { value: 1.0 },
          uMix: { value: 1.0 },
          uOpacity: { value: 1.0 },
          uDepthScale: { value: 1.0 },
          uRimColor: { value: new THREE.Color(initialColor.rimLightHex) },
          uRimStrength: { value: 1.0 },
          uSheenBoost: { value: 1.0 },
          uLightDir: { value: new THREE.Vector2(0.35, 0.45) },
        },
      });

    this.shaderMaterial = createGarmentMaterial();
    this.outgoingMaterial = createGarmentMaterial();
    this.outgoingMaterial.uniforms.uOpacity.value = 0.0;

    const geo = new THREE.PlaneGeometry(1.76, 2.09, 64, 76);
    this.hoodieMesh = new THREE.Mesh(geo, this.shaderMaterial);
    this.hoodieMesh.renderOrder = 2;

    this.outgoingMesh = new THREE.Mesh(geo, this.outgoingMaterial);
    this.outgoingMesh.visible = false;
    this.outgoingMesh.renderOrder = 3;

    this.hoodiePivot = new THREE.Group();
    this.hoodiePivot.add(this.hoodieMesh);
    this.hoodiePivot.add(this.outgoingMesh);
    this.scene.add(this.hoodiePivot);

    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sctx = shadowCanvas.getContext("2d")!;
    const grad = sctx.createRadialGradient(128, 140, 12, 128, 134, 122);
    grad.addColorStop(0, "rgba(6, 4, 8, 0.44)");
    grad.addColorStop(0.55, "rgba(6, 4, 8, 0.16)");
    grad.addColorStop(1, "rgba(6, 4, 8, 0)");
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(2.35, 2.55);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.position.set(0.02, -0.08, -0.38);
    this.shadowMesh.renderOrder = 1;
    this.scene.add(this.shadowMesh);

    const dom = this.renderer.domElement;
    dom.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    dom.addEventListener("webglcontextlost", this.onContextLost);
    dom.addEventListener("webglcontextrestored", this.onContextRestored);

    this.updateViewport(width, height, true);
    this.preloadStudioTextures();
    this.callbacks.onBackgroundBlend(
      initialColor.bgTopRgb,
      initialColor.bgGlowRgb,
      initialColor.bgBottomRgb
    );
    this.startLoop();
  }

  private emitThumbnails(): void {
    this.callbacks.onReady({ ...this.thumbMap });
  }

  private preloadStudioTextures(): void {
    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    for (const cw of HOODIE_COLORWAYS) {
      this.thumbMap[cw.id] = cw.imageUrl;
      if (cw.backImageUrl) {
        this.thumbMap[`${cw.id}-back`] = cw.backImageUrl;
      }
    }
    this.thumbMap["hero-hoodie"] = (
      HOODIE_COLORWAYS[HERO_PRODUCTS[0].defaultColorIndex] ?? HOODIE_COLORWAYS[0]
    ).imageUrl;
    for (const prod of HERO_PRODUCTS) {
      if (!prod.useNativeColorTextures && prod.baseCutoutUrl) {
        this.thumbMap[prod.id] = prod.baseCutoutUrl;
      }
    }
    this.emitThumbnails();

    // Compute exact total number of hero WebGL textures & cutout images to load
    let totalAssets = 0;
    for (const cw of HOODIE_COLORWAYS) {
      totalAssets += 1;
      if (cw.backImageUrl) totalAssets += 1;
    }
    for (const prod of HERO_PRODUCTS) {
      if (!prod.useNativeColorTextures && prod.baseCutoutUrl) totalAssets += 1;
      if (!prod.useNativeColorTextures && prod.backCutoutUrl) totalAssets += 1;
    }

    let loadedAssets = 0;
    let primaryReady = totalAssets === 0;
    const reportProgress = () => {
      if (this.disposed) return;
      this.callbacks.onLoadProgress?.(loadedAssets, totalAssets, primaryReady);
    };
    const markAssetDone = (isPrimary = false) => {
      loadedAssets = Math.min(totalAssets, loadedAssets + 1);
      if (isPrimary) {
        primaryReady = true;
      }
      reportProgress();
    };
    reportProgress();

    // 1. Load the 5 pre-rendered transparent Hoodie color PNGs
    HOODIE_COLORWAYS.forEach((cw, idx) => {
      const isInitialPrimary =
        idx === (HERO_PRODUCTS[0]?.defaultColorIndex ?? 0);

      loader.load(
        cw.imageUrl,
        (tex) => {
          if (this.disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAniso;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.needsUpdate = true;
          this.hoodieTextures.set(cw.id, tex);

          if (
            this.currentProductIdx === 0 &&
            idx === this.currentColorIdx &&
            !this.showingBackView
          ) {
            this.shaderMaterial.uniforms.uTexFrom.value = tex;
            this.shaderMaterial.uniforms.uTexTo.value = tex;
            this.shaderMaterial.uniforms.uUseTintFrom.value = 0.0;
            this.shaderMaterial.uniforms.uUseTintTo.value = 0.0;
            this.shaderMaterial.uniforms.uMix.value = 1.0;
          }
          markAssetDone(isInitialPrimary);
        },
        undefined,
        () => {
          markAssetDone(isInitialPrimary);
        }
      );

      if (cw.backImageUrl) {
        loader.load(
          cw.backImageUrl,
          (tex) => {
            if (this.disposed) {
              tex.dispose();
              return;
            }
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = maxAniso;
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.needsUpdate = true;
            this.productBackTextures.set("hero-hoodie", tex);

            if (this.currentProductIdx === 0 && this.showingBackView) {
              this.applyImmediateState(0, this.currentColorIdx, true);
            }
            markAssetDone(false);
          },
          undefined,
          () => {
            markAssetDone(false);
          }
        );
      }
    });

    // 2. Load the distinct studio product packshots (Jacket, Shirt, Dress, Ethnic) — front + backprint
    HERO_PRODUCTS.forEach((prod, prodIdx) => {
      if (!prod.useNativeColorTextures && prod.baseCutoutUrl) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          if (this.disposed) return;
          const cutoutCanvas = extractCutoutCanvas(img);
          this.productCutoutCanvases.set(prod.id, cutoutCanvas);

          const tex = new THREE.CanvasTexture(cutoutCanvas);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAniso;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.needsUpdate = true;
          this.productCutoutTextures.set(prod.id, tex);

          const defaultCw =
            HOODIE_COLORWAYS[prod.defaultColorIndex] ?? HOODIE_COLORWAYS[0];
          this.thumbMap[prod.id] = buildTintedThumbnailDataUrl(
            cutoutCanvas,
            defaultCw.fabricHex
          );
          for (const cw of HOODIE_COLORWAYS) {
            this.thumbMap[`${prod.id}::${cw.id}`] =
              buildTintedThumbnailDataUrl(cutoutCanvas, cw.fabricHex);
          }
          this.emitThumbnails();

          if (this.currentProductIdx === prodIdx && !this.showingBackView) {
            this.applyImmediateState(prodIdx, this.currentColorIdx, false);
          }
          markAssetDone(false);
        };
        img.onerror = () => {
          markAssetDone(false);
        };
        img.src = prod.baseCutoutUrl;
      }

      if (!prod.useNativeColorTextures && prod.backCutoutUrl) {
        const backImg = new Image();
        backImg.crossOrigin = "anonymous";
        backImg.onload = () => {
          if (this.disposed) return;
          const backCutoutCanvas = extractCutoutCanvas(backImg);
          const backTex = new THREE.CanvasTexture(backCutoutCanvas);
          backTex.colorSpace = THREE.SRGBColorSpace;
          backTex.anisotropy = maxAniso;
          backTex.minFilter = THREE.LinearMipmapLinearFilter;
          backTex.magFilter = THREE.LinearFilter;
          backTex.needsUpdate = true;
          this.productBackTextures.set(prod.id, backTex);

          if (this.currentProductIdx === prodIdx && this.showingBackView) {
            this.applyImmediateState(prodIdx, this.currentColorIdx, true);
          }
          markAssetDone(false);
        };
        backImg.onerror = () => {
          markAssetDone(false);
        };
        backImg.src = prod.backCutoutUrl;
      }
    });
  }

  private getTextureFor(
    productIdx: number,
    colorIdx: number,
    backView = this.showingBackView
  ): THREE.Texture {
    const prod = HERO_PRODUCTS[productIdx] ?? HERO_PRODUCTS[0];
    if (backView) {
      const backTex = this.productBackTextures.get(prod.id);
      if (backTex) return backTex;
    }
    if (prod.useNativeColorTextures) {
      const cw = HOODIE_COLORWAYS[colorIdx] ?? HOODIE_COLORWAYS[0];
      return this.hoodieTextures.get(cw.id) || this.placeholderTex;
    }
    return this.productCutoutTextures.get(prod.id) || this.placeholderTex;
  }

  private getTintParams(
    productIdx: number,
    colorIdx: number,
    backView = this.showingBackView
  ): {
    useTint: number;
    refLum: number;
    preserveGraphic: number;
    exposure: number;
  } {
    const prod = HERO_PRODUCTS[productIdx] ?? HERO_PRODUCTS[0];
    const activeCw = HOODIE_COLORWAYS[colorIdx] ?? HOODIE_COLORWAYS[0];
    const isOrange = activeCw.id === "blood-orange";
    // Keep orange garments rich & grounded without blown-out studio exposure
    const exposure = isOrange
      ? prod.useNativeColorTextures && !backView
        ? 0.78
        : 0.86
      : 1.0;

    if (backView) {
      const hasBackTex = this.productBackTextures.has(prod.id);
      const preserve = this.showBackGraphicEnabled ? 1.0 : 0.0;
      if (prod.useNativeColorTextures) {
        // Street Hoodie backprint uses bone-chalk-back.png (neutral cream fleece, refLum ~0.78)
        // On Bone Chalk colorway, render untouched unless back graphic is toggled off
        if (activeCw.id === "bone-chalk" && this.showBackGraphicEnabled) {
          return { useTint: 0.0, refLum: 0.78, preserveGraphic: 1.0, exposure };
        }
        return {
          useTint: hasBackTex ? 1.0 : 0.0,
          refLum: 0.78,
          preserveGraphic: preserve,
          exposure,
        };
      }
      return {
        useTint: 1.0,
        refLum: 0.54,
        preserveGraphic: hasBackTex ? preserve : 0.0,
        exposure,
      };
    }

    return {
      useTint: prod.useNativeColorTextures ? 0.0 : 1.0,
      refLum: 0.54,
      preserveGraphic: 0.0,
      exposure,
    };
  }

  private applyImmediateState(
    productIdx: number,
    colorIdx: number,
    backView: boolean
  ): void {
    const tex = this.getTextureFor(productIdx, colorIdx, backView);
    const cw = HOODIE_COLORWAYS[colorIdx] ?? HOODIE_COLORWAYS[0];
    const tint = this.getTintParams(productIdx, colorIdx, backView);

    this.shaderMaterial.uniforms.uTexFrom.value = tex;
    this.shaderMaterial.uniforms.uTexTo.value = tex;
    this.shaderMaterial.uniforms.uTintFrom.value.set(cw.fabricHex);
    this.shaderMaterial.uniforms.uTintTo.value.set(cw.fabricHex);
    this.shaderMaterial.uniforms.uUseTintFrom.value = tint.useTint;
    this.shaderMaterial.uniforms.uUseTintTo.value = tint.useTint;
    this.shaderMaterial.uniforms.uRefLumFrom.value = tint.refLum;
    this.shaderMaterial.uniforms.uRefLumTo.value = tint.refLum;
    this.shaderMaterial.uniforms.uPreserveGraphicFrom.value = tint.preserveGraphic;
    this.shaderMaterial.uniforms.uPreserveGraphicTo.value = tint.preserveGraphic;
    this.shaderMaterial.uniforms.uExposureFrom.value = tint.exposure;
    this.shaderMaterial.uniforms.uExposureTo.value = tint.exposure;
    this.shaderMaterial.uniforms.uMix.value = 1.0;
    this.shaderMaterial.uniforms.uOpacity.value = 1.0;
    this.shaderMaterial.uniforms.uRimColor.value.set(cw.rimLightHex);
  }

  public setProductAndColor(
    productIdx: number,
    colorIdx: number,
    direction: 1 | -1 = 1
  ): void {
    const safeProd =
      ((productIdx % HERO_PRODUCTS.length) + HERO_PRODUCTS.length) %
      HERO_PRODUCTS.length;
    const safeColor =
      ((colorIdx % HOODIE_COLORWAYS.length) + HOODIE_COLORWAYS.length) %
      HOODIE_COLORWAYS.length;

    if (
      safeProd === this.currentProductIdx &&
      safeColor === this.currentColorIdx &&
      !this.transition.active
    ) {
      return;
    }

    const fromProd = this.currentProductIdx;
    const fromColor = this.currentColorIdx;
    this.currentProductIdx = safeProd;
    this.currentColorIdx = safeColor;

    const isProductChange = fromProd !== safeProd;
    const backView = this.showingBackView;
    const fromTex = this.getTextureFor(fromProd, fromColor, backView);
    const toTex = this.getTextureFor(safeProd, safeColor, backView);
    const fromTint = this.getTintParams(fromProd, fromColor, backView);
    const toTint = this.getTintParams(safeProd, safeColor, backView);
    const fromCw = HOODIE_COLORWAYS[fromColor];
    const toCw = HOODIE_COLORWAYS[safeColor];

    if (this.reducedMotion) {
      this.transition.active = false;
      this.outgoingMesh.visible = false;
      this.hoodieMesh.position.set(0, 0, 0);
      this.hoodieMesh.rotation.set(0, 0, 0);
      this.hoodieMesh.scale.set(1, 1, 1);
      this.applyImmediateState(safeProd, safeColor, backView);
      this.callbacks.onBackgroundBlend(
        toCw.bgTopRgb,
        toCw.bgGlowRgb,
        toCw.bgBottomRgb
      );
      return;
    }

    if (isProductChange) {
      // BACK-TO-FRONT 3D DEPTH ARRIVAL (inspired by original car depth showcase):
      // Outgoing garment sweeps smoothly forward & past camera while the new garment
      // emerges from deep in the background forward into the foreground spotlight!
      this.outgoingMaterial.uniforms.uTexFrom.value = fromTex;
      this.outgoingMaterial.uniforms.uTexTo.value = fromTex;
      this.outgoingMaterial.uniforms.uTintFrom.value.set(fromCw.fabricHex);
      this.outgoingMaterial.uniforms.uTintTo.value.set(fromCw.fabricHex);
      this.outgoingMaterial.uniforms.uUseTintFrom.value = fromTint.useTint;
      this.outgoingMaterial.uniforms.uUseTintTo.value = fromTint.useTint;
      this.outgoingMaterial.uniforms.uRefLumFrom.value = fromTint.refLum;
      this.outgoingMaterial.uniforms.uRefLumTo.value = fromTint.refLum;
      this.outgoingMaterial.uniforms.uPreserveGraphicFrom.value =
        fromTint.preserveGraphic;
      this.outgoingMaterial.uniforms.uPreserveGraphicTo.value =
        fromTint.preserveGraphic;
      this.outgoingMaterial.uniforms.uExposureFrom.value = fromTint.exposure;
      this.outgoingMaterial.uniforms.uExposureTo.value = fromTint.exposure;
      this.outgoingMaterial.uniforms.uMix.value = 1.0;
      this.outgoingMaterial.uniforms.uOpacity.value = 1.0;
      this.outgoingMaterial.uniforms.uRimColor.value.set(fromCw.rimLightHex);
      this.outgoingMesh.position.set(0, 0, 0);
      this.outgoingMesh.rotation.set(0, 0, 0);
      this.outgoingMesh.scale.set(1, 1, 1);
      this.outgoingMesh.visible = true;

      this.shaderMaterial.uniforms.uTexFrom.value = toTex;
      this.shaderMaterial.uniforms.uTexTo.value = toTex;
      this.shaderMaterial.uniforms.uTintFrom.value.set(toCw.fabricHex);
      this.shaderMaterial.uniforms.uTintTo.value.set(toCw.fabricHex);
      this.shaderMaterial.uniforms.uUseTintFrom.value = toTint.useTint;
      this.shaderMaterial.uniforms.uUseTintTo.value = toTint.useTint;
      this.shaderMaterial.uniforms.uRefLumFrom.value = toTint.refLum;
      this.shaderMaterial.uniforms.uRefLumTo.value = toTint.refLum;
      this.shaderMaterial.uniforms.uPreserveGraphicFrom.value =
        toTint.preserveGraphic;
      this.shaderMaterial.uniforms.uPreserveGraphicTo.value =
        toTint.preserveGraphic;
      this.shaderMaterial.uniforms.uExposureFrom.value = toTint.exposure;
      this.shaderMaterial.uniforms.uExposureTo.value = toTint.exposure;
      this.shaderMaterial.uniforms.uMix.value = 1.0;
      this.shaderMaterial.uniforms.uOpacity.value = 0.0;
      this.shaderMaterial.uniforms.uRimColor.value.set(toCw.rimLightHex);

      // Configure start pose & render order based on scroll direction:
      // Forward (+1): outgoing sweeps forward past camera, incoming emerges back-to-front from right
      // Reverse (-1): outgoing recedes into deep background, incoming returns front-to-back from right
      if (direction === 1) {
        this.hoodieMesh.renderOrder = 2;
        this.outgoingMesh.renderOrder = 3;
        this.hoodieMesh.position.set(0.34, 0.07, -5.0);
        this.hoodieMesh.scale.set(0.56, 0.56, 0.56);
        this.hoodieMesh.rotation.set(0, 0.24, 0);
      } else {
        this.outgoingMesh.renderOrder = 2;
        this.hoodieMesh.renderOrder = 3;
        this.hoodieMesh.position.set(0.58, -0.06, 2.25);
        this.hoodieMesh.scale.set(1.28, 1.28, 1.28);
        this.hoodieMesh.rotation.set(0, 0.26, 0);
      }

      this.transition = {
        active: true,
        mode: "product",
        startTime: performance.now(),
        duration: 1180,
        fromProductIdx: fromProd,
        toProductIdx: safeProd,
        fromColorIdx: fromColor,
        toColorIdx: safeColor,
        spinDir: direction,
      };
    } else {
      // Same product, live colorway dye morph (works seamlessly on Front AND Back Print!)
      this.outgoingMesh.visible = false;
      this.hoodieMesh.position.set(0, 0, 0);
      this.hoodieMesh.rotation.set(0, 0, 0);
      this.hoodieMesh.scale.set(1, 1, 1);
      this.shaderMaterial.uniforms.uTexFrom.value = fromTex;
      this.shaderMaterial.uniforms.uTexTo.value = toTex;
      this.shaderMaterial.uniforms.uTintFrom.value.set(fromCw.fabricHex);
      this.shaderMaterial.uniforms.uTintTo.value.set(toCw.fabricHex);
      this.shaderMaterial.uniforms.uUseTintFrom.value = fromTint.useTint;
      this.shaderMaterial.uniforms.uUseTintTo.value = toTint.useTint;
      this.shaderMaterial.uniforms.uRefLumFrom.value = fromTint.refLum;
      this.shaderMaterial.uniforms.uRefLumTo.value = toTint.refLum;
      this.shaderMaterial.uniforms.uPreserveGraphicFrom.value =
        fromTint.preserveGraphic;
      this.shaderMaterial.uniforms.uPreserveGraphicTo.value =
        toTint.preserveGraphic;
      this.shaderMaterial.uniforms.uExposureFrom.value = fromTint.exposure;
      this.shaderMaterial.uniforms.uExposureTo.value = toTint.exposure;
      this.shaderMaterial.uniforms.uMix.value = 0.0;
      this.shaderMaterial.uniforms.uOpacity.value = 1.0;

      this.transition = {
        active: true,
        mode: "color",
        startTime: performance.now(),
        duration: 680,
        fromProductIdx: fromProd,
        toProductIdx: safeProd,
        fromColorIdx: fromColor,
        toColorIdx: safeColor,
        spinDir: direction,
      };
    }
  }

  public applyCustomization(custom: HoodieCustomization): void {
    const rim = custom.showChestGraphic ? 1.0 : 0.45;
    const sheen =
      custom.agletFinish === "gold"
        ? 1.65
        : custom.agletFinish === "accent"
          ? 1.35
          : 1.0;
    const depth = custom.showSleeveX ? 1.0 : 0.6;
    const backChanged = this.showBackGraphicEnabled !== custom.showBackGraphic;
    this.showBackGraphicEnabled = custom.showBackGraphic;

    this.shaderMaterial.uniforms.uRimStrength.value = rim;
    this.shaderMaterial.uniforms.uSheenBoost.value = sheen;
    this.shaderMaterial.uniforms.uDepthScale.value = depth;
    this.outgoingMaterial.uniforms.uRimStrength.value = rim;
    this.outgoingMaterial.uniforms.uSheenBoost.value = sheen;
    this.outgoingMaterial.uniforms.uDepthScale.value = depth;

    if (backChanged && this.showingBackView && !this.transition.active) {
      this.applyImmediateState(
        this.currentProductIdx,
        this.currentColorIdx,
        true
      );
    }
  }

  public setCameraPreset(preset: GarmentCameraPreset): void {
    this.camPreset = preset;
    this.autoSpinMode = preset === "spin";

    if (preset === "back") {
      this.showingBackView = true;
      if (!this.transition.active) {
        this.applyImmediateState(
          this.currentProductIdx,
          this.currentColorIdx,
          true
        );
      } else {
        const backTex = this.getTextureFor(
          this.currentProductIdx,
          this.currentColorIdx,
          true
        );
        const backTint = this.getTintParams(
          this.currentProductIdx,
          this.currentColorIdx,
          true
        );
        this.shaderMaterial.uniforms.uTexTo.value = backTex;
        this.shaderMaterial.uniforms.uUseTintTo.value = backTint.useTint;
        this.shaderMaterial.uniforms.uRefLumTo.value = backTint.refLum;
        this.shaderMaterial.uniforms.uPreserveGraphicTo.value =
          backTint.preserveGraphic;
        this.shaderMaterial.uniforms.uExposureTo.value = backTint.exposure;
        if (this.transition.mode === "product") {
          this.shaderMaterial.uniforms.uTexFrom.value = backTex;
          this.shaderMaterial.uniforms.uUseTintFrom.value = backTint.useTint;
          this.shaderMaterial.uniforms.uRefLumFrom.value = backTint.refLum;
          this.shaderMaterial.uniforms.uPreserveGraphicFrom.value =
            backTint.preserveGraphic;
          this.shaderMaterial.uniforms.uExposureFrom.value = backTint.exposure;
        }
      }
      const backShiftY = this.isPhoneViewport ? this.phoneShiftY : 0.02;
      this.targetCamPos.set(0, backShiftY, this.baseDistance * 0.98);
      this.targetLookAt.set(0, backShiftY, 0);
      this.targetYaw = 0;
      this.targetPitch = 0;
      return;
    }

    if (this.showingBackView) {
      this.showingBackView = false;
      if (!this.transition.active) {
        this.applyImmediateState(
          this.currentProductIdx,
          this.currentColorIdx,
          false
        );
      } else {
        const frontTex = this.getTextureFor(
          this.currentProductIdx,
          this.currentColorIdx,
          false
        );
        const frontTint = this.getTintParams(
          this.currentProductIdx,
          this.currentColorIdx,
          false
        );
        this.shaderMaterial.uniforms.uTexTo.value = frontTex;
        this.shaderMaterial.uniforms.uUseTintTo.value = frontTint.useTint;
        this.shaderMaterial.uniforms.uRefLumTo.value = frontTint.refLum;
        this.shaderMaterial.uniforms.uPreserveGraphicTo.value =
          frontTint.preserveGraphic;
        this.shaderMaterial.uniforms.uExposureTo.value = frontTint.exposure;
        if (this.transition.mode === "product") {
          this.shaderMaterial.uniforms.uTexFrom.value = frontTex;
          this.shaderMaterial.uniforms.uUseTintFrom.value = frontTint.useTint;
          this.shaderMaterial.uniforms.uRefLumFrom.value = frontTint.refLum;
          this.shaderMaterial.uniforms.uPreserveGraphicFrom.value =
            frontTint.preserveGraphic;
          this.shaderMaterial.uniforms.uExposureFrom.value = frontTint.exposure;
        }
      }
    }

    if (preset === "sleeve") {
      this.targetCamPos.set(0.46, -0.05, this.baseDistance * 0.56);
      this.targetLookAt.set(0.44, -0.08, 0);
      this.targetYaw = -0.22;
      this.targetPitch = 0.04;
    } else {
      const heroShiftX = this.isPhoneViewport ? 0 : -0.02;
      const heroShiftY = this.isPhoneViewport ? this.phoneShiftY : 0.16;
      this.targetCamPos.set(heroShiftX, heroShiftY, this.baseDistance);
      this.targetLookAt.set(heroShiftX, heroShiftY, 0);
      this.targetYaw = 0;
      this.targetPitch = 0;
    }
  }

  public updateViewport(width: number, height: number, snap = false): void {
    const w = Math.max(320, width);
    const h = Math.max(300, height);
    const aspect = w / h;

    this.renderer.setSize(w, h, false);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    const isPhone = w < 640;
    this.isPhoneViewport = isPhone;
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
    const distForHeight = 1.99 / (0.81 * 2 * tanHalfFov) + 0.16;
    const distForWidth = isPhone
      ? 1.66 / (0.84 * 2 * tanHalfFov * aspect) + 0.16
      : 1.66 / (0.43 * 2 * tanHalfFov * aspect) + 0.16;

    this.baseDistance = isPhone
      ? Math.max(distForHeight * 1.15, distForWidth)
      : Math.max(distForHeight, distForWidth);

    const visibleHeight = 2 * this.baseDistance * tanHalfFov;
    this.phoneShiftY = isPhone ? -visibleHeight * 0.145 : 0;

    if (this.camPreset !== "sleeve") {
      const shiftX = isPhone ? 0 : -0.02;
      const shiftY = isPhone ? this.phoneShiftY : 0.155;
      this.targetCamPos.set(shiftX, shiftY, this.baseDistance);
      this.targetLookAt.set(shiftX, shiftY, 0);
    }

    if (snap) {
      this.currentCamPos.copy(this.targetCamPos);
      this.currentLookAt.copy(this.targetLookAt);
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentLookAt);
    }
  }

  private onPointerDown = (e: PointerEvent) => {
    this.dragging = true;
    this.autoSpinMode = false;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragBaseYaw = this.targetYaw;
    this.dragBasePitch = this.targetPitch;
  };

  private onPointerMove = (e: PointerEvent) => {
    const w = window.innerWidth || 1440;
    const h = window.innerHeight || 900;
    const nx = (e.clientX / w) * 2 - 1;
    const ny = (e.clientY / h) * 2 - 1;

    this.hoverParallaxX = nx;
    this.hoverParallaxY = ny;

    if (this.dragging) {
      const dx = (e.clientX - this.dragStartX) / Math.max(320, w * 0.45);
      const dy = (e.clientY - this.dragStartY) / Math.max(320, h * 0.45);
      this.targetYaw = Math.max(-0.52, Math.min(0.52, this.dragBaseYaw + dx * 0.95));
      this.targetPitch = Math.max(
        -0.26,
        Math.min(0.26, this.dragBasePitch + dy * 0.55)
      );
    }
  };

  private onPointerUp = () => {
    if (!this.dragging) return;
    this.dragging = false;
    if (this.camPreset === "hero") {
      this.targetYaw = 0;
      this.targetPitch = 0;
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  private onContextRestored = () => {
    if (!this.disposed) this.startLoop();
  };

  private stepFrame(now: number): void {
    const elapsedSec = (now - this.clockStart) * 0.001;

    let desiredYaw = this.targetYaw;
    let desiredPitch = this.targetPitch;
    if (!this.reducedMotion) {
      this.hoodiePivot.position.y = Math.sin(elapsedSec * 1.4) * 0.022;
      if (this.autoSpinMode) {
        desiredYaw = Math.sin(elapsedSec * 1.15) * 0.44;
        desiredPitch = Math.cos(elapsedSec * 0.85) * 0.09;
      } else if (!this.dragging) {
        desiredYaw += this.hoverParallaxX * 0.11;
        desiredPitch += this.hoverParallaxY * 0.06;
      }
    }

    const lerpRate = this.isSoftwareGl ? 0.25 : 0.085;
    this.currentYaw += (desiredYaw - this.currentYaw) * lerpRate;
    this.currentPitch += (desiredPitch - this.currentPitch) * lerpRate;

    let transitionYaw = 0;
    let transitionScale = 1.0;

    if (this.transition.active) {
      const t = Math.min(
        1,
        Math.max(
          0,
          (now - this.transition.startTime) / this.transition.duration
        )
      );
      const e = CAROUSEL_EASE(t);
      const fromCw: HoodieColorway = HOODIE_COLORWAYS[this.transition.fromColorIdx];
      const toCw: HoodieColorway = HOODIE_COLORWAYS[this.transition.toColorIdx];

      this.callbacks.onBackgroundBlend(
        lerpRgb(fromCw.bgTopRgb, toCw.bgTopRgb, e),
        lerpRgb(fromCw.bgGlowRgb, toCw.bgGlowRgb, e),
        lerpRgb(fromCw.bgBottomRgb, toCw.bgBottomRgb, e)
      );

      if (this.transition.mode === "product") {
        const dir = this.transition.spinDir;

        if (dir === 1) {
          // FORWARD SCROLL:
          // 1. Outgoing garment glides forward past camera and fades smoothly out
          const outT = Math.min(1, t / 0.62);
          const outEase = outT * outT * (3 - 2 * outT);

          this.outgoingMesh.position.set(
            -0.58 * outEase,
            -0.06 * outEase,
            2.25 * outEase
          );
          const outScale = 1.0 + outEase * 0.28;
          this.outgoingMesh.scale.set(outScale, outScale, outScale);
          this.outgoingMesh.rotation.set(0, -0.26 * outEase, 0);
          this.outgoingMaterial.uniforms.uOpacity.value = Math.max(
            0,
            1.0 - Math.pow(outT, 1.35)
          );
          if (outT >= 1) {
            this.outgoingMesh.visible = false;
          }

          // 2. Incoming garment emerges smoothly FROM BACK TO FRONT into hero spotlight
          const inDelay = 0.06;
          const inT = Math.min(1, Math.max(0, (t - inDelay) / (1 - inDelay)));
          const inEase = CAROUSEL_EASE(inT);

          this.hoodieMesh.position.set(
            0.34 * (1 - inEase),
            0.07 * (1 - inEase),
            -5.0 * (1 - inEase)
          );
          const inScale = 0.56 + 0.44 * inEase;
          this.hoodieMesh.scale.set(inScale, inScale, inScale);
          this.hoodieMesh.rotation.set(0, 0.24 * (1 - inEase), 0);

          const inOpacity = Math.min(1, inT / 0.34);
          this.shaderMaterial.uniforms.uOpacity.value =
            inOpacity * inOpacity * (3 - 2 * inOpacity);

          // Ground shadow blooms forward in sync with incoming garment
          const shScale = 0.52 + 0.48 * inEase;
          this.shadowMesh.scale.set(shScale, shScale, 1);
          this.shadowMesh.position.set(
            0.02 + 0.16 * (1 - inEase),
            -0.08,
            -0.38 - 1.4 * (1 - inEase)
          );
        } else {
          // REVERSE / BACK SCROLL (true reverse depth, incoming still glides in from right side):
          // 1. Outgoing garment recedes smoothly BACK into deep studio depth
          const outT = Math.min(1, t / 0.72);
          const outEase = CAROUSEL_EASE(outT);

          this.outgoingMesh.position.set(
            -0.34 * outEase,
            0.07 * outEase,
            -5.0 * outEase
          );
          const outScale = 1.0 - 0.44 * outEase;
          this.outgoingMesh.scale.set(outScale, outScale, outScale);
          this.outgoingMesh.rotation.set(0, -0.24 * outEase, 0);
          this.outgoingMaterial.uniforms.uOpacity.value = Math.max(
            0,
            1.0 - Math.pow(outT, 1.45)
          );
          if (outT >= 1) {
            this.outgoingMesh.visible = false;
          }

          // 2. Incoming garment returns IN REVERSE from front-right back into center spotlight
          const inDelay = 0.04;
          const inT = Math.min(1, Math.max(0, (t - inDelay) / (1 - inDelay)));
          const inEase = CAROUSEL_EASE(inT);

          this.hoodieMesh.position.set(
            0.58 * (1 - inEase),
            -0.06 * (1 - inEase),
            2.25 * (1 - inEase)
          );
          const inScale = 1.28 - 0.28 * inEase;
          this.hoodieMesh.scale.set(inScale, inScale, inScale);
          this.hoodieMesh.rotation.set(0, 0.26 * (1 - inEase), 0);

          const inOpacity = Math.min(1, inT / 0.34);
          this.shaderMaterial.uniforms.uOpacity.value =
            inOpacity * inOpacity * (3 - 2 * inOpacity);

          // Ground shadow settles backward from right-front into center
          const shScale = 1.22 - 0.22 * inEase;
          this.shadowMesh.scale.set(shScale, shScale, 1);
          this.shadowMesh.position.set(
            0.02 + 0.2 * (1 - inEase),
            -0.08,
            -0.38 + 0.85 * (1 - inEase)
          );
        }
      } else {
        // Color-only transition on same garment: smooth studio dye morph
        this.shaderMaterial.uniforms.uMix.value = e;
        this._colA.set(fromCw.rimLightHex);
        this._colB.set(toCw.rimLightHex);
        this.shaderMaterial.uniforms.uRimColor.value
          .copy(this._colA)
          .lerp(this._colB, e);

        transitionYaw = Math.sin(e * Math.PI) * 0.26 * this.transition.spinDir;
        transitionScale = 1.0 - Math.sin(e * Math.PI) * 0.036;
      }

      if (t >= 1) {
        this.transition.active = false;
        this.outgoingMesh.visible = false;
        this.hoodieMesh.position.set(0, 0, 0);
        this.hoodieMesh.rotation.set(0, 0, 0);
        this.hoodieMesh.scale.set(1, 1, 1);
        this.shadowMesh.position.set(0.02, -0.08, -0.38);
        this.shadowMesh.scale.set(1, 1, 1);

        this.applyImmediateState(
          this.transition.toProductIdx,
          this.transition.toColorIdx,
          this.showingBackView
        );
      }
    }

    this.hoodiePivot.rotation.y = this.currentYaw + transitionYaw;
    this.hoodiePivot.rotation.x = this.currentPitch;
    this.hoodiePivot.scale.setScalar(transitionScale);

    const lightX = 0.32 + this.currentYaw * 0.8;
    const lightY = 0.44 - this.currentPitch * 0.7;
    this.shaderMaterial.uniforms.uLightDir.value.set(lightX, lightY);
    this.outgoingMaterial.uniforms.uLightDir.value.set(lightX, lightY);

    this.currentCamPos.lerp(this.targetCamPos, lerpRate);
    this.currentLookAt.lerp(this.targetLookAt, lerpRate);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.renderer.render(this.scene, this.camera);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== "function") {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      this.stepFrame(performance.now());
      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    dom.removeEventListener("webglcontextlost", this.onContextLost);
    dom.removeEventListener("webglcontextrestored", this.onContextRestored);

    this.hoodieMesh.geometry.dispose();
    this.shaderMaterial.dispose();
    this.outgoingMaterial.dispose();
    this.shadowMesh.geometry.dispose();
    const smat = this.shadowMesh.material as THREE.MeshBasicMaterial;
    smat.map?.dispose();
    smat.dispose();

    this.hoodieTextures.forEach((t) => t.dispose());
    this.hoodieTextures.clear();
    this.productCutoutTextures.forEach((t) => t.dispose());
    this.productCutoutTextures.clear();
    this.productBackTextures.forEach((t) => t.dispose());
    this.productBackTextures.clear();
    this.productCutoutCanvases.clear();
    this.placeholderTex.dispose();

    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
