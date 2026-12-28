"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ASSETS, type ThemeMode } from "./config/assets";
import { createProceduralTextureSet } from "./three/proceduralTextures";
import { buildIndiaGate } from "./three/buildIndiaGate";
import { buildSanctuary, SANCTUARY_Z } from "./three/buildSanctuary";
import {
  computeScrollProgress,
  damp,
  dampFactor,
  evaluateJourneyCamera,
  smoothstep,
} from "./utils/scrollMath";

export interface SanctuaryCanvasProps {
  theme: ThemeMode;
  mapOpen: boolean;
  onScrollProgress: (progress: number) => void;
  onBookOpenStart: () => void;
  onBookOpenComplete: () => void;
  onBookHoverChange?: (hovered: boolean) => void;
}

// Pre-allocated theme lighting palettes (zero per-frame allocations)
const LIGHT_PALETTE = {
  fogColor: new THREE.Color(0xecd4b8),
  hemiSky: new THREE.Color(0xfff2dc),
  hemiGround: new THREE.Color(0x7e5438),
  hemiIntensity: 0.72,
  keyColor: new THREE.Color(0xffdba8),
  keyIntensity: 2.35,
  rimColor: new THREE.Color(0xf2caa2),
  rimIntensity: 0.55,
  sanctuarySpotColor: new THREE.Color(0xffcf88),
  sanctuarySpotIntensity: 26.0,
  exposure: 1.0,
};

const DARK_PALETTE = {
  fogColor: new THREE.Color(0x110b08),
  hemiSky: new THREE.Color(0x52698a),
  hemiGround: new THREE.Color(0x1b0e08),
  hemiIntensity: 0.24,
  keyColor: new THREE.Color(0x8a5234),
  keyIntensity: 0.62,
  rimColor: new THREE.Color(0xaec8eb),
  rimIntensity: 2.1,
  sanctuarySpotColor: new THREE.Color(0xffbc66),
  sanctuarySpotIntensity: 36.0,
  exposure: 1.04,
};

