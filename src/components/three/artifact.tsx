"use client";

import { useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// three.js só é baixado quando o artefato aparece (fora do pacote inicial).
const ArtifactCanvas = dynamic(() => import("./artifact-canvas"), { ssr: false });

let webglSupport: boolean | null = null;

/**
 * Só ativa o 3D com aceleração de GPU. Renderizadores por software
 * (SwiftShader, llvmpipe) deixariam a página lenta em máquinas sem GPU;
 * nesses casos fica só a ilustração SVG. `?3d` na URL força o 3D (testes).
 */
function hasWebGL(): boolean {
  if (webglSupport !== null) return webglSupport;
  try {
    if (new URLSearchParams(window.location.search).has("3d")) return (webglSupport = true);
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return (webglSupport = false);
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    webglSupport = !/swiftshader|llvmpipe|software|microsoft basic render/i.test(renderer);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}
const noopSubscribe = () => () => undefined;

interface ArtifactProps {
  scenarioId: string;
  accent: string;
  label: string;
  className?: string;
  /** Mostra a dica "arraste para girar". */
  showHint?: boolean;
}

/**
 * Objeto 3D interativo do universo. Decorativo: sem WebGL, não aparece e
 * nada da página depende dele. Pausa a renderização fora da tela.
 */
export function Artifact({ scenarioId, accent, label, className = "", showHint = true }: ArtifactProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const supported = useSyncExternalStore(noopSubscribe, hasWebGL, () => false);
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "100px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`relative ${className}`} role="img" aria-label={`${label} (modelo 3D; arraste para girar)`}>
      {supported && (
        <ArtifactCanvas scenarioId={scenarioId} accent={accent} reduceMotion={reduceMotion} visible={visible} />
      )}
      {supported && showHint && (
        <p aria-hidden className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 font-mono text-[0.65rem] uppercase tracking-[0.2em] text-white/40">
          Arraste para girar
        </p>
      )}
    </div>
  );
}

export const ARTIFACT_LABEL: Record<string, string> = {
  nevoeiro: "O farol de Porto Lume",
  meridiana: "O gigante gasoso e a Estação Meridiana",
  pedralva: "O sino de Pedralva, sem o badalo",
  clara: "A câmera de Clara Ventura e suas fotos",
  lumens: "O Ancestral, com cristais no casco, e os lumens",
};
