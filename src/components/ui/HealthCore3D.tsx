import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type HealthCoreTheme =
  | 'wellness'
  | 'food'
  | 'nutrition'
  | 'water'
  | 'activity'
  | 'steps'
  | 'weight'
  | 'measurements'
  | 'analytics'
  | 'coach'
  | 'achievements'
  | 'calendar'
  | 'settings';

interface ThemePalette {
  coreHueBase: number;
  coreHueShift: number;
  innerColor: number;
  innerEmissive: number;
  shellColor: number;
  rings: [number, number, number];
  ringEmissives: [number, number, number];
  sats: [number, number, number];
  satEmissives: [number, number, number];
  rimA: number;
  rimB: number;
  motes: number[];
  speedMult: number;
  fallbackA: string;
  fallbackB: string;
}

export const HEALTH_CORE_THEMES: Array<{ id: HealthCoreTheme; label: string; swatch: string }> = [
  { id: 'wellness', label: 'Wellness', swatch: '#10b981' },
  { id: 'water', label: 'Hydration', swatch: '#0ea5e9' },
  { id: 'activity', label: 'Energy', swatch: '#f97316' },
  { id: 'steps', label: 'Motion', swatch: '#8b5cf6' },
  { id: 'food', label: 'Fuel', swatch: '#f59e0b' },
  { id: 'coach', label: 'Focus', swatch: '#ec4899' },
  { id: 'achievements', label: 'Gold', swatch: '#eab308' },
];