export function SanctuaryCanvas({
  theme,
  mapOpen,
  onScrollProgress,
  onBookOpenStart,
  onBookOpenComplete,
  onBookHoverChange,
}: SanctuaryCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const themeRef = useRef<ThemeMode>(theme);
  const mapOpenRef = useRef<boolean>(mapOpen);
  const prevMapOpenRef = useRef<boolean>(mapOpen);
  const bookClickResetSeqRef = useRef<number>(0);
  const onScrollProgressRef = useRef(onScrollProgress);
  const onBookOpenStartRef = useRef(onBookOpenStart);
  const onBookOpenCompleteRef = useRef(onBookOpenComplete);
  const onBookHoverChangeRef = useRef(onBookHoverChange);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);
  useEffect(() => {
    if (prevMapOpenRef.current && !mapOpen) {
      bookClickResetSeqRef.current += 1;
    }
    prevMapOpenRef.current = mapOpen;
    mapOpenRef.current = mapOpen;
  }, [mapOpen]);
  useEffect(() => {
    onScrollProgressRef.current = onScrollProgress;
  }, [onScrollProgress]);
  useEffect(() => {
    onBookOpenStartRef.current = onBookOpenStart;
  }, [onBookOpenStart]);
  useEffect(() => {
    onBookOpenCompleteRef.current = onBookOpenComplete;
  }, [onBookOpenComplete]);
  useEffect(() => {
    onBookHoverChangeRef.current = onBookHoverChange;
  }, [onBookHoverChange]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL (SwiftShader / llvmpipe / WARP) purely for rendering cost pacing
    const isSoftwareGl = (() => {
      const probe = document.createElement("canvas");
      const gl = probe.getContext("webgl2") || probe.getContext("webgl");
      if (!gl) return true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) ?? "");
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure =
      themeRef.current === "light" ? LIGHT_PALETTE.exposure : DARK_PALETTE.exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialFogColor =
      themeRef.current === "light" ? LIGHT_PALETTE.fogColor : DARK_PALETTE.fogColor;
    const fog = new THREE.FogExp2(initialFogColor.getHex(), 0.0155);
    scene.fog = fog;

    // Studio environment reflections (RoomEnvironment) for gold filigree & dark veined marble
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      38,
      window.innerWidth / window.innerHeight,
      0.15,
      140,
    );
    const initialNarrow = window.innerWidth < 768;
    const initCam = evaluateJourneyCamera(0, initialNarrow, window.innerWidth / Math.max(1, window.innerHeight));
    camera.position.set(initCam.position.x, initCam.position.y, initCam.position.z);
    camera.lookAt(initCam.target.x, initCam.target.y, initCam.target.z);

    // Scale exterior fog proportionally so portrait mobile pullback stays crisp on frame 0
    fog.density =
      0.0145 *
      Math.min(1, 30.5 / Math.max(30.5, initCam.position.z)) *
      (themeRef.current === "light" ? 0.92 : 1.15);

    // --- Lighting Rig ---
    const hemiLight = new THREE.HemisphereLight(
      LIGHT_PALETTE.hemiSky,
      LIGHT_PALETTE.hemiGround,
      LIGHT_PALETTE.hemiIntensity,
    );
    scene.add(hemiLight);

    // Warm directional key sculpting front Agra sandstone (tight shadow frustum)
    const keyLight = new THREE.DirectionalLight(
      LIGHT_PALETTE.keyColor,
      LIGHT_PALETTE.keyIntensity,
    );
    keyLight.position.set(11, 14, 16);
    keyLight.castShadow = !isSoftwareGl;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 48;
      keyLight.shadow.camera.left = -12;
      keyLight.shadow.camera.right = 12;
      keyLight.shadow.camera.top = 16;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    // Cool moonlit rim light grazing cornices & upper crown from behind-left
    const rimLight = new THREE.DirectionalLight(
      LIGHT_PALETTE.rimColor,
      LIGHT_PALETTE.rimIntensity,
    );
    rimLight.position.set(-10, 12, -10);
    scene.add(rimLight);

    // Focused sanctuary overhead spotlight illuminating the marble pedestal & floating book
    const sanctuarySpot = new THREE.SpotLight(
      LIGHT_PALETTE.sanctuarySpotColor,
      LIGHT_PALETTE.sanctuarySpotIntensity,
      24,
      Math.PI / 5.2,
      0.72,
      1.6,
    );
    sanctuarySpot.position.set(0, 9.6, SANCTUARY_Z + 0.6);
    sanctuarySpot.target.position.set(0, 2.0, SANCTUARY_Z);
    scene.add(sanctuarySpot);
    scene.add(sanctuarySpot.target);

    // Subtle warm front fill inside sanctuary to kiss the terracotta book cover & cream pages
    const bookFill = new THREE.PointLight(0xffdfb0, 4.2, 12, 1.8);
    bookFill.position.set(2.4, 3.8, SANCTUARY_Z + 3.4);
    scene.add(bookFill);

    // Procedural PBR textures & composite 3D models
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextureSet(maxAniso);
    const indiaGate = buildIndiaGate(textures, !isSoftwareGl);
    scene.add(indiaGate.group);

    // Optional Sketchfab GLB swap-in (never runs while ASSETS.indiaGateGlb === null)
    if (ASSETS.indiaGateGlb) {
      indiaGate.loadOptionalGlb(ASSETS.indiaGateGlb);
    }

    const sanctuary = buildSanctuary(textures, !isSoftwareGl);
    scene.add(sanctuary.group);

    const archShadowVeil = indiaGate.group.getObjectByName("ArchShadowVeil") as
      | THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
      | undefined;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // --- State & Scratch Helpers (zero GC in loop) ---
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(-10, -10);
    const _lookTarget = new THREE.Vector3();
    const _desiredPos = new THREE.Vector3();
    const _desiredTarget = new THREE.Vector3();
    const _currentTarget = new THREE.Vector3(
      initCam.target.x,
      initCam.target.y,
      initCam.target.z,
    );

    let scrollTarget = 0;
    let scrollCurrent = 0;
    let lastReportedProgress = -1;
    let lightMix = themeRef.current === "light" ? 1 : 0;
    let hoverMix = 0;
    let isHovered = false;
    let bookClickActive = false;
    let bookClickElapsed = 0;
    let bookOpenFired = false;
    let seenResetSeq = bookClickResetSeqRef.current;

    const syncBookClickReset = () => {
      if (seenResetSeq !== bookClickResetSeqRef.current) {
        seenResetSeq = bookClickResetSeqRef.current;
        bookClickActive = false;
        bookClickElapsed = 0;
        bookOpenFired = false;
      }
    };
    let lastPointerCheck = 0;
    let elapsed = 0;
    let lastNow = performance.now();
    let frameId = 0;
    let timeoutId = 0;
    let disposed = false;

    const readScrollTarget = () => {
      const maxY = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollTarget = computeScrollProgress(
        window.scrollY,
        maxY + window.innerHeight,
        window.innerHeight,
      );
    };
    readScrollTarget();

    const onScroll = () => {
      readScrollTarget();
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      readScrollTarget();
    };

    const updatePointerRaycast = (clientX: number, clientY: number) => {
      syncBookClickReset();
      pointerNdc.x = (clientX / window.innerWidth) * 2 - 1;
      pointerNdc.y = -(clientY / window.innerHeight) * 2 + 1;

      if (scrollCurrent < 0.72 || mapOpenRef.current || bookClickActive) {
        if (isHovered) {
          isHovered = false;
          renderer.domElement.style.cursor = "default";
          onBookHoverChangeRef.current?.(false);
        }
        return false;
      }

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(sanctuary.bookHitProxy, false);
      const hit = hits.length > 0;
      if (hit !== isHovered) {
        isHovered = hit;
        renderer.domElement.style.cursor = hit ? "pointer" : "default";
        onBookHoverChangeRef.current?.(hit);
      }
      return hit;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastPointerCheck < 32) return;
      lastPointerCheck = now;
      updatePointerRaycast(e.clientX, e.clientY);
    };

    const onPointerClick = (e: MouseEvent) => {
      syncBookClickReset();
      if (mapOpenRef.current || bookClickActive) return;
      if (scrollCurrent < 0.72) return;
      const hit = updatePointerRaycast(e.clientX, e.clientY);
      if (hit) {
        bookClickActive = true;
        bookClickElapsed = 0;
        bookOpenFired = false;
        isHovered = false;
        renderer.domElement.style.cursor = "default";
        onBookHoverChangeRef.current?.(false);
        onBookOpenStartRef.current();
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    renderer.domElement.addEventListener("click", onPointerClick);
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    // Expose read-only state attributes for clean verification without visual UI
    document.body.dataset.gpScroll = "0.00";
    document.body.dataset.gpTheme = themeRef.current;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === "function") {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            timeoutId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            timeoutId = window.setTimeout(cb, 80);
          }
        };
        timeoutId = window.setTimeout(poll, 5);
      } else {
        timeoutId = window.setTimeout(cb, 80);
      }
    };

    const scheduleNext = () => {
      if (disposed) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      elapsed += dt;

      // Immediately reset book click transition on any mapOpen true -> false edge
      // (tracked via sequence counter so fast open+close between frames is never missed).
      syncBookClickReset();
      const isMapOpen = mapOpenRef.current;

      // Single frame-rate-independent damped scroll progress (1 - Math.exp(-5.5 * dt))
      const scrollAlpha = dampFactor(5.5, dt);
      scrollCurrent += (scrollTarget - scrollCurrent) * scrollAlpha;
      if (Math.abs(scrollTarget - scrollCurrent) < 0.0005) {
        scrollCurrent = scrollTarget;
      }

      if (
        Math.abs(scrollCurrent - lastReportedProgress) > 0.004 ||
        (scrollCurrent === 0 && lastReportedProgress !== 0)
      ) {
        lastReportedProgress = scrollCurrent;
        document.body.dataset.gpScroll = scrollCurrent.toFixed(2);
        onScrollProgressRef.current(scrollCurrent);
      }

      // 800ms eased cross-fade between Light and Dark theme lighting/fog
      const targetLightMix = themeRef.current === "light" ? 1 : 0;
      lightMix = damp(lightMix, targetLightMix, 4.4, dt);
      document.body.dataset.gpTheme = themeRef.current;

      fog.color.copy(DARK_PALETTE.fogColor).lerp(LIGHT_PALETTE.fogColor, lightMix);
      hemiLight.color.copy(DARK_PALETTE.hemiSky).lerp(LIGHT_PALETTE.hemiSky, lightMix);
      hemiLight.groundColor
        .copy(DARK_PALETTE.hemiGround)
        .lerp(LIGHT_PALETTE.hemiGround, lightMix);
      hemiLight.intensity = THREE.MathUtils.lerp(
        DARK_PALETTE.hemiIntensity,
        LIGHT_PALETTE.hemiIntensity,
        lightMix,
      );

      keyLight.color.copy(DARK_PALETTE.keyColor).lerp(LIGHT_PALETTE.keyColor, lightMix);
      keyLight.intensity = THREE.MathUtils.lerp(
        DARK_PALETTE.keyIntensity,
        LIGHT_PALETTE.keyIntensity,
        lightMix,
      );

      rimLight.color.copy(DARK_PALETTE.rimColor).lerp(LIGHT_PALETTE.rimColor, lightMix);
      rimLight.intensity = THREE.MathUtils.lerp(
        DARK_PALETTE.rimIntensity,
        LIGHT_PALETTE.rimIntensity,
        lightMix,
      );

      sanctuarySpot.color
        .copy(DARK_PALETTE.sanctuarySpotColor)
        .lerp(LIGHT_PALETTE.sanctuarySpotColor, lightMix);
      sanctuarySpot.intensity = THREE.MathUtils.lerp(
        DARK_PALETTE.sanctuarySpotIntensity,
        LIGHT_PALETTE.sanctuarySpotIntensity,
        lightMix,
      );
      renderer.toneMappingExposure = THREE.MathUtils.lerp(
        DARK_PALETTE.exposure,
        LIGHT_PALETTE.exposure,
        lightMix,
      );

      // Evaluate camera trajectory along scroll progress
      const narrow = window.innerWidth < 768;
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      const kf = evaluateJourneyCamera(scrollCurrent, narrow, aspect);
      _desiredPos.set(kf.position.x, kf.position.y, kf.position.z);
      _desiredTarget.set(kf.target.x, kf.target.y, kf.target.z);

      // Subtle camera lean-in toward glowing cover on click
      if (bookClickActive && !bookOpenFired) {
        bookClickElapsed += dt;
        const lean = smoothstep(0, 0.52, bookClickElapsed);
        _desiredPos.lerp(_lookTarget.set(0, 2.75, SANCTUARY_Z + 2.55), lean);
        _desiredTarget.lerp(_lookTarget.set(0, 2.48, SANCTUARY_Z), lean);
        if (bookClickElapsed >= 0.48) {
          bookOpenFired = true;
          onBookOpenCompleteRef.current();
        }
      } else if (bookClickActive && !isMapOpen) {
        // Hold leaned-in pose while React commits mapOpen = true
        _desiredPos.set(0, 2.75, SANCTUARY_Z + 2.55);
        _desiredTarget.set(0, 2.48, SANCTUARY_Z);
      }

      // Smoothly damp camera position, look target, and FOV
      const camFactor = bookClickActive ? dampFactor(8.5, dt) : dampFactor(7.2, dt);
      camera.position.lerp(_desiredPos, camFactor);
      _currentTarget.lerp(_desiredTarget, camFactor);
      camera.lookAt(_currentTarget);

      if (Math.abs(camera.fov - kf.fov) > 0.04) {
        camera.fov = damp(camera.fov, kf.fov, 6.0, dt);
        camera.updateProjectionMatrix();
      }

      // Fade pitch-dark exterior arch shadow baffle away smoothly right before entering tunnel
      if (archShadowVeil) {
        const veilOpacity = 1.0 - smoothstep(0.32, 0.46, scrollCurrent);
        archShadowVeil.material.opacity = veilOpacity;
        archShadowVeil.visible = veilOpacity > 0.01;
      }

      // Slightly thicken fog inside tunnel transition for atmospheric chiaroscuro depth;
      // scale exterior fog down proportionally when pulled back on tall portrait mobile screens
      // so the sandstone facade remains crisp instead of washed out.
      const tunnelPeak =
        smoothstep(0.38, 0.54, scrollCurrent) * (1 - smoothstep(0.58, 0.78, scrollCurrent));
      const exteriorDistScale = Math.min(1, 30.5 / Math.max(30.5, camera.position.z));
      fog.density =
        THREE.MathUtils.lerp(0.0145 * exteriorDistScale, 0.032, tunnelPeak) *
        THREE.MathUtils.lerp(1.15, 0.92, lightMix);

      // Update floating GranthaPulse book, hover ring, volumetric shaft, dust motes
      hoverMix = damp(hoverMix, isHovered ? 1 : 0, 8.5, dt);
      sanctuary.update(elapsed, hoverMix, lightMix, kf.sanctuaryMix);

      // Pause WebGL render pass when full-screen map overlay covers viewport
      if (!mapOpenRef.current) {
        renderer.render(scene, camera);
        scheduleNext();
      } else {
        // Light heartbeat check while map is open so closing resumes instantly
        timeoutId = window.setTimeout(tick, 120);
      }
    };

    // Draw initial frame synchronously so first paint is never blank
    renderer.render(scene, camera);
    scheduleNext();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(timeoutId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("click", onPointerClick);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      delete document.body.dataset.gpScroll;
      delete document.body.dataset.gpTheme;
      indiaGate.dispose();
      sanctuary.dispose();
      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="sanctuary-canvas"
      className="fixed inset-0 z-10 w-screen h-screen"
    />
  );
}
