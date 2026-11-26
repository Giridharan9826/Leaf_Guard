"use client";

import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";

const SEG_X = 14;
const SEG_Y = 36;
const LEN = 2;

/* ------------------------- procedural leaf textures ------------------------- */
let cache: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } | null = null;

function drawVeins(g: CanvasRenderingContext2D, w: number, h: number, color: string, k: number) {
  g.strokeStyle = color;
  g.lineCap = "round";
  g.lineWidth = 10 * k;
  g.beginPath();
  g.moveTo(w / 2, h);
  g.lineTo(w / 2, h * 0.02);
  g.stroke();
  for (let i = 0; i < 11; i++) {
    const y0 = h * (0.93 - i * 0.078);
    for (const s of [-1, 1]) {
      g.lineWidth = Math.max(1.2, 4.4 - i * 0.28) * k;
      g.beginPath();
      g.moveTo(w / 2, y0);
      g.quadraticCurveTo(w / 2 + s * w * 0.22, y0 - h * 0.03, w / 2 + s * w * (0.46 - i * 0.01), y0 - h * 0.14);
      g.stroke();
      // fine tertiary veins
      g.lineWidth = 1.1 * k;
      for (let j = 1; j <= 3; j++) {
        const f = j / 4;
        const sx = w / 2 + s * w * (0.46 - i * 0.01) * f * 0.95;
        const sy = y0 - h * 0.14 * f * 0.85;
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + s * w * 0.05, sy + h * 0.025);
        g.stroke();
      }
    }
  }
}

export function getLeafTextures() {
  if (cache) return cache;
  const w = 512;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0, "#0d4f2c");
  grad.addColorStop(0.5, "#1b8049");
  grad.addColorStop(1, "#38b265");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  // subtle mottling
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 4 + Math.random() * 22;
    g.fillStyle = Math.random() > 0.5 ? "rgba(190,255,200,0.035)" : "rgba(0,35,10,0.05)";
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  drawVeins(g, w, h, "rgba(205,250,205,0.55)", 1);

  const b = document.createElement("canvas");
  b.width = w;
  b.height = h;
  const bg = b.getContext("2d")!;
  bg.fillStyle = "#000";
  bg.fillRect(0, 0, w, h);
  bg.filter = "blur(1.2px)";
  drawVeins(bg, w, h, "#ffffff", 1);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const bump = new THREE.CanvasTexture(b);
  cache = { map, bump };
  return cache;
}

/* ------------------------------- leaf surface ------------------------------- */
/** t: 0 (base) → 1 (tip); u: -1 → 1 across the blade. Returns a local position. */
export function leafPoint(t: number, u: number, time: number, phase: number, wind: number): [number, number, number] {
  const hw = 0.62 * Math.pow(Math.max(Math.sin(Math.PI * Math.pow(t, 0.72)), 0), 0.85);
  const x = u * hw + Math.sin(time * 1.1 + phase) * 0.04 * t * t * wind;
  const y = t * LEN;
  const cup = Math.abs(u) * hw * 0.3 + u * u * hw * 0.1;
  const droop = t * t * 0.55;
  const flutter =
    (Math.sin(time * 1.7 + t * 3.2 + phase) * 0.05 + Math.sin(time * 2.9 + u * 2.5 + phase * 1.3) * 0.015) * t * wind;
  return [x, y, -cup + droop + flutter];
}

export interface LeafProps {
  position?: [number, number, number];
  rotation?: THREE.Euler;
  scale?: number;
  phase?: number;
  wind?: number;
  /** [t, u, radius] water droplets resting on the upper surface */
  droplets?: Array<[number, number, number]>;
}

const dropletGeo = new THREE.SphereGeometry(1, 14, 14);

export function Leaf({ position = [0, 0, 0], rotation, scale = 1, phase = 0, wind = 1, droplets = [] }: LeafProps) {
  const { map, bump } = useMemo(getLeafTextures, []);
  const last = useRef(0);

  const { geo, params } = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, SEG_X, SEG_Y);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const p = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getY(i) + 0.5;
      const u = pos.getX(i) * 2;
      p[i * 2] = t;
      p[i * 2 + 1] = u;
      const [x, y, z] = leafPoint(t, u, 0, phase, wind);
      pos.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return { geo: g, params: p };
  }, [phase, wind]);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    if (time - last.current < 1 / 40) return; // cap deformation at ~40 fps
    last.current = time;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = leafPoint(params[i * 2], params[i * 2 + 1], time, phase, wind);
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo} castShadow receiveShadow frustumCulled={false}>
        <meshPhysicalMaterial
          map={map}
          bumpMap={bump}
          bumpScale={2.4}
          side={THREE.DoubleSide}
          roughness={0.42}
          clearcoat={0.5}
          clearcoatRoughness={0.35}
          sheen={0.6}
          sheenColor={new THREE.Color("#9ff5c0")}
          sheenRoughness={0.5}
        />
      </mesh>
      {droplets.map(([t, u, r], i) => {
        const p = leafPoint(t, u, 0, phase, 0);
        return (
          <mesh key={i} geometry={dropletGeo} position={[p[0], p[1], p[2] - r * 0.5]} scale={[r, r, r * 0.6]}>
            <meshPhysicalMaterial
              color="#e8fff4"
              roughness={0.02}
              metalness={0}
              clearcoat={1}
              transparent
              opacity={0.72}
              envMapIntensity={2.4}
            />
          </mesh>
        );
      })}
    </group>
  );
}
