"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type ReactNode } from "react";
import type * as THREE from "three";
import { MODELS } from "./models";

export interface ArtifactCanvasProps {
  scenarioId: string;
  accent: string;
  reduceMotion: boolean;
  visible: boolean;
}

/** Gira o modelo sozinho e permite arrastar para girar (mouse ou toque). */
function Turntable({ children, animate, modelKey }: { children: ReactNode; animate: boolean; modelKey: string }) {
  const group = useRef<THREE.Group>(null);
  const target = useRef({ x: 0.05, y: -0.4 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const appear = useRef(0);
  const { gl, invalidate } = useThree();

  useEffect(() => {
    appear.current = 0;
    invalidate();
  }, [modelKey, invalidate]);

  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => {
      drag.current = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag.current) return;
      target.current.y += (e.clientX - drag.current.x) * 0.01;
      target.current.x = Math.max(-0.5, Math.min(0.6, target.current.x + (e.clientY - drag.current.y) * 0.006));
      drag.current = { x: e.clientX, y: e.clientY };
      invalidate();
    };
    const up = () => {
      drag.current = null;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [gl, invalidate]);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    if (animate && !drag.current) target.current.y += delta * 0.22;
    const k = animate ? Math.min(1, delta * 6) : 1;
    g.rotation.y += (target.current.y - g.rotation.y) * k;
    g.rotation.x += (target.current.x - g.rotation.x) * k;
    // Entrada suave ao trocar de universo e leve flutuação.
    appear.current = animate ? Math.min(1, appear.current + delta * 1.6) : 1;
    const s = 0.85 + 0.15 * (1 - Math.pow(1 - appear.current, 3));
    g.scale.setScalar(s);
    g.position.y = animate ? Math.sin(state.clock.elapsedTime * 0.8) * 0.06 : 0;
  });

  return <group ref={group}>{children}</group>;
}

export default function ArtifactCanvas({ scenarioId, accent, reduceMotion, visible }: ArtifactCanvasProps) {
  const Model = MODELS[scenarioId];
  if (!Model) return null;
  const animate = !reduceMotion;
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.4, 8.4], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      frameloop={!visible ? "never" : animate ? "always" : "demand"}
      style={{ touchAction: "pan-y", cursor: "grab" }}
    >
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#fff2df", "#1a1c22", 0.8]} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} color="#fff3e0" />
      <pointLight position={[-3, 1.5, -2]} intensity={5} color={accent} distance={12} decay={0} />
      <Turntable animate={animate} modelKey={scenarioId}>
        <Model accent={accent} animate={animate} />
      </Turntable>
    </Canvas>
  );
}