const THEME_CONFIG: Record<HealthCoreTheme, ThemePalette> = {
  wellness: {
    coreHueBase: 0.56, coreHueShift: 0.14,
    innerColor: 0x6ee7b7, innerEmissive: 0x34d399, shellColor: 0x7dd3fc,
    rings: [0x10b981, 0x3b82f6, 0xf59e0b], ringEmissives: [0x059669, 0x2563eb, 0xd97706],
    sats: [0x0ea5e9, 0x8b5cf6, 0xf97316], satEmissives: [0x0284c7, 0x6d28d9, 0xea580c],
    rimA: 0x38bdf8, rimB: 0xf472b6,
    motes: [0x10b981, 0x06b6d4, 0x6366f1, 0xa855f7, 0xf43f5e, 0xf59e0b],
    speedMult: 1.0,
    fallbackA: '#10b981', fallbackB: '#3b82f6',
  },
  food: {
    coreHueBase: 0.42, coreHueShift: 0.08,
    innerColor: 0xfde68a, innerEmissive: 0xf59e0b, shellColor: 0x6ee7b7,
    rings: [0x10b981, 0xf59e0b, 0xf43f5e], ringEmissives: [0x047857, 0xd97706, 0xe11d48],
    sats: [0x34d399, 0xfbbf24, 0xfb7185], satEmissives: [0x059669, 0xd97706, 0xe11d48],
    rimA: 0x34d399, rimB: 0xfbbf24,
    motes: [0x10b981, 0x84cc16, 0xf59e0b, 0xf97316, 0xf43f5e, 0x14b8a6],
    speedMult: 1.05,
    fallbackA: '#10b981', fallbackB: '#f59e0b',
  },
  nutrition: {
    coreHueBase: 0.5, coreHueShift: 0.12,
    innerColor: 0x5eead4, innerEmissive: 0x14b8a6, shellColor: 0xc4b5fd,
    rings: [0x14b8a6, 0x3b82f6, 0xec4899], ringEmissives: [0x0f766e, 0x1d4ed8, 0xbe185d],
    sats: [0x2dd4bf, 0x60a5fa, 0xf472b6], satEmissives: [0x0d9488, 0x2563eb, 0xdb2777],
    rimA: 0x2dd4bf, rimB: 0xe879f9,
    motes: [0x14b8a6, 0x0ea5e9, 0x3b82f6, 0x8b5cf6, 0xec4899, 0x10b981],
    speedMult: 0.95,
    fallbackA: '#14b8a6', fallbackB: '#ec4899',
  },
  water: {
    coreHueBase: 0.54, coreHueShift: 0.06,
    innerColor: 0x7dd3fc, innerEmissive: 0x0ea5e9, shellColor: 0xa5f3fc,
    rings: [0x0ea5e9, 0x06b6d4, 0x6366f1], ringEmissives: [0x0284c7, 0x0891b2, 0x4f46e5],
    sats: [0x38bdf8, 0x22d3ee, 0x818cf8], satEmissives: [0x0284c7, 0x06b6d4, 0x4f46e5],
    rimA: 0x22d3ee, rimB: 0x818cf8,
    motes: [0x0ea5e9, 0x06b6d4, 0x38bdf8, 0x22d3ee, 0x6366f1, 0x14b8a6],
    speedMult: 0.9,
    fallbackA: '#0ea5e9', fallbackB: '#6366f1',
  },
  activity: {
    coreHueBase: 0.04, coreHueShift: 0.06,
    innerColor: 0xfdba74, innerEmissive: 0xf97316, shellColor: 0xfda4af,
    rings: [0xf97316, 0xf43f5e, 0xfbbf24], ringEmissives: [0xea580c, 0xe11d48, 0xd97706],
    sats: [0xfb923c, 0xfb7185, 0xfde047], satEmissives: [0xc2410c, 0xbe123c, 0xca8a04],
    rimA: 0xfb923c, rimB: 0xf43f5e,
    motes: [0xf97316, 0xf43f5e, 0xf59e0b, 0xef4444, 0xfbbf24, 0xec4899],
    speedMult: 1.25,
    fallbackA: '#f97316', fallbackB: '#f43f5e',
  },
  steps: {
    coreHueBase: 0.72, coreHueShift: 0.09,
    innerColor: 0xc4b5fd, innerEmissive: 0x8b5cf6, shellColor: 0x93c5fd,
    rings: [0x6366f1, 0xa855f7, 0x06b6d4], ringEmissives: [0x4338ca, 0x7e22ce, 0x0891b2],
    sats: [0x818cf8, 0xc084fc, 0x22d3ee], satEmissives: [0x4f46e5, 0x9333ea, 0x0891b2],
    rimA: 0x818cf8, rimB: 0x22d3ee,
    motes: [0x6366f1, 0x8b5cf6, 0xa855f7, 0x06b6d4, 0x3b82f6, 0xec4899],
    speedMult: 1.15,
    fallbackA: '#6366f1', fallbackB: '#06b6d4',
  },
  weight: {
    coreHueBase: 0.44, coreHueShift: 0.09,
    innerColor: 0x6ee7b7, innerEmissive: 0x10b981, shellColor: 0x5eead4,
    rings: [0x10b981, 0x14b8a6, 0x0ea5e9], ringEmissives: [0x047857, 0x0f766e, 0x0284c7],
    sats: [0x34d399, 0x2dd4bf, 0x38bdf8], satEmissives: [0x059669, 0x0d9488, 0x0284c7],
    rimA: 0x34d399, rimB: 0x38bdf8,
    motes: [0x10b981, 0x14b8a6, 0x0ea5e9, 0x22c55e, 0x06b6d4, 0x6366f1],
    speedMult: 0.88,
    fallbackA: '#10b981', fallbackB: '#0ea5e9',
  },
  measurements: {
    coreHueBase: 0.84, coreHueShift: 0.1,
    innerColor: 0xf5d0fe, innerEmissive: 0xd946ef, shellColor: 0x99f6e4,
    rings: [0xd946ef, 0x8b5cf6, 0x06b6d4], ringEmissives: [0xa21caf, 0x6d28d9, 0x0891b2],
    sats: [0xe879f9, 0xa78bfa, 0x22d3ee], satEmissives: [0xc026d3, 0x7c3aed, 0x0891b2],
    rimA: 0xe879f9, rimB: 0x2dd4bf,
    motes: [0xd946ef, 0xec4899, 0x8b5cf6, 0x06b6d4, 0x6366f1, 0x14b8a6],
    speedMult: 0.94,
    fallbackA: '#d946ef', fallbackB: '#06b6d4',
  },
  analytics: {
    coreHueBase: 0.62, coreHueShift: 0.14,
    innerColor: 0x93c5fd, innerEmissive: 0x3b82f6, shellColor: 0xf9a8d4,
    rings: [0x3b82f6, 0x8b5cf6, 0xf43f5e], ringEmissives: [0x1d4ed8, 0x6d28d9, 0xbe123c],
    sats: [0x60a5fa, 0xa78bfa, 0xfb7185], satEmissives: [0x2563eb, 0x7c3aed, 0xe11d48],
    rimA: 0x60a5fa, rimB: 0xf472b6,
    motes: [0x3b82f6, 0x6366f1, 0x8b5cf6, 0xec4899, 0x10b981, 0x0ea5e9],
    speedMult: 1.0,
    fallbackA: '#3b82f6', fallbackB: '#f43f5e',
  },
  coach: {
    coreHueBase: 0.78, coreHueShift: 0.12,
    innerColor: 0xfbcfe8, innerEmissive: 0xec4899, shellColor: 0xbae6fd,
    rings: [0x8b5cf6, 0xec4899, 0x06b6d4], ringEmissives: [0x6d28d9, 0xbe185d, 0x0891b2],
    sats: [0xa78bfa, 0xf472b6, 0x22d3ee], satEmissives: [0x7c3aed, 0xdb2777, 0x0891b2],
    rimA: 0xc084fc, rimB: 0x38bdf8,
    motes: [0x8b5cf6, 0xa855f7, 0xec4899, 0x06b6d4, 0x3b82f6, 0xf43f5e],
    speedMult: 1.02,
    fallbackA: '#8b5cf6', fallbackB: '#ec4899',
  },
  achievements: {
    coreHueBase: 0.11, coreHueShift: 0.05,
    innerColor: 0xfef08a, innerEmissive: 0xfacc15, shellColor: 0xfed7aa,
    rings: [0xf59e0b, 0xf97316, 0xeab308], ringEmissives: [0xb45309, 0xc2410c, 0xa16207],
    sats: [0xfbbf24, 0xfb7185, 0x34d399], satEmissives: [0xd97706, 0xe11d48, 0x059669],
    rimA: 0xfde047, rimB: 0xfb7185,
    motes: [0xf59e0b, 0xeab308, 0xf97316, 0xf43f5e, 0x10b981, 0xfbbf24],
    speedMult: 1.1,
    fallbackA: '#f59e0b', fallbackB: '#f43f5e',
  },
  calendar: {
    coreHueBase: 0.52, coreHueShift: 0.1,
    innerColor: 0x99f6e4, innerEmissive: 0x14b8a6, shellColor: 0xa5b4fc,
    rings: [0x06b6d4, 0x10b981, 0x6366f1], ringEmissives: [0x0e7490, 0x047857, 0x4338ca],
    sats: [0x22d3ee, 0x34d399, 0x818cf8], satEmissives: [0x0891b2, 0x059669, 0x4f46e5],
    rimA: 0x22d3ee, rimB: 0x818cf8,
    motes: [0x06b6d4, 0x10b981, 0x6366f1, 0x0ea5e9, 0x14b8a6, 0x8b5cf6],
    speedMult: 0.92,
    fallbackA: '#06b6d4', fallbackB: '#6366f1',
  },
  settings: {
    coreHueBase: 0.56, coreHueShift: 0.08,
    innerColor: 0xbae6fd, innerEmissive: 0x0ea5e9, shellColor: 0xcbd5e1,
    rings: [0x0ea5e9, 0x64748b, 0x10b981], ringEmissives: [0x0284c7, 0x334155, 0x059669],
    sats: [0x38bdf8, 0x94a3b8, 0x34d399], satEmissives: [0x0284c7, 0x475569, 0x059669],
    rimA: 0x38bdf8, rimB: 0x34d399,
    motes: [0x0ea5e9, 0x10b981, 0x6366f1, 0x06b6d4, 0x94a3b8, 0x38bdf8],
    speedMult: 0.8,
    fallbackA: '#0ea5e9', fallbackB: '#10b981',
  },
};

