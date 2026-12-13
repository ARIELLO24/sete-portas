"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * Artefatos 3D de cada universo, modelados só com primitivas do three.js
 * (sem arquivos de modelo externos).
 */

interface ModelProps {
  accent: string;
  animate: boolean;
}

/* ------------------------------------------------------------------ */
/* Porto Lume — farol                                                   */
/* ------------------------------------------------------------------ */

function useBeamTexture() {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    // Triângulo com o vértice no farol (esquerda), abrindo e sumindo para a direita.
    const gradient = ctx.createLinearGradient(0, 0, 256, 0);
    gradient.addColorStop(0, "rgba(255, 220, 160, 0.55)");
    gradient.addColorStop(1, "rgba(255, 220, 160, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, 60);
    ctx.lineTo(256, 0);
    ctx.lineTo(256, 128);
    ctx.lineTo(0, 68);
    ctx.closePath();
    ctx.fill();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
}

export function Lighthouse({ animate }: ModelProps) {
  const beam = useRef<THREE.Group>(null);
  const beamTexture = useBeamTexture();
  useFrame((_, delta) => {
    if (animate && beam.current) beam.current.rotation.y += delta * 0.8;
  });
  const segments = [
    { y: 0.62, h: 0.5, top: 0.36, bottom: 0.42, color: "#e9e3d5" },
    { y: 1.07, h: 0.4, top: 0.32, bottom: 0.36, color: "#8e3b2d" },
    { y: 1.47, h: 0.4, top: 0.29, bottom: 0.32, color: "#e9e3d5" },
    { y: 1.82, h: 0.3, top: 0.27, bottom: 0.29, color: "#8e3b2d" },
  ];
  return (
    <group position={[0, -1.35, 0]}>
      <mesh position={[0, 0.12, 0]} scale={[1.35, 0.42, 1.1]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#2b2d30" roughness={0.95} flatShading />
      </mesh>
      {segments.map((s) => (
        <mesh key={s.y} position={[0, s.y, 0]}>
          <cylinderGeometry args={[s.top, s.bottom, s.h, 28]} />
          <meshStandardMaterial color={s.color} roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 2.0, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.05, 28]} />
        <meshStandardMaterial color="#1c1e21" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[0, 2.2, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.32, 20]} />
        <meshStandardMaterial color="#ffe9bd" emissive="#ffc970" emissiveIntensity={2.2} />
      </mesh>
      <mesh position={[0, 2.5, 0]}>
        <coneGeometry args={[0.33, 0.3, 20]} />
        <meshStandardMaterial color="#1c1e21" roughness={0.6} />
      </mesh>
      <pointLight position={[0, 2.2, 0]} color="#ffcf80" intensity={3} distance={5} decay={0} />
      <group ref={beam} position={[0, 2.2, 0]}>
        {[0, Math.PI / 2].map((rx) => (
          <mesh key={rx} position={[1.4, 0, 0]} rotation={[rx, 0, 0]}>
            <planeGeometry args={[2.8, 1.1]} />
            <meshBasicMaterial
              map={beamTexture}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Meridiana — gigante gasoso com estação                               */
/* ------------------------------------------------------------------ */

function useBandTexture() {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    const palette = ["#173032", "#2a4b47", "#1c3838", "#476757", "#203a39", "#5b6c52", "#183031", "#35544e"];
    for (let y = 0; y < 256; y++) {
      const wave = Math.sin(y * 0.09) * 0.5 + Math.sin(y * 0.031 + 1.3) * 0.5;
      const index = Math.floor(((wave + 1) / 2) * (palette.length - 1));
      ctx.fillStyle = palette[index];
      ctx.fillRect(0, y, 512, 1);
    }
    // Tempestade oval
    ctx.fillStyle = "rgba(160, 120, 80, 0.45)";
    ctx.beginPath();
    ctx.ellipse(330, 160, 36, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
}

export function Planet({ accent, animate }: ModelProps) {
  const planet = useRef<THREE.Mesh>(null);
  const station = useRef<THREE.Group>(null);
  const texture = useBandTexture();
  useFrame((state, delta) => {
    if (!animate) return;
    if (planet.current) planet.current.rotation.y += delta * 0.12;
    if (station.current) station.current.rotation.y = state.clock.elapsedTime * 0.35;
  });
  return (
    <group scale={0.7} rotation={[0.25, 0, -0.18]}>
      <mesh ref={planet}>
        <sphereGeometry args={[1.25, 64, 32]} />
        <meshStandardMaterial map={texture} roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2 + 0.25, 0, 0]}>
        <ringGeometry args={[1.6, 2.15, 96]} />
        <meshBasicMaterial color={accent} transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <group ref={station}>
        <group position={[2.25, 0.35, 0]} rotation={[0.4, 0, 0.3]}>
          <mesh>
            <torusGeometry args={[0.2, 0.04, 12, 32]} />
            <meshStandardMaterial color="#b9c8cf" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.5, 10]} />
            <meshStandardMaterial color="#b9c8cf" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.04, 12, 12]} />
            <meshStandardMaterial color="#c9fff6" emissive="#7fe6d9" emissiveIntensity={2} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Pedralva — o sino (sem badalo, como na história)                    */
/* ------------------------------------------------------------------ */

export function Bell({ animate }: ModelProps) {
  const swing = useRef<THREE.Group>(null);
  const profile = useMemo(
    () =>
      [
        [0.0, 1.05],
        [0.2, 1.03],
        [0.34, 0.92],
        [0.42, 0.7],
        [0.46, 0.35],
        [0.54, 0.05],
        [0.7, -0.22],
        [0.86, -0.4],
        [0.9, -0.46],
        [0.82, -0.44],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    [],
  );
  useFrame((state) => {
    if (animate && swing.current) swing.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.1) * 0.16;
  });
  return (
    <group position={[0, -0.1, 0]} scale={0.9}>
      <mesh position={[0, 1.38, 0]}>
        <boxGeometry args={[1.9, 0.16, 0.26]} />
        <meshStandardMaterial color="#3a2a1d" roughness={0.9} />
      </mesh>
      <group ref={swing} position={[0, 1.3, 0]}>
        <group position={[0, -1.1, 0]} scale={1.15}>
          <mesh>
            <latheGeometry args={[profile, 64]} />
            <meshStandardMaterial color="#a8703f" metalness={0.55} roughness={0.32} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 1.12, 0]}>
            <torusGeometry args={[0.1, 0.035, 10, 24]} />
            <meshStandardMaterial color="#8c5a31" metalness={0.5} roughness={0.4} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Sete Dias Sem Clara — câmera fotográfica                             */
/* ------------------------------------------------------------------ */

export function Camera({ accent, animate }: ModelProps) {
  const photos = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (animate && photos.current) photos.current.rotation.y = state.clock.elapsedTime * 0.25;
  });
  const metal = <meshStandardMaterial color="#c3c5ca" metalness={0.7} roughness={0.28} />;
  return (
    <group rotation={[0.12, 0.75, 0]} scale={0.95}>
      <mesh>
        <boxGeometry args={[1.7, 1.0, 0.7]} />
        <meshStandardMaterial color="#1b1d21" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <boxGeometry args={[1.7, 0.16, 0.7]} />
        {metal}
      </mesh>
      <mesh position={[-0.45, 0.8, 0]}>
        <boxGeometry args={[0.42, 0.28, 0.42]} />
        {metal}
      </mesh>
      <mesh position={[0.55, 0.72, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.12, 16]} />
        {metal}
      </mesh>
      <mesh position={[0.05, -0.02, 0.52]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.42, 40]} />
        <meshStandardMaterial color="#141518" roughness={0.5} />
      </mesh>
      <mesh position={[0.05, -0.02, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.46, 0.46, 0.08, 40]} />
        {metal}
      </mesh>
      <mesh position={[0.05, -0.02, 0.74]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.31, 0.31, 0.02, 40]} />
        <meshStandardMaterial color="#1c2a40" metalness={0.9} roughness={0.05} emissive={accent} emissiveIntensity={0.25} />
      </mesh>
      <group ref={photos}>
        {[0, 1, 2].map((i) => {
          const angle = (i / 3) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(angle) * 1.65, 0.3 + i * 0.12, Math.sin(angle) * 1.65]} rotation={[0, -angle + Math.PI / 2, 0.08 * (i - 1)]}>
              <mesh>
                <boxGeometry args={[0.5, 0.62, 0.01]} />
                <meshStandardMaterial color="#efe8da" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0.05, 0.006]}>
                <planeGeometry args={[0.42, 0.42]} />
                <meshStandardMaterial color={i === 1 ? "#3d4a5c" : "#2b3038"} roughness={0.6} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* A Migração dos Lumens — o Ancestral                                  */
/* ------------------------------------------------------------------ */

export function Ancestral({ animate }: ModelProps) {
  const motes = useRef<THREE.Group>(null);
  const crystals = useMemo(
    () =>
      [
        [0.2, 0.25, 0.32],
        [-0.35, 0.4, 0.28],
        [0.5, -0.3, 0.3],
        [-0.1, -0.45, 0.26],
        [0.0, 0.0, 0.4],
        [-0.6, 0.0, 0.24],
        [0.65, 0.2, 0.22],
      ].map(([u, v, h]) => {
        // Pontos na superfície do casco (u, v em -1..1)
        const x = u * 1.1;
        const z = v * 0.9;
        const y = Math.sqrt(Math.max(0, 1 - u * u - v * v)) * 0.85;
        return { x, y, z, h };
      }),
    [],
  );
  const moteSeeds = useMemo(() => Array.from({ length: 12 }, (_, i) => ({ r: 1.6 + (i % 4) * 0.25, a: (i / 12) * Math.PI * 2, y: (i % 5) * 0.25 - 0.2 })), []);
  useFrame((state) => {
    if (!animate || !motes.current) return;
    const t = state.clock.elapsedTime;
    motes.current.children.forEach((child, i) => {
      const seed = moteSeeds[i];
      const angle = seed.a + t * 0.25;
      child.position.set(Math.cos(angle) * seed.r, seed.y + Math.sin(t * 1.3 + i) * 0.15, Math.sin(angle) * seed.r);
    });
  });
  return (
    <group position={[0, -0.35, 0]} rotation={[0.15, 0.9, 0]} scale={0.95}>
      <mesh scale={[1.3, 0.85, 1.1]}>
        <sphereGeometry args={[1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#38462f" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0, -0.02, 0]} scale={[1.32, 1, 1.12]}>
        <cylinderGeometry args={[1, 1, 0.12, 28]} />
        <meshStandardMaterial color="#262c20" roughness={0.95} />
      </mesh>
      <mesh position={[1.42, 0.12, 0]} scale={[1.35, 0.8, 0.9]}>
        <sphereGeometry args={[0.28, 20, 16]} />
        <meshStandardMaterial color="#4b5538" roughness={0.9} />
      </mesh>
      {[
        [0.8, 0.6],
        [0.8, -0.6],
        [-0.8, 0.6],
        [-0.8, -0.6],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, -0.16, z]}>
          <cylinderGeometry args={[0.14, 0.17, 0.24, 12]} />
          <meshStandardMaterial color="#3d4630" roughness={0.95} />
        </mesh>
      ))}
      {crystals.map((c, i) => (
        <mesh key={i} position={[c.x, c.y + c.h / 2, c.z]} rotation={[0.2 * (i % 3), i, 0.15 * ((i % 2) - 0.5)]}>
          <octahedronGeometry args={[c.h / 2, 0]} />
          <meshStandardMaterial color="#9fc36a" emissive="#a9c77e" emissiveIntensity={0.55} roughness={0.25} transparent opacity={0.9} />
        </mesh>
      ))}
      <group ref={motes}>
        {moteSeeds.map((seed, i) => (
          <mesh key={i} position={[Math.cos(seed.a) * seed.r, seed.y, Math.sin(seed.a) * seed.r]}>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshBasicMaterial color="#d6f0a4" />
          </mesh>
        ))}
      </group>
      <pointLight position={[0, 1.1, 0]} color="#a9c77e" intensity={2} distance={4} decay={0} />
    </group>
  );
}

export const MODELS: Record<string, (props: ModelProps) => React.JSX.Element> = {
  nevoeiro: Lighthouse,
  meridiana: Planet,
  pedralva: Bell,
  clara: Camera,
  lumens: Ancestral,
};
