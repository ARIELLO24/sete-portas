import type { CSSProperties, ReactNode } from "react";

/**
 * Atmosferas ilustradas de cada universo, feitas só com SVG e CSS
 * (sem imagens externas). As animações usam transform/opacity e são
 * desligadas por prefers-reduced-motion (regra global em globals.css).
 */

type Rng = () => number;

function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

function Frame({ children, label, className = "" }: { children: ReactNode; label: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      className={`absolute inset-0 h-full w-full ${className}`}
      role="img"
      aria-label={label}
      focusable="false"
    >
      {children}
    </svg>
  );
}

const delay = (s: number): CSSProperties => ({ animationDelay: `${r1(s)}s` });
const origin = (x: number, y: number): CSSProperties => ({ transformOrigin: `${x}px ${y}px`, transformBox: "view-box" });

/* ------------------------------------------------------------------ */

function Nevoeiro() {
  const rnd = seeded(11);
  const lights = Array.from({ length: 14 }, () => ({ x: 80 + rnd() * 860, y: 610 + rnd() * 30, o: 0.25 + rnd() * 0.5 }));
  return (
    <Frame label="Um farol num promontório, com o facho girando sobre o mar coberto de névoa">
      <defs>
        <linearGradient id="nv-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b0e11" />
          <stop offset="0.55" stopColor="#171a1d" />
          <stop offset="0.72" stopColor="#3a2d1d" />
          <stop offset="0.8" stopColor="#14130f" />
        </linearGradient>
        <linearGradient id="nv-beam" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#f2c98a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f2c98a" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="nv-fog">
          <stop offset="0" stopColor="#cfd3d6" stopOpacity="0.16" />
          <stop offset="1" stopColor="#cfd3d6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="nv-lamp">
          <stop offset="0" stopColor="#ffe2a8" stopOpacity="0.9" />
          <stop offset="1" stopColor="#d4a35a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#nv-sky)" />
      <g className="sf-beam" style={origin(1330, 368)}>
        <polygon points="1330,368 -200,180 -200,520" fill="url(#nv-beam)" opacity="0.32" />
      </g>
      <rect y="640" width="1600" height="260" fill="#0a0c0e" />
      {lights.map((l, i) => (
        <circle key={i} cx={r1(l.x)} cy={r1(l.y)} r="1.6" fill="#e9b872" opacity={r1(l.o)} />
      ))}
      <path d="M1020 650 C1120 590 1230 528 1600 500 L1600 900 L1020 900 Z" fill="#07080a" />
      <polygon points="1312,522 1348,522 1342,382 1318,382" fill="#0b0c0e" />
      <rect x="1313" y="360" width="34" height="22" fill="#0b0c0e" />
      <polygon points="1308,360 1352,360 1330,342" fill="#0b0c0e" />
      <circle cx="1330" cy="370" r="46" fill="url(#nv-lamp)" className="sf-pulse" />
      <circle cx="1330" cy="370" r="5" fill="#ffe2a8" />
      <g className="sf-drift">
        <ellipse cx="500" cy="600" rx="760" ry="120" fill="url(#nv-fog)" />
        <ellipse cx="1300" cy="700" rx="700" ry="130" fill="url(#nv-fog)" />
      </g>
      <g className="sf-drift-slow">
        <ellipse cx="900" cy="760" rx="900" ry="150" fill="url(#nv-fog)" />
        <ellipse cx="200" cy="820" rx="600" ry="120" fill="url(#nv-fog)" />
      </g>
    </Frame>
  );
}

