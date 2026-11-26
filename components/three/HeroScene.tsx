"use client";

import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Float, Lightformer } from "@react-three/drei";
import { Component, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import type { MotionValue } from "framer-motion";
import { Leaf } from "./Leaf";

type Pointer = { x: number; y: number };

/* ---------------------------------- plant ---------------------------------- */
interface LeafSpec {
  theta: number; // azimuth around the stem
  radius: number; // horizontal reach of the stem tip
  height: number; // stem tip height
  tilt: number; // angle of the leaf from vertical (rad)
  scale: number;
  phase: number;
  droplets?: Array<[number, number, number]>;
}

const LEAVES: LeafSpec[] = [
  { theta: 0.2, radius: 0.5, height: 0.9, tilt: 1.25, scale: 0.78, phase: 0.0, droplets: [[0.55, 0.25, 0.04], [0.72, -0.3, 0.03], [0.4, -0.2, 0.028]] },
  { theta: 1.5, radius: 0.45, height: 1.1, tilt: 1.15, scale: 0.72, phase: 1.1, droplets: [[0.6, -0.2, 0.035], [0.35, 0.3, 0.03]] },
  { theta: 2.7, radius: 0.5, height: 0.95, tilt: 1.3, scale: 0.8, phase: 2.0, droplets: [[0.5, 0.15, 0.04]] },
  { theta: 3.9, radius: 0.42, height: 1.2, tilt: 1.1, scale: 0.7, phase: 3.1, droplets: [[0.65, 0.3, 0.032], [0.45, -0.25, 0.03]] },
  { theta: 5.0, radius: 0.48, height: 1.0, tilt: 1.22, scale: 0.76, phase: 4.2 },
  { theta: 0.9, radius: 0.28, height: 1.75, tilt: 0.85, scale: 0.62, phase: 5.0, droplets: [[0.58, 0.2, 0.03]] },
  { theta: 3.3, radius: 0.26, height: 1.85, tilt: 0.8, scale: 0.58, phase: 5.8 },
  { theta: 5.7, radius: 0.12, height: 2.25, tilt: 0.45, scale: 0.5, phase: 6.4 },
];

function Plant() {
  const items = useMemo(
    () =>
      LEAVES.map((s) => {
        const dx = Math.sin(s.theta);
        const dz = Math.cos(s.theta);
        const end = new THREE.Vector3(dx * s.radius, s.height, dz * s.radius);
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(dx * s.radius * 0.25, s.height * 0.55, dz * s.radius * 0.25),
          end,
        ]);
        return { spec: s, end, curve, euler: new THREE.Euler(s.tilt, s.theta, 0, "YXZ") };
      }),
    []
  );

  return (
    <group>
      {/* pot */}
      <mesh position={[0, -0.36, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.62, 0.44, 0.72, 40]} />
        <meshPhysicalMaterial color="#0e2a1d" roughness={0.3} metalness={0.25} clearcoat={0.8} clearcoatRoughness={0.25} />
      </mesh>
      <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.63, 0.045, 14, 48]} />
        <meshPhysicalMaterial color="#10b981" roughness={0.25} metalness={0.5} />
      </mesh>
      <mesh position={[0, -0.03, 0]} receiveShadow>
        <cylinderGeometry args={[0.58, 0.58, 0.05, 40]} />
        <meshStandardMaterial color="#2a1c12" roughness={1} />
      </mesh>
      {/* stems + leaves */}
      {items.map(({ spec, end, curve, euler }, i) => (
        <group key={i}>
          <mesh castShadow>
            <tubeGeometry args={[curve, 18, 0.032, 7, false]} />
            <meshStandardMaterial color="#2e7a45" roughness={0.65} />
          </mesh>
          <Leaf
            position={[end.x, end.y, end.z]}
            rotation={euler}
            scale={spec.scale}
            phase={spec.phase}
            droplets={spec.droplets}
          />
        </group>
      ))}
    </group>
  );
}

