"use client";

import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Component, ReactNode, useMemo, useRef } from "react";
import { Leaf } from "./Leaf";

function Scanner() {
  const leaf = useRef<THREE.Group>(null);
  const plane = useRef<THREE.Mesh>(null);
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const pts = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const n = 160;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.6 + Math.random() * 1.2;
      p[i * 3] = Math.cos(a) * r;
      p[i * 3 + 1] = (Math.random() - 0.5) * 3.2;
      p[i * 3 + 2] = Math.sin(a) * r;
    }
    return p;
  }, []);

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    if (leaf.current) leaf.current.rotation.y += dt * 0.6;
    if (plane.current) plane.current.position.y = Math.sin(t * 1.6) * 1.2;
    if (ringA.current) ringA.current.rotation.z += dt * 0.8;
    if (ringB.current) ringB.current.rotation.z -= dt * 0.5;
    if (pts.current) pts.current.rotation.y -= dt * 0.25;
  });

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 5, 4]} intensity={2} />
      <pointLight position={[0, 0, 3]} intensity={10} color="#34d399" />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={2} position={[0, 4, -4]} scale={[8, 4, 1]} color="#eafff2" />
        <Lightformer form="ring" intensity={1.4} position={[-4, 1, 2]} scale={3} color="#34d399" />
      </Environment>
      <group ref={leaf} position={[0, -1.1, 0]}>
        <Leaf scale={1.05} wind={0.6} rotation={new THREE.Euler(0.15, 0, 0)} droplets={[[0.55, 0.2, 0.045]]} />
      </group>
      <mesh ref={plane} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.2, 3.2]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={ringA} rotation={[Math.PI / 2.2, 0, 0]}>
        <torusGeometry args={[1.9, 0.012, 8, 100]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.7} />
      </mesh>
      <mesh ref={ringB} rotation={[Math.PI / 1.8, 0.4, 0]}>
        <torusGeometry args={[2.3, 0.008, 8, 100]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.4} />
      </mesh>
      <points ref={pts}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.05} color="#a7f3d0" transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
      </points>
    </>
  );
}

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="flex h-full items-center justify-center">
        <div className="h-16 w-16 animate-spin rounded-full border-4 border-emerald-400/30 border-t-emerald-400" />
      </div>
    ) : (
      this.props.children
    );
  }
}

export default function ScanScene() {
  return (
    <Boundary>
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.3, 5.5], fov: 40 }} gl={{ alpha: true, antialias: true }} onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}>
        <Scanner />
      </Canvas>
    </Boundary>
  );
}