function Meridiana() {
  const rnd = seeded(23);
  const stars = Array.from({ length: 110 }, () => ({
    x: rnd() * 1600,
    y: rnd() * 900,
    r: 0.5 + rnd() * 1.4,
    o: 0.25 + rnd() * 0.7,
    t: rnd() < 0.22,
    d: rnd() * 6,
  }));
  const bands = ["#14292b", "#24423f", "#183334", "#3b5a50", "#1b3232", "#4a5f4c", "#172b2c", "#2d4a46", "#132526"];
  return (
    <Frame label="Um gigante gasoso listrado ocupando o céu estrelado, com uma estação em órbita">
      <defs>
        <linearGradient id="md-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#04060a" />
          <stop offset="1" stopColor="#0a1018" />
        </linearGradient>
        <linearGradient id="md-bands" x1="0" y1="0" x2="0.25" y2="1">
          {bands.map((c, i) => (
            <stop key={i} offset={r1(i / (bands.length - 1))} stopColor={c} />
          ))}
        </linearGradient>
        <radialGradient id="md-shade" cx="0.32" cy="0.28" r="0.8">
          <stop offset="0.35" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.85" />
        </radialGradient>
        <clipPath id="md-planet">
          <circle cx="1260" cy="1000" r="640" />
        </clipPath>
      </defs>
      <rect width="1600" height="900" fill="url(#md-sky)" />
      {stars.map((s, i) => (
        <circle
          key={i}
          cx={r1(s.x)}
          cy={r1(s.y)}
          r={r1(s.r)}
          fill="#e4ecf6"
          opacity={r1(s.o)}
          className={s.t ? "sf-twinkle" : undefined}
          style={s.t ? delay(s.d) : undefined}
        />
      ))}
      <g clipPath="url(#md-planet)">
        <g className="sf-bands">
          <rect x="560" y="340" width="1500" height="1400" fill="url(#md-bands)" />
        </g>
        <circle cx="1260" cy="1000" r="640" fill="url(#md-shade)" />
      </g>
      <circle cx="1260" cy="1000" r="640" fill="none" stroke="#6fb7b0" strokeOpacity="0.35" strokeWidth="2" />
      <g className="sf-orbit" style={origin(420, 300)}>
        <ellipse cx="420" cy="300" rx="64" ry="16" fill="none" stroke="#9fb6c0" strokeOpacity="0.55" strokeWidth="3" />
        <rect x="412" y="270" width="16" height="60" rx="3" fill="#9fb6c0" opacity="0.6" />
        <rect x="360" y="296" width="120" height="6" fill="#9fb6c0" opacity="0.35" />
        <circle cx="420" cy="300" r="2.5" fill="#bfeee8" className="sf-pulse" />
      </g>
    </Frame>
  );
}

function Pedralva() {
  const rnd = seeded(37);
  const embers = Array.from({ length: 26 }, () => ({ x: 200 + rnd() * 1200, y: 720 + rnd() * 160, r: 1 + rnd() * 2, d: rnd() * 9, s: 7 + rnd() * 6 }));
  const stars = Array.from({ length: 40 }, () => ({ x: rnd() * 1600, y: rnd() * 380, o: 0.15 + rnd() * 0.45 }));
  return (
    <Frame label="Montanhas ao entardecer e uma vila com um campanário vazio no alto da colina">
      <defs>
        <linearGradient id="pd-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f0a09" />
          <stop offset="0.5" stopColor="#24140f" />
          <stop offset="0.78" stopColor="#6a3624" />
          <stop offset="1" stopColor="#2a1610" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#pd-sky)" />
      {stars.map((s, i) => (
        <circle key={i} cx={r1(s.x)} cy={r1(s.y)} r="1" fill="#f1d9c4" opacity={r1(s.o)} />
      ))}
      <path d="M0 560 L160 470 L290 520 L470 400 L620 500 L780 430 L930 520 L1110 390 L1290 500 L1440 430 L1600 490 L1600 900 L0 900 Z" fill="#3a2119" opacity="0.75" />
      <path d="M0 640 L210 560 L380 610 L560 530 L760 620 L960 560 L1150 630 L1350 560 L1600 620 L1600 900 L0 900 Z" fill="#1e120d" />
      <path d="M0 760 C220 700 420 690 640 720 C800 640 920 600 1040 640 C1220 700 1420 720 1600 700 L1600 900 L0 900 Z" fill="#0e0907" />
      {/* Vila e campanário */}
      <g fill="#0e0907">
        <rect x="880" y="590" width="40" height="40" />
        <polygon points="876,592 900,572 924,592" />
        <rect x="1060" y="600" width="46" height="44" />
        <polygon points="1056,602 1083,580 1110,602" />
        <rect x="944" y="488" width="44" height="150" />
        <polygon points="938,490 966,440 994,490" />
      </g>
      <rect x="956" y="506" width="20" height="30" rx="10" fill="#6a3624" opacity="0.8" />
      {embers.map((e, i) => (
        <circle
          key={i}
          cx={r1(e.x)}
          cy={r1(e.y)}
          r={r1(e.r)}
          fill="#e8a46e"
          className="sf-rise"
          style={{ ...delay(e.d), animationDuration: `${r1(e.s)}s` }}
        />
      ))}
    </Frame>
  );
}