/* -------------------------------- particles -------------------------------- */
function Particles({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const { positions, colors } = useMemo(() => {
    const p = new Float32Array(count * 3);
    const c = new Float32Array(count * 3);
    const emerald = new THREE.Color("#34d399");
    const white = new THREE.Color("#e8fff4");
    const lime = new THREE.Color("#a3e635");
    for (let i = 0; i < count; i++) {
      const r = 1.5 + Math.random() * 3.2;
      const a = Math.random() * Math.PI * 2;
      p[i * 3] = Math.cos(a) * r;
      p[i * 3 + 1] = (Math.random() - 0.35) * 5;
      p[i * 3 + 2] = Math.sin(a) * r - 0.5;
      const col = Math.random() < 0.55 ? emerald : Math.random() < 0.6 ? white : lime;
      c[i * 3] = col.r;
      c[i * 3 + 1] = col.g;
      c[i * 3 + 2] = col.b;
    }
    return { positions: p, colors: c };
  }, [count]);

  useFrame((s, dt) => {
    if (!ref.current) return;
    ref.current.rotation.y += dt * 0.04;
    ref.current.position.y = Math.sin(s.clock.elapsedTime * 0.35) * 0.12;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.04} vertexColors transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
}

/* ---------------------------------- world ---------------------------------- */
function World({ pointer, scroll, particles }: { pointer: React.MutableRefObject<Pointer>; scroll: MotionValue<number>; particles: number }) {
  const rig = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const { size, camera } = useThree();
  const wide = size.width >= 900;
  const mobile = size.width < 640;
  const baseX = wide ? 1.9 : 0;
  const baseScale = mobile ? 0.72 : wide ? 1 : 0.85;
  const baseY = mobile ? -1.0 : -1.6;

  useFrame((state, dt) => {
    const k = 1 - Math.pow(0.001, dt); // frame-rate independent smoothing
    const s = scroll.get();
    if (rig.current) {
      const targetY = pointer.current.x * 0.55 + s * Math.PI * 0.9 + state.clock.elapsedTime * 0.08;
      rig.current.rotation.y += (targetY - rig.current.rotation.y) * k;
      const targetX = pointer.current.y * 0.12;
      rig.current.rotation.x += (targetX - rig.current.rotation.x) * k;
      rig.current.position.y = baseY + s * 1.2;
    }
    if (ring.current) {
      ring.current.rotation.z += dt * 0.35;
      ring.current.rotation.x = Math.PI / 2.4 + Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
    }
    const camZ = 7 + s * 1.5;
    camera.position.z += (camZ - camera.position.z) * k;
  });

  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[4, 7, 4]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0004}
      />
      <pointLight position={[-4, 1.5, -2]} intensity={14} color="#34d399" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.2} position={[0, 5, -5]} scale={[10, 5, 1]} color="#eafff2" />
        <Lightformer form="ring" intensity={1.6} position={[-5, 2, 2]} scale={4} color="#34d399" />
        <Lightformer form="rect" intensity={1} position={[5, 0, 3]} scale={[3, 6, 1]} color="#ffffff" />
      </Environment>

      <group position={[baseX, 0, 0]}>
        <group ref={rig} position={[0, baseY, 0]} scale={baseScale}>
          <Plant />
          <mesh ref={ring} position={[0, 1.5, 0]}>
            <torusGeometry args={[2.1, 0.012, 8, 120]} />
            <meshBasicMaterial color="#34d399" transparent opacity={0.45} />
          </mesh>
        </group>
        <ContactShadows position={[0, baseY - 0.72 * baseScale, 0]} opacity={0.55} scale={7} blur={2.6} far={3.5} color="#000000" />
        <Particles count={particles} />
      </group>

      {/* free-floating drifting leaves */}
      <Float speed={1.4} rotationIntensity={1.2} floatIntensity={1.6}>
        <Leaf position={[-3.1, 1.6, -0.5]} rotation={new THREE.Euler(0.4, 0.6, 0.9)} scale={0.5} phase={1.3} droplets={[[0.55, 0.2, 0.035]]} />
      </Float>
      <Float speed={1.1} rotationIntensity={1.4} floatIntensity={1.4}>
        <Leaf position={[-1.4, -1.8, 1]} rotation={new THREE.Euler(1.1, -0.5, 0.2)} scale={0.36} phase={2.6} />
      </Float>
      {wide && (
        <Float speed={1.8} rotationIntensity={1} floatIntensity={2}>
          <Leaf position={[4.4, 2.4, -1]} rotation={new THREE.Euler(0.2, 2.2, -0.6)} scale={0.38} phase={4.1} />
        </Float>
      )}
    </>
  );
}

/* --------------------------- wrapper & fail-safe --------------------------- */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn("3D scene disabled:", err);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function HeroScene({ scroll }: { scroll: MotionValue<number> }) {
  const host = useRef<HTMLDivElement>(null);
  const pointer = useRef<Pointer>({ x: 0, y: 0 });
  const [inView, setInView] = useState(true);
  const [particles, setParticles] = useState(450);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    setParticles(window.innerWidth < 768 ? 200 : 480);
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0 });
    if (host.current) io.observe(host.current);
    return () => {
      window.removeEventListener("pointermove", onMove);
      io.disconnect();
    };
  }, []);

  return (
    <div ref={host} className="pointer-events-none absolute inset-0" aria-hidden="true">
      <SceneBoundary>
        <Canvas
          shadows
          dpr={[1, 1.75]}
          frameloop={inView ? "always" : "never"}
          camera={{ position: [0, 1.2, 7], fov: 38 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
        >
          <World pointer={pointer} scroll={scroll} particles={particles} />
        </Canvas>
      </SceneBoundary>
    </div>
  );
}
