import * as THREE from "three";
import {
  HOODIE_COLORWAYS,
  lerpRgb,
  type HoodieColorway,
  type HoodieCustomization,
} from "../config/hoodies";
import { CAROUSEL_EASE } from "../utils/easing";

export type HoodieCameraPreset = "hero" | "sleeve" | "back" | "spin";

export interface HoodieStageCallbacks {
  onReady: (thumbnails: Record<string, string>) => void;
  onBackgroundBlend: (
    topRgb: [number, number, number],
    glowRgb: [number, number, number],
    bottomRgb: [number, number, number]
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

    // Sample blended luminance for subtle cloth-fold micro-relief displacement
    vec4 cFrom = texture2D(uTexFrom, uv);
    vec4 cTo = texture2D(uTexTo, uv);
    vec4 c = mix(cFrom, cTo, uMix);
    float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));

    // Smooth volumetric garment silhouette dome (deepest at chest/hood/kangaroo pouch)
    vec2 centered = (uv - vec2(0.50, 0.48)) * vec2(2.0, 1.85);
    float r2 = clamp(dot(centered, centered), 0.0, 1.0);
    float dome = pow(1.0 - r2, 0.72) * 0.24;

    // Combine soft 3D body curvature + cloth fold luminance relief
    float zDisp = (dome + (lum - 0.35) * 0.055 * c.a) * uDepthScale;
    vec3 displaced = position + vec3(0.0, 0.0, zDisp);

    // Approximate smooth normal across the 3D garment dome for interactive rim sheen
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
  uniform float uMix;
  uniform vec3 uRimColor;
  uniform float uRimStrength;
  uniform float uSheenBoost;
  uniform vec2 uLightDir;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vec4 cFrom = texture2D(uTexFrom, vUv);
    vec4 cTo = texture2D(uTexTo, vUv);
    vec4 col = mix(cFrom, cTo, uMix);

    if (col.a < 0.02) discard;

    // Interactive studio rim-light & directional fabric highlight as user tilts/drags hoodie
    vec3 n = normalize(vNormalView);
    vec3 v = normalize(vViewDir);
    float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.8);

    vec3 lightVec = normalize(vec3(uLightDir.x, uLightDir.y, 0.85));
    float spec = pow(clamp(dot(n, lightVec), 0.0, 1.0), 4.0) * 0.075 * uSheenBoost;

    vec3 lit = col.rgb * (1.0 + spec) + uRimColor * (fresnel * 0.22 * uRimStrength);
    gl_FragColor = vec4(lit, col.a);
    #include <colorspace_fragment>
  }