function Clara() {
  const rnd = seeded(53);
  const buildings: { x: number; w: number; h: number; windows: { x: number; y: number; lit: boolean; flicker: boolean; d: number }[] }[] = [];
  let x = -20;
  while (x < 1620) {
    const w = 90 + rnd() * 110;
    const h = 260 + rnd() * 420;
    const windows = [];
    for (let wy = 900 - h + 24; wy < 860; wy += 30) {
      for (let wx = x + 14; wx < x + w - 18; wx += 22) {
        const lit = rnd() < 0.18;
        windows.push({ x: wx, y: wy, lit, flicker: lit && rnd() < 0.15, d: rnd() * 8 });
      }
    }
    buildings.push({ x, w, h, windows });
    x += w + 6;
  }
  return (
    <Frame label="Uma cidade à noite sob a chuva, com janelas acesas e um poste de luz">
      <defs>
        <linearGradient id="cl-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#090c11" />
          <stop offset="0.7" stopColor="#141c28" />
          <stop offset="1" stopColor="#1b2533" />
        </linearGradient>
        <radialGradient id="cl-lamp">
          <stop offset="0" stopColor="#f3dba2" stopOpacity="0.5" />
          <stop offset="1" stopColor="#f3dba2" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#cl-sky)" />
      {buildings.map((b, i) => (
        <g key={i}>
          <rect x={r1(b.x)} y={r1(900 - b.h)} width={r1(b.w)} height={r1(b.h)} fill={i % 2 ? "#06080b" : "#080a0e"} />
          {b.windows
            .filter((w) => w.lit)
            .map((w, j) => (
              <rect
                key={j}
                x={r1(w.x)}
                y={r1(w.y)}
                width="9"
                height="13"
                fill="#e6c88c"
                opacity="0.55"
                className={w.flicker ? "sf-flicker" : undefined}
                style={w.flicker ? delay(w.d) : undefined}
              />
            ))}
        </g>
      ))}
      <rect x="296" y="560" width="6" height="340" fill="#040507" />
      <rect x="282" y="552" width="34" height="10" fill="#040507" />
      <circle cx="299" cy="575" r="150" fill="url(#cl-lamp)" />
      <circle cx="299" cy="566" r="5" fill="#f7e3b0" />
    </Frame>
  );
}

function Lumens() {
  const rnd = seeded(71);
  const motes = Array.from({ length: 30 }, () => ({ x: 120 + rnd() * 1360, y: 430 + rnd() * 380, r: 2 + rnd() * 3, d: rnd() * 8, s: 6 + rnd() * 6 }));
  const crystals = Array.from({ length: 9 }, () => ({ x: 960 + rnd() * 300, y: 610 + rnd() * 60, h: 16 + rnd() * 26, d: rnd() * 5 }));
  return (
    <Frame label="Um vale à noite com criaturas luminosas flutuando perto de um lago e de uma tartaruga gigante com cristais">
      <defs>
        <linearGradient id="lm-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#060b09" />
          <stop offset="0.6" stopColor="#0d1913" />
          <stop offset="1" stopColor="#15261b" />
        </linearGradient>
        <radialGradient id="lm-glow">
          <stop offset="0" stopColor="#d8efa8" stopOpacity="0.9" />
          <stop offset="0.35" stopColor="#a9c77e" stopOpacity="0.35" />
          <stop offset="1" stopColor="#a9c77e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lm-lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d3326" />
          <stop offset="1" stopColor="#0a140f" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#lm-sky)" />
      <path d="M0 560 L60 520 L90 560 L140 480 L190 560 L250 500 L300 560 L1300 560 L1360 490 L1410 560 L1460 470 L1520 560 L1570 510 L1600 540 L1600 900 L0 900 Z" fill="#09120d" />
      <ellipse cx="760" cy="760" rx="620" ry="90" fill="url(#lm-lake)" />
      {/* O Ancestral */}
      <path d="M880 720 C900 560 1240 540 1290 700 C1320 712 1340 700 1360 690 C1380 700 1376 724 1350 730 L880 730 Z" fill="#0a120d" />
      {crystals.map((c, i) => (
        <polygon
          key={i}
          points={`${r1(c.x)},${r1(c.y)} ${r1(c.x + 7)},${r1(c.y - c.h)} ${r1(c.x + 14)},${r1(c.y)}`}
          fill="#a9c77e"
          opacity="0.5"
          className="sf-twinkle"
          style={delay(c.d)}
        />
      ))}
      <path d="M0 900 L0 520 C40 520 60 600 70 700 L90 900 Z M1600 900 L1600 480 C1560 500 1540 620 1530 720 L1510 900 Z" fill="#050906" />
      {motes.map((m, i) => (
        <g key={i} className="sf-float" style={{ ...delay(m.d), animationDuration: `${r1(m.s)}s` }}>
          <circle cx={r1(m.x)} cy={r1(m.y)} r={r1(m.r * 5)} fill="url(#lm-glow)" />
          <circle cx={r1(m.x)} cy={r1(m.y)} r={r1(m.r * 0.6)} fill="#eaf7c8" />
        </g>
      ))}
    </Frame>
  );
}

const BACKDROPS: Record<string, () => React.JSX.Element> = {
  nevoeiro: Nevoeiro,
  meridiana: Meridiana,
  pedralva: Pedralva,
  clara: Clara,
  lumens: Lumens,
};

export function Backdrop({ scenarioId, className = "" }: { scenarioId: string; className?: string }) {
  const Art = BACKDROPS[scenarioId];
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {Art ? <Art /> : <div className="absolute inset-0 bg-surface" />}
      {scenarioId === "clara" && <div className="sf-rain absolute inset-0" />}
    </div>
  );
}