interface HealthCore3DProps {
  theme?: HealthCoreTheme;
  score?: number;          // 0..100
  proteinRatio?: number;   // 0..1
  carbsRatio?: number;     // 0..1
  fatRatio?: number;       // 0..1
  waterRatio?: number;     // 0..1
  stepsRatio?: number;     // 0..1
  exerciseRatio?: number;  // 0..1
  interactiveDrag?: boolean;
  className?: string;
}

// Reusable math helpers outside render loop (zero GC)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareGlFromContext(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa Offscreen|Subzero/i.test(gpu);
  } catch {
    return false;
  }
}

/** Computes camera Z distance so the full orbital assembly fits cleanly on any aspect ratio */
function computeResponsiveCameraZ(fovDeg: number, aspect: number, boundingRadius = 2.68): number {
  const safeAspect = Math.max(0.35, Math.min(4.0, aspect));
  const vFov = THREE.MathUtils.degToRad(fovDeg);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * safeAspect);
  const fitV = boundingRadius / Math.sin(vFov / 2);
  const fitH = boundingRadius / Math.sin(hFov / 2);
  return Math.max(5.8, Math.max(fitV, fitH) * 1.06);
}

/** Graceful CSS orb fallback if WebGL is unavailable or context is lost on mobile */
const OrbFallback: React.FC<{ palette: ThemePalette; score: number; className?: string }> = ({
  palette,
  score,
  className = '',
}) => (
  <div
    className={`relative w-full h-full flex items-center justify-center overflow-hidden ${className}`}
    role="img"
    aria-label={`Wellness score ${score} orb`}
  >
    <div
      className="relative w-24 h-24 sm:w-28 sm:h-28 max-w-[72%] max-h-[72%] aspect-square rounded-full flex items-center justify-center shadow-2xl"
      style={{
        background: `radial-gradient(circle at 35% 30%, ${palette.fallbackA}, ${palette.fallbackB})`,
      }}
    >
      <div className="w-[128%] h-[128%] absolute rounded-full border-2 border-white/30 rotate-12" />
      <div className="w-[152%] h-[152%] absolute rounded-full border border-white/20 -rotate-45" />
      <span className="font-mono-num text-xl font-bold text-white drop-shadow">{Math.round(score)}</span>
    </div>
  </div>
);