`;

export class HoodieStage {
  private container: HTMLElement;
  private callbacks: HoodieStageCallbacks;
  private isSoftwareGl: boolean;
  private reducedMotion: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private hoodiePivot: THREE.Group;
  private hoodieMesh: THREE.Mesh;
  private shadowMesh: THREE.Mesh;
  private shaderMaterial: THREE.ShaderMaterial;

  // Texture registry
  private textures = new Map<string, THREE.Texture>();
  private backTexture: THREE.Texture | null = null;
  private placeholderTex: THREE.DataTexture;

  // Colorway transition state
  private currentColorwayIdx = 0;
  private showingBackView = false;
  private colorTransition: {
    active: boolean;
    startTime: number;
    duration: number;
    fromIdx: number;
    toIdx: number;
    spinDir: 1 | -1;
  } = {
    active: false,
    startTime: 0,
    duration: 920,
    fromIdx: 0,
    toIdx: 0,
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
  private camPreset: HoodieCameraPreset = "hero";
  private targetCamPos = new THREE.Vector3(0, 0.16, 4.18);
  private targetLookAt = new THREE.Vector3(0, 0.16, 0);
  private currentCamPos = new THREE.Vector3(0, 0.16, 4.18);
  private currentLookAt = new THREE.Vector3(0, 0.16, 0);
  private baseDistance = 4.18;

  private clockStart = performance.now();
  private disposed = false;
  private frameId = 0;

  private readonly _colA = new THREE.Color();
  private readonly _colB = new THREE.Color();

  constructor(
    container: HTMLElement,
    reducedMotion: boolean,
    callbacks: HoodieStageCallbacks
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

    // 1x1 transparent placeholder while high-res PNGs stream in
    this.placeholderTex = new THREE.DataTexture(
      new Uint8Array([0, 0, 0, 0]),
      1,
      1,
      THREE.RGBAFormat
    );
    this.placeholderTex.needsUpdate = true;

    const initial = HOODIE_COLORWAYS[0];

    this.shaderMaterial = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTexFrom: { value: this.placeholderTex },
        uTexTo: { value: this.placeholderTex },
        uMix: { value: 1.0 },
        uDepthScale: { value: 1.0 },
        uRimColor: { value: new THREE.Color(initial.rimLightHex) },
        uRimStrength: { value: 1.0 },
        uSheenBoost: { value: 1.0 },
        uLightDir: { value: new THREE.Vector2(0.35, 0.45) },
      },
    });

    // High-subdivision 3D curved relief plane matching exact 1024x1220 hoodie proportions
    const geo = new THREE.PlaneGeometry(1.76, 2.09, 64, 76);
    this.hoodieMesh = new THREE.Mesh(geo, this.shaderMaterial);

    this.hoodiePivot = new THREE.Group();
    this.hoodiePivot.add(this.hoodieMesh);
    this.scene.add(this.hoodiePivot);

    // Soft vertical studio ambient vignette directly behind floating garment (zero hard floor cut)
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
    this.scene.add(this.shadowMesh);

    // Bind pointer events for silky 3D drag-to-tilt + cursor parallax
    const dom = this.renderer.domElement;
    dom.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    dom.addEventListener("webglcontextlost", this.onContextLost);
    dom.addEventListener("webglcontextrestored", this.onContextRestored);

    this.updateViewport(width, height, true);
    this.preloadStudioTextures();
    this.callbacks.onBackgroundBlend(
      initial.bgTopRgb,
      initial.bgGlowRgb,
      initial.bgBottomRgb
    );
    this.startLoop();
  }

  private preloadStudioTextures(): void {
    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    // Immediately hand back crisp static cutout URLs so thumbnails render on Frame 0!
    const thumbMap: Record<string, string> = {};
    for (const cw of HOODIE_COLORWAYS) {
      thumbMap[cw.id] = cw.imageUrl;
      if (cw.backImageUrl) {
        thumbMap[`${cw.id}-back`] = cw.backImageUrl;
      }
    }
    this.callbacks.onReady(thumbMap);

    // Load all 5 front studio cutouts + back graphic studio cutout
    HOODIE_COLORWAYS.forEach((cw, idx) => {
      loader.load(cw.imageUrl, (tex) => {
        if (this.disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAniso;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.needsUpdate = true;
        this.textures.set(cw.id, tex);

        if (idx === this.currentColorwayIdx && !this.showingBackView) {
          this.shaderMaterial.uniforms.uTexFrom.value = tex;
          this.shaderMaterial.uniforms.uTexTo.value = tex;
          this.shaderMaterial.uniforms.uMix.value = 1.0;
        }
      });

      if (cw.backImageUrl) {
        loader.load(cw.backImageUrl, (tex) => {
          if (this.disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAniso;
          tex.needsUpdate = true;
          this.backTexture = tex;
        });
      }
    });
  }

  private getTextureForIndex(idx: number): THREE.Texture {
    const cw = HOODIE_COLORWAYS[idx];
    return (cw && this.textures.get(cw.id)) || this.placeholderTex;
  }

  public setColorway(index: number, direction: 1 | -1 = 1): void {
    const safeIdx =
      ((index % HOODIE_COLORWAYS.length) + HOODIE_COLORWAYS.length) %
      HOODIE_COLORWAYS.length;
    if (
      safeIdx === this.currentColorwayIdx &&
      !this.colorTransition.active &&
      !this.showingBackView
    ) {
      return;
    }

    this.showingBackView = false;
    const fromIdx = this.currentColorwayIdx;
    this.currentColorwayIdx = safeIdx;

    const fromTex = this.getTextureForIndex(fromIdx);
    const toTex = this.getTextureForIndex(safeIdx);
    const target = HOODIE_COLORWAYS[safeIdx];

    if (this.reducedMotion) {
      this.colorTransition.active = false;
      this.shaderMaterial.uniforms.uTexFrom.value = toTex;
      this.shaderMaterial.uniforms.uTexTo.value = toTex;
      this.shaderMaterial.uniforms.uMix.value = 1.0;
      this.shaderMaterial.uniforms.uRimColor.value.set(target.rimLightHex);
      this.callbacks.onBackgroundBlend(
        target.bgTopRgb,
        target.bgGlowRgb,
        target.bgBottomRgb
      );
      return;
    }

    this.shaderMaterial.uniforms.uTexFrom.value = fromTex;
    this.shaderMaterial.uniforms.uTexTo.value = toTex;
    this.shaderMaterial.uniforms.uMix.value = 0.0;

    this.colorTransition = {
      active: true,
      startTime: performance.now(),
      duration: 920,
      fromIdx,
      toIdx: safeIdx,
      spinDir: direction,
    };
  }

  public applyCustomization(custom: HoodieCustomization): void {
    // Live studio shader polish driven by Customise drawer toggles
    this.shaderMaterial.uniforms.uRimStrength.value = custom.showChestGraphic
      ? 1.0
      : 0.45;
    this.shaderMaterial.uniforms.uSheenBoost.value =
      custom.agletFinish === "gold"
        ? 1.65
        : custom.agletFinish === "accent"
          ? 1.35
          : 1.0;
    this.shaderMaterial.uniforms.uDepthScale.value = custom.showSleeveX ? 1.0 : 0.6;
  }

  public setCameraPreset(preset: HoodieCameraPreset): void {
    this.camPreset = preset;
    this.autoSpinMode = preset === "spin";

    if (preset === "back") {
      this.showingBackView = true;
      if (this.backTexture) {
        this.shaderMaterial.uniforms.uTexFrom.value = this.getTextureForIndex(
          this.currentColorwayIdx
        );
        this.shaderMaterial.uniforms.uTexTo.value = this.backTexture;
        this.shaderMaterial.uniforms.uMix.value = 1.0;
      }
      this.targetCamPos.set(0, 0.02, this.baseDistance * 0.98);
      this.targetLookAt.set(0, 0.02, 0);
      this.targetYaw = 0;
      this.targetPitch = 0;
      return;
    }

    if (this.showingBackView) {
      this.showingBackView = false;
      const tex = this.getTextureForIndex(this.currentColorwayIdx);
      this.shaderMaterial.uniforms.uTexFrom.value = tex;
      this.shaderMaterial.uniforms.uTexTo.value = tex;
      this.shaderMaterial.uniforms.uMix.value = 1.0;
    }

    if (preset === "sleeve") {
      // Zoom smoothly into the iconic left sleeve X patch & MA-1 HOODIES zip pocket!
      this.targetCamPos.set(0.46, -0.05, this.baseDistance * 0.56);
      this.targetLookAt.set(0.44, -0.08, 0);
      this.targetYaw = -0.22;
      this.targetPitch = 0.04;
    } else {
      // Hero monumental studio framing matching reference image (top at ~16%, bottom kissing ~98%!)
      this.targetCamPos.set(-0.02, 0.16, this.baseDistance);
      this.targetLookAt.set(-0.02, 0.16, 0);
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

    // Mathematically exact frustum distance so the 1.99-unit-tall hoodie spans ~81% of height
    // (top cleanly under nav bar, bottom ribbed hem & UJ tag resting right at bottom edge!)
    // while never exceeding ~40% of viewport width on narrower preview panes.
    const isPhone = w < 640;
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
    const distForHeight = 1.99 / (0.81 * 2 * tanHalfFov) + 0.16;
    const distForWidth = isPhone
      ? 1.66 / (0.86 * 2 * tanHalfFov * aspect) + 0.16
      : 1.66 / (0.43 * 2 * tanHalfFov * aspect) + 0.16;

    this.baseDistance = isPhone
      ? Math.max(3.65, distForWidth)
      : Math.max(distForHeight, distForWidth);

    if (this.camPreset !== "sleeve") {
      // Slightly upward camera shift places the hoodie gently lower (from ~16% top to ~98% bottom)
      const shiftX = isPhone ? 0 : -0.02;
      const shiftY = isPhone ? 0.02 : 0.155;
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
    // Gently relax back toward hero angle if not in sleeve zoom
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

    // 1. Living weightless studio hover & silky interactive 3D parallax tilt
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

    // 2. Colorway crossfade + dynamic 3D studio glide flourish
    let transitionYaw = 0;
    let transitionScale = 1.0;
    if (this.colorTransition.active) {
      const t = Math.min(
        1,
        Math.max(
          0,
          (now - this.colorTransition.startTime) / this.colorTransition.duration
        )
      );
      const e = CAROUSEL_EASE(t);
      const fromCw: HoodieColorway = HOODIE_COLORWAYS[this.colorTransition.fromIdx];
      const toCw: HoodieColorway = HOODIE_COLORWAYS[this.colorTransition.toIdx];

      this.shaderMaterial.uniforms.uMix.value = e;

      this._colA.set(fromCw.rimLightHex);
      this._colB.set(toCw.rimLightHex);
      this.shaderMaterial.uniforms.uRimColor.value
        .copy(this._colA)
        .lerp(this._colB, e);

      transitionYaw = Math.sin(e * Math.PI) * 0.34 * this.colorTransition.spinDir;
      transitionScale = 1.0 - Math.sin(e * Math.PI) * 0.045;

      this.callbacks.onBackgroundBlend(
        lerpRgb(fromCw.bgTopRgb, toCw.bgTopRgb, e),
        lerpRgb(fromCw.bgGlowRgb, toCw.bgGlowRgb, e),
        lerpRgb(fromCw.bgBottomRgb, toCw.bgBottomRgb, e)
      );

      if (t >= 1) {
        this.colorTransition.active = false;
        const targetTex = this.getTextureForIndex(this.colorTransition.toIdx);
        this.shaderMaterial.uniforms.uTexFrom.value = targetTex;
        this.shaderMaterial.uniforms.uTexTo.value = targetTex;
        this.shaderMaterial.uniforms.uMix.value = 1.0;
      }
    }

    this.hoodiePivot.rotation.y = this.currentYaw + transitionYaw;
    this.hoodiePivot.rotation.x = this.currentPitch;
    this.hoodiePivot.scale.setScalar(transitionScale);

    // Update dynamic specular light angle based on tilt
    this.shaderMaterial.uniforms.uLightDir.value.set(
      0.32 + this.currentYaw * 0.8,
      0.44 - this.currentPitch * 0.7
    );

    // 3. Smooth camera preset glide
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
    this.shadowMesh.geometry.dispose();
    const smat = this.shadowMesh.material as THREE.MeshBasicMaterial;
    smat.map?.dispose();
    smat.dispose();

    this.textures.forEach((t) => t.dispose());
    this.textures.clear();
    this.backTexture?.dispose();
    this.placeholderTex.dispose();

    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
