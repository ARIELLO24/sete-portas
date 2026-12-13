"use client";

import { useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// three.js só é baixado quando o artefato aparece (fora do pacote inicial).
const ArtifactCanvas = dynamic(() => import("./artifact-canvas"), { ssr: false });

let webglSupport: boolean | null = null;

function forced3D(): boolean {
  try {
    return new URLSearchParams(window.location.search).has("3d");
  } catch {
    return false;
  }
}

/** Aparelho modesto: pouca memória, poucos núcleos ou economia de dados ativada. */
function isLowEnd(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return true;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return true;
  if (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency < 4) return true;
  return false;
}

/**
 * Só ativa o 3D com aceleração de GPU e em aparelhos com folga. Renderizadores
 * por software (SwiftShader, llvmpipe) e aparelhos modestos ficam só com a
 * ilustração SVG. `?3d` na URL força o 3D (testes e demonstração).
 */
function hasWebGL(): boolean {
  if (webglSupport !== null) return webglSupport;
  try {
    if (forced3D()) return (webglSupport = true);
    if (isLowEnd()) return (webglSupport = false);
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

/*
 * O 3D é enfeite: three.js (~930 KB) só é baixado depois que a pessoa
 * interage com a página (mouse, toque, rolagem, teclado) ou após 6 s sem
 * interação. Assim ele não disputa a thread principal com o carregamento.
 */
let engaged = false;
let armed = false;
const engagedListeners = new Set<() => void>();
const ENGAGE_EVENTS = ["pointermove", "pointerdown", "touchstart", "wheel", "scroll", "keydown"] as const;

function armEngagement() {
  if (armed) return;
  armed = true;
  if (forced3D()) {
    engaged = true;
    return;
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  const fire = () => {
    if (engaged) return;
    engaged = true;
    clearTimeout(timer);
    ENGAGE_EVENTS.forEach((e) => window.removeEventListener(e, fire));
    engagedListeners.forEach((listener) => listener());
  };
  ENGAGE_EVENTS.forEach((e) => window.addEventListener(e, fire, { passive: true }));
  const startTimer = () => {
    timer = setTimeout(fire, 6000);
  };
  if (document.readyState === "complete") startTimer();
  else window.addEventListener("load", startTimer, { once: true });
}

function subscribeEngaged(listener: () => void) {
  engagedListeners.add(listener);
  armEngagement();
  return () => {
    engagedListeners.delete(listener);
  };
}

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
  const ready = useSyncExternalStore(subscribeEngaged, () => engaged, () => false);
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
      {supported && ready && (
        <div className="sf-fade-in absolute inset-0">
          <ArtifactCanvas scenarioId={scenarioId} accent={accent} reduceMotion={reduceMotion} visible={visible} />
        </div>
      )}
      {supported && ready && showHint && (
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