export const HealthCore3D: React.FC<HealthCore3DProps> = ({
  theme = 'wellness',
  score = 72,
  proteinRatio = 0.7,
  carbsRatio = 0.65,
  fatRatio = 0.55,
  waterRatio = 0.6,
  stepsRatio = 0.5,
  exerciseRatio = 0.4,
  interactiveDrag = false,
  className = '',
}) => {
  const palette = THEME_CONFIG[theme] ?? THEME_CONFIG.wellness;
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const metricsRef = useRef({
    score,
    proteinRatio,
    carbsRatio,
    fatRatio,
    waterRatio,
    stepsRatio,
    exerciseRatio,
  });

  useEffect(() => {
    metricsRef.current = {
      score,
      proteinRatio,
      carbsRatio,
      fatRatio,
      waterRatio,
      stepsRatio,
      exerciseRatio,
    };
  }, [score, proteinRatio, carbsRatio, fatRatio, waterRatio, stepsRatio, exerciseRatio]);

  useEffect(() => {
    setWebglFailed(false);
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const gl = renderer.getContext();
    if (!gl) {
      renderer.dispose();
      setWebglFailed(true);
      return;
    }
    const isSoftwareGl = detectSoftwareGlFromContext(gl);

    const getViewportDpr = () => {
      const mobile = typeof window !== 'undefined' && window.innerWidth < 768;
      const cap = isSoftwareGl ? 1 : mobile ? 1.75 : 2;
      return Math.min(window.devicePixelRatio || 1, cap);
    };

    const getContainerSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width || container.clientWidth || 1));
      const h = Math.max(1, Math.round(rect.height || container.clientHeight || 1));
      return { w, h };
    };

    const initSize = getContainerSize();

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(getViewportDpr());
    // updateStyle=false lets CSS width/height: 100% stay fluid when switching devices!
    renderer.setSize(initSize.w, initSize.h, false);
    renderer.setClearColor(0x000000, 0);

    // Crucial responsive canvas CSS so it never blocks grid/flex shrinking on mobile
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.maxWidth = '100%';
    renderer.domElement.style.maxHeight = '100%';
    renderer.domElement.style.touchAction = interactiveDrag ? 'none' : 'pan-y';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio environment map for crisp metallic/glass reflections on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const fov = 40;
    const initialAspect = initSize.w / initSize.h;
    const camera = new THREE.PerspectiveCamera(fov, initialAspect, 0.1, 60);
    const initialZ = computeResponsiveCameraZ(fov, initialAspect);
    camera.position.set(0, initialZ * 0.10, initialZ);
    camera.lookAt(0, 0, 0);

    // Warm/cool 3-point studio lighting rig
    const hemi = new THREE.HemisphereLight(0xcbe8ff, 0x1e293b, 1.3);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 2.4);
    keyLight.position.set(4.5, 5.5, 5);
    scene.add(keyLight);

    const rimCyan = new THREE.DirectionalLight(palette.rimA, 1.9);
    rimCyan.position.set(-5, 2, -4);
    scene.add(rimCyan);

    const rimPink = new THREE.DirectionalLight(palette.rimB, 1.25);
    rimPink.position.set(3, -4, -3);
    scene.add(rimPink);

    // Root composite hero assembly
    const assembly = new THREE.Group();
    scene.add(assembly);

    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];

    const track = <G extends THREE.BufferGeometry>(g: G): G => {
      disposableGeos.push(g);
      return g;
    };
    const trackM = <M extends THREE.Material>(m: M): M => {
      disposableMats.push(m);
      return m;
    };

    // 1. Primary sculpted crystalline energy core
    const coreGeo = track(new THREE.IcosahedronGeometry(0.92, 1));
    const coreMat = trackM(
      new THREE.MeshPhysicalMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.48,
        metalness: 0.25,
        roughness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        flatShading: true,
      })
    );
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    assembly.add(coreMesh);

    // 2. Inner glowing heart sphere
    const innerGeo = track(new THREE.SphereGeometry(0.55, 24, 24));
    const innerMat = trackM(
      new THREE.MeshStandardMaterial({
        color: palette.innerColor,
        emissive: palette.innerEmissive,
        emissiveIntensity: 1.2,
        roughness: 0.2,
        metalness: 0.1,
      })
    );
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    assembly.add(innerMesh);

    // 3. Translucent outer glass shell
    const shellGeo = track(new THREE.IcosahedronGeometry(1.18, 2));
    const shellMat = trackM(
      new THREE.MeshPhysicalMaterial({
        color: palette.shellColor,
        metalness: 0.05,
        roughness: 0.08,
        transparent: true,
        opacity: 0.24,
        clearcoat: 1.0,
        depthWrite: false,
      })
    );
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    shellMesh.renderOrder = 2;
    assembly.add(shellMesh);

    // 4. Orbital Ring 1
    const ring1Geo = track(new THREE.TorusGeometry(1.62, 0.085, 20, 96));
    const ring1Mat = trackM(
      new THREE.MeshPhysicalMaterial({
        color: palette.rings[0],
        emissive: palette.ringEmissives[0],
        emissiveIntensity: 0.38,
        metalness: 0.72,
        roughness: 0.18,
        clearcoat: 0.9,
      })
    );
    const ring1Pivot = new THREE.Group();
    ring1Pivot.rotation.set(0.95, 0.25, 0.2);
    ring1Pivot.add(new THREE.Mesh(ring1Geo, ring1Mat));
    assembly.add(ring1Pivot);

    // 5. Orbital Ring 2
    const ring2Geo = track(new THREE.TorusGeometry(1.92, 0.075, 20, 96));
    const ring2Mat = trackM(
      new THREE.MeshPhysicalMaterial({
        color: palette.rings[1],
        emissive: palette.ringEmissives[1],
        emissiveIntensity: 0.36,
        metalness: 0.78,
        roughness: 0.22,
        clearcoat: 0.9,
      })
    );
    const ring2Pivot = new THREE.Group();
    ring2Pivot.rotation.set(-0.62, 0.55, 0.45);
    ring2Pivot.add(new THREE.Mesh(ring2Geo, ring2Mat));
    assembly.add(ring2Pivot);

    // 6. Orbital Ring 3
    const ring3Geo = track(new THREE.TorusGeometry(2.22, 0.068, 20, 96));
    const ring3Mat = trackM(
      new THREE.MeshPhysicalMaterial({
        color: palette.rings[2],
        emissive: palette.ringEmissives[2],
        emissiveIntensity: 0.34,
        metalness: 0.85,
        roughness: 0.16,
        clearcoat: 1.0,
      })
    );
    const ring3Pivot = new THREE.Group();
    ring3Pivot.rotation.set(0.28, -0.78, 1.05);
    ring3Pivot.add(new THREE.Mesh(ring3Geo, ring3Mat));
    assembly.add(ring3Pivot);

    // 7–9. Three orbiting glowing metric satellites (Water, Steps, Exercise)
    const satGeo = track(new THREE.SphereGeometry(0.16, 20, 20));
    const collarGeo = track(new THREE.TorusGeometry(0.22, 0.025, 10, 32));
    const collarMat = trackM(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.9, roughness: 0.2 })
    );

    const makeSatellite = (color: number, emissive: number, radius: number) => {
      const satGroup = new THREE.Group();
      const sMat = trackM(
        new THREE.MeshPhysicalMaterial({
          color,
          emissive,
          emissiveIntensity: 0.55,
          roughness: 0.14,
          metalness: 0.15,
          clearcoat: 1.0,
        })
      );
      satGroup.add(new THREE.Mesh(satGeo, sMat), new THREE.Mesh(collarGeo, collarMat));
      satGroup.position.set(radius, 0, 0);
      return satGroup;
    };

    const waterSat = makeSatellite(palette.sats[0], palette.satEmissives[0], 1.62);
    const stepsSat = makeSatellite(palette.sats[1], palette.satEmissives[1], 1.92);
    const exSat = makeSatellite(palette.sats[2], palette.satEmissives[2], 2.22);
    ring1Pivot.add(waterSat);
    ring2Pivot.add(stepsSat);
    ring3Pivot.add(exSat);

    // 10. Instanced floating colorful energy motes (single draw call)
    const moteCount = 56;
    const moteGeo = track(new THREE.OctahedronGeometry(0.055, 0));
    const moteMat = trackM(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.25,
        metalness: 0.35,
        emissive: 0x1e293b,
        emissiveIntensity: 0.32,
      })
    );
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    const motesPalette = palette.motes;
    for (let i = 0; i < moteCount; i++) {
      _color.setHex(motesPalette[i % motesPalette.length]);
      motes.setColorAt(i, _color);
      const phi = Math.acos(1 - (2 * (i + 0.5)) / moteCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const radius = 2.42 + (i % 4) * 0.18;
      _dummy.position.set(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi) * 0.85,
        radius * Math.sin(phi) * Math.sin(theta)
      );
      _dummy.scale.setScalar(0.7 + (i % 4) * 0.2);
      _dummy.updateMatrix();
      motes.setMatrixAt(i, _dummy.matrix);
    }
    motes.instanceMatrix.needsUpdate = true;
    if (motes.instanceColor) motes.instanceColor.needsUpdate = true;
    motes.computeBoundingSphere();
    motes.frustumCulled = false;
    assembly.add(motes);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer tilt + optional full touch drag spin for the standalone 3D view
    let pointerX = 0;
    let pointerY = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragRotY = 0;
    let dragRotX = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (!interactiveDrag) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      try {
        container.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unsupported
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      if (interactiveDrag && isDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        dragRotY += dx * 0.0085;
        dragRotX = THREE.MathUtils.clamp(dragRotX + dy * 0.0065, -1.1, 1.1);
        return;
      }

      if (e.pointerType === 'mouse') {
        pointerX = THREE.MathUtils.clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
        pointerY = THREE.MathUtils.clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      }
    };

    const onPointerEnd = () => {
      isDragging = false;
      pointerX = 0;
      pointerY = 0;
    };

    const onDblClick = () => {
      if (!interactiveDrag) return;
      dragRotX = 0;
      dragRotY = 0;
    };

    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerup', onPointerEnd);
    container.addEventListener('pointercancel', onPointerEnd);
    container.addEventListener('pointerleave', onPointerEnd);
    container.addEventListener('dblclick', onDblClick);

    // Sync canvas resolution, DPR, aspect ratio & responsive camera framing on every resize / device switch
    const applyResize = () => {
      if (disposed || !container) return;
      const { w, h } = getContainerSize();
      const aspect = w / h;
      const nextZ = computeResponsiveCameraZ(fov, aspect);
      renderer.setPixelRatio(getViewportDpr());
      renderer.setSize(w, h, false);
      camera.aspect = aspect;
      camera.position.set(0, nextZ * 0.10, nextZ);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastTime = performance.now();

    const ro = new ResizeObserver(applyResize);
    ro.observe(container);
    window.addEventListener('resize', applyResize);
    window.addEventListener('orientationchange', applyResize);
    window.visualViewport?.addEventListener('resize', applyResize);

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl2 = renderer.getContext() as WebGL2RenderingContext;
      if (!gl2 || typeof gl2.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl2.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl2.deleteSync(sync);
          return;
        }
        const state = sync && gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
        if (state === gl2.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl2.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const motionScale = prefersReduced ? 0.08 : palette.speedMult;
      elapsed += dt * motionScale;

      const m = metricsRef.current;

      // Smoothly shift core hue based on theme & score
      const normScore = Math.max(0, Math.min(1, m.score / 100));
      const hue = (palette.coreHueBase - normScore * palette.coreHueShift + Math.sin(elapsed * 0.45) * 0.025 + 1) % 1;
      coreMat.color.setHSL(hue, 0.84, 0.5);
      coreMat.emissive.setHSL(hue, 0.9, 0.34);
      coreMat.emissiveIntensity = 0.42 + Math.sin(elapsed * 1.9) * 0.14 + normScore * 0.2;

      // Gentle breathing heart pulse
      const pulse = 1 + Math.sin(elapsed * 2.1) * 0.06;
      innerMesh.scale.setScalar(pulse);
      coreMesh.rotation.y = elapsed * 0.42;
      coreMesh.rotation.x = Math.sin(elapsed * 0.35) * 0.28;
      shellMesh.rotation.y = -elapsed * 0.22;
      shellMesh.rotation.z = elapsed * 0.15;

      // Orbital rings spin gracefully
      ring1Pivot.rotation.z = 0.2 + elapsed * 0.36;
      ring2Pivot.rotation.z = 0.45 - elapsed * 0.28;
      ring3Pivot.rotation.z = 1.05 + elapsed * 0.22;

      // Orbit satellites around their parent ring plane
      const a1 = elapsed * 0.85;
      waterSat.position.set(Math.cos(a1) * 1.62, Math.sin(a1) * 1.62, 0);
      waterSat.rotation.y = elapsed * 1.5;

      const a2 = elapsed * 0.68 + 2.1;
      stepsSat.position.set(Math.cos(a2) * 1.92, Math.sin(a2) * 1.92, 0);
      stepsSat.rotation.x = elapsed * 1.2;

      const a3 = -elapsed * 0.56 + 4.2;
      exSat.position.set(Math.cos(a3) * 2.22, Math.sin(a3) * 2.22, 0);
      exSat.rotation.z = elapsed * 1.4;

      // Gentle float & color motes orbit
      motes.rotation.y = elapsed * 0.12;
      motes.rotation.x = Math.sin(elapsed * 0.2) * 0.08;

      // Smooth pointer/drag tilt damping
      const targetRotY = interactiveDrag ? dragRotY + pointerX * 0.25 : pointerX * 0.48;
      const targetRotX = interactiveDrag ? dragRotX + pointerY * 0.18 : pointerY * 0.32;
      assembly.rotation.y = THREE.MathUtils.damp(assembly.rotation.y, targetRotY, 5.5, dt);
      assembly.rotation.x = THREE.MathUtils.damp(assembly.rotation.x, targetRotX, 5.5, dt);
      assembly.position.y = Math.sin(elapsed * 1.15) * 0.08;

      renderer.render(scene, camera);

      if (prefersReduced) return;
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('resize', applyResize);
      window.removeEventListener('orientationchange', applyResize);
      window.visualViewport?.removeEventListener('resize', applyResize);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerEnd);
      container.removeEventListener('pointercancel', onPointerEnd);
      container.removeEventListener('pointerleave', onPointerEnd);
      container.removeEventListener('dblclick', onDblClick);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      envTarget.texture.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [theme, palette, interactiveDrag]);

  if (webglFailed) {
    return <OrbFallback palette={palette} score={score} className={className} />;
  }

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-full min-w-0 min-h-0 overflow-hidden select-none ${
        interactiveDrag ? 'touch-none cursor-grab active:cursor-grabbing' : 'touch-pan-y'
      } ${className}`}
      aria-label="Interactive 3D health and wellness energy core"
    />
  );
};
