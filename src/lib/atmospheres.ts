/**
 * Atmosferas ilustradas de cada universo como SVG estático (texto).
 *
 * São servidas como arquivos (/atmosferas/<id>.svg) e usadas em <img>:
 * ficam fora da árvore do React (sem hidratação), o navegador guarda em
 * cache entre páginas e a variante sem animação atende quem prefere
 * movimento reduzido.
 */

export const ATMOSPHERE_IDS = ["nevoeiro", "meridiana", "pedralva", "clara", "lumens"] as const;
export type AtmosphereId = (typeof ATMOSPHERE_IDS)[number];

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

const KEYFRAMES: Record<string, string> = {
  beam: "@keyframes beam{from{transform:rotate(-14deg)}to{transform:rotate(16deg)}}.beam{animation:beam 9s ease-in-out infinite alternate}",
  pulse: "@keyframes pulse{0%,100%{opacity:.75}50%{opacity:1}}.pulse{animation:pulse 4s ease-in-out infinite}",
  drift:
    "@keyframes drift{from{transform:translateX(-90px)}to{transform:translateX(90px)}}.drift{animation:drift 26s ease-in-out infinite alternate}.drift-slow{animation:drift 40s ease-in-out infinite alternate-reverse}",
  twinkle: "@keyframes twinkle{0%,100%{opacity:.2}50%{opacity:.95}}.twinkle{animation:twinkle 5s ease-in-out infinite}",
  bands: "@keyframes bands{from{transform:translateX(-40px)}to{transform:translateX(40px)}}.bands{animation:bands 60s linear infinite alternate}",
  orbit:
    "@keyframes orbit{from{transform:translate(-30px,10px) rotate(-6deg)}to{transform:translate(40px,-14px) rotate(5deg)}}.orbit{animation:orbit 30s ease-in-out infinite alternate}",
  rise: "@keyframes rise{0%{transform:translateY(0);opacity:0}15%{opacity:.9}100%{transform:translate(40px,-320px);opacity:0}}.rise{opacity:0;animation:rise 9s linear infinite}",
  flicker: "@keyframes flicker{0%,100%{opacity:.55}48%{opacity:.1}52%{opacity:.55}80%{opacity:.2}}.flicker{animation:flicker 7s steps(1) infinite}",
  float: "@keyframes float{from{transform:translate(0,0);opacity:.55}to{transform:translate(18px,-28px);opacity:1}}.float{animation:float 8s ease-in-out infinite alternate}",
};

interface Ctx {
  animated: boolean;
}

/** Classe e estilo de animação; vazios na variante estática. */
function anim(ctx: Ctx, name: string, delay?: number, duration?: number): string {
  if (!ctx.animated) return "";
  const style = [
    delay !== undefined ? `animation-delay:${r1(delay)}s` : "",
    duration !== undefined ? `animation-duration:${r1(duration)}s` : "",
  ]
    .filter(Boolean)
    .join(";");
  return ` class="${name}"${style ? ` style="${style}"` : ""}`;
}

const origin = (x: number, y: number) => `transform-origin:${x}px ${y}px;transform-box:view-box`;

function wrap(body: string, ctx: Ctx, keyframes: string[]): string {
  const style = ctx.animated ? `<style>${keyframes.map((k) => KEYFRAMES[k]).join("")}</style>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${style}${body}</svg>`;
}

/* ------------------------------------------------------------------ */

function nevoeiro(ctx: Ctx): string {
  const rnd = seeded(11);
  const lights = Array.from({ length: 14 }, () => ({ x: 80 + rnd() * 860, y: 610 + rnd() * 30, o: 0.25 + rnd() * 0.5 }));
  const body = `
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0e11"/><stop offset="0.55" stop-color="#171a1d"/><stop offset="0.72" stop-color="#3a2d1d"/><stop offset="0.8" stop-color="#14130f"/></linearGradient>
<linearGradient id="beam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#f2c98a" stop-opacity="0.55"/><stop offset="1" stop-color="#f2c98a" stop-opacity="0"/></linearGradient>
<radialGradient id="fog"><stop offset="0" stop-color="#cfd3d6" stop-opacity="0.16"/><stop offset="1" stop-color="#cfd3d6" stop-opacity="0"/></radialGradient>
<radialGradient id="lamp"><stop offset="0" stop-color="#ffe2a8" stop-opacity="0.9"/><stop offset="1" stop-color="#d4a35a" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1600" height="900" fill="url(#sky)"/>
<g${ctx.animated ? ` class="beam" style="${origin(1330, 368)}"` : ` transform="rotate(4 1330 368)"`}><polygon points="1330,368 -200,180 -200,520" fill="url(#beam)" opacity="0.32"/></g>
<rect y="640" width="1600" height="260" fill="#0a0c0e"/>
${lights.map((l) => `<circle cx="${r1(l.x)}" cy="${r1(l.y)}" r="1.6" fill="#e9b872" opacity="${r1(l.o)}"/>`).join("")}
<path d="M1020 650 C1120 590 1230 528 1600 500 L1600 900 L1020 900 Z" fill="#07080a"/>
<polygon points="1312,522 1348,522 1342,382 1318,382" fill="#0b0c0e"/>
<rect x="1313" y="360" width="34" height="22" fill="#0b0c0e"/>
<polygon points="1308,360 1352,360 1330,342" fill="#0b0c0e"/>
<circle cx="1330" cy="370" r="46" fill="url(#lamp)"${anim(ctx, "pulse")}/>
<circle cx="1330" cy="370" r="5" fill="#ffe2a8"/>
<g${anim(ctx, "drift")}><ellipse cx="500" cy="600" rx="760" ry="120" fill="url(#fog)"/><ellipse cx="1300" cy="700" rx="700" ry="130" fill="url(#fog)"/></g>
<g${anim(ctx, "drift-slow")}><ellipse cx="900" cy="760" rx="900" ry="150" fill="url(#fog)"/><ellipse cx="200" cy="820" rx="600" ry="120" fill="url(#fog)"/></g>`;
  return wrap(body, ctx, ["beam", "pulse", "drift"]);
}

function meridiana(ctx: Ctx): string {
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
  const body = `
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04060a"/><stop offset="1" stop-color="#0a1018"/></linearGradient>
<linearGradient id="bands" x1="0" y1="0" x2="0.25" y2="1">${bands.map((c, i) => `<stop offset="${r1(i / (bands.length - 1))}" stop-color="${c}"/>`).join("")}</linearGradient>
<radialGradient id="shade" cx="0.32" cy="0.28" r="0.8"><stop offset="0.35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.85"/></radialGradient>
<clipPath id="planet"><circle cx="1260" cy="1000" r="640"/></clipPath>
</defs>
<rect width="1600" height="900" fill="url(#sky)"/>
${stars
  .map(
    (s) =>
      `<circle cx="${r1(s.x)}" cy="${r1(s.y)}" r="${r1(s.r)}" fill="#e4ecf6" opacity="${r1(s.o)}"${s.t ? anim(ctx, "twinkle", s.d) : ""}/>`,
  )
  .join("")}
<g clip-path="url(#planet)"><g${anim(ctx, "bands")}><rect x="560" y="340" width="1500" height="1400" fill="url(#bands)"/></g><circle cx="1260" cy="1000" r="640" fill="url(#shade)"/></g>
<circle cx="1260" cy="1000" r="640" fill="none" stroke="#6fb7b0" stroke-opacity="0.35" stroke-width="2"/>
<g${ctx.animated ? ` class="orbit" style="${origin(420, 300)}"` : ""}>
<ellipse cx="420" cy="300" rx="64" ry="16" fill="none" stroke="#9fb6c0" stroke-opacity="0.55" stroke-width="3"/>
<rect x="412" y="270" width="16" height="60" rx="3" fill="#9fb6c0" opacity="0.6"/>
<rect x="360" y="296" width="120" height="6" fill="#9fb6c0" opacity="0.35"/>
<circle cx="420" cy="300" r="2.5" fill="#bfeee8"${anim(ctx, "pulse")}/>
</g>`;
  return wrap(body, ctx, ["twinkle", "bands", "orbit", "pulse"]);
}

function pedralva(ctx: Ctx): string {
  const rnd = seeded(37);
  const embers = Array.from({ length: 26 }, () => ({ x: 200 + rnd() * 1200, y: 720 + rnd() * 160, r: 1 + rnd() * 2, d: rnd() * 9, s: 7 + rnd() * 6 }));
  const stars = Array.from({ length: 40 }, () => ({ x: rnd() * 1600, y: rnd() * 380, o: 0.15 + rnd() * 0.45 }));
  const body = `
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f0a09"/><stop offset="0.5" stop-color="#24140f"/><stop offset="0.78" stop-color="#6a3624"/><stop offset="1" stop-color="#2a1610"/></linearGradient></defs>
<rect width="1600" height="900" fill="url(#sky)"/>
${stars.map((s) => `<circle cx="${r1(s.x)}" cy="${r1(s.y)}" r="1" fill="#f1d9c4" opacity="${r1(s.o)}"/>`).join("")}
<path d="M0 560 L160 470 L290 520 L470 400 L620 500 L780 430 L930 520 L1110 390 L1290 500 L1440 430 L1600 490 L1600 900 L0 900 Z" fill="#3a2119" opacity="0.75"/>
<path d="M0 640 L210 560 L380 610 L560 530 L760 620 L960 560 L1150 630 L1350 560 L1600 620 L1600 900 L0 900 Z" fill="#1e120d"/>
<path d="M0 760 C220 700 420 690 640 720 C800 640 920 600 1040 640 C1220 700 1420 720 1600 700 L1600 900 L0 900 Z" fill="#0e0907"/>
<g fill="#0e0907"><rect x="880" y="590" width="40" height="40"/><polygon points="876,592 900,572 924,592"/><rect x="1060" y="600" width="46" height="44"/><polygon points="1056,602 1083,580 1110,602"/><rect x="944" y="488" width="44" height="150"/><polygon points="938,490 966,440 994,490"/></g>
<rect x="956" y="506" width="20" height="30" rx="10" fill="#6a3624" opacity="0.8"/>
${
  ctx.animated
    ? embers.map((e) => `<circle cx="${r1(e.x)}" cy="${r1(e.y)}" r="${r1(e.r)}" fill="#e8a46e"${anim(ctx, "rise", e.d, e.s)}/>`).join("")
    : embers
        .slice(0, 10)
        .map((e) => `<circle cx="${r1(e.x)}" cy="${r1(e.y - 120)}" r="${r1(e.r)}" fill="#e8a46e" opacity="0.6"/>`)
        .join("")
}`;
  return wrap(body, ctx, ["rise"]);
}

function clara(ctx: Ctx): string {
  const rnd = seeded(53);
  const parts: string[] = [];
  let x = -20;
  let i = 0;
  while (x < 1620) {
    const w = 90 + rnd() * 110;
    const h = 260 + rnd() * 420;
    parts.push(`<rect x="${r1(x)}" y="${r1(900 - h)}" width="${r1(w)}" height="${r1(h)}" fill="${i % 2 ? "#06080b" : "#080a0e"}"/>`);
    for (let wy = 900 - h + 24; wy < 860; wy += 30) {
      for (let wx = x + 14; wx < x + w - 18; wx += 22) {
        const lit = rnd() < 0.18;
        const flicker = lit && rnd() < 0.15;
        const d = rnd() * 8;
        if (lit) {
          parts.push(
            `<rect x="${r1(wx)}" y="${r1(wy)}" width="9" height="13" fill="#e6c88c" opacity="0.55"${flicker ? anim(ctx, "flicker", d) : ""}/>`,
          );
        }
      }
    }
    x += w + 6;
    i++;
  }
  const body = `
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#090c11"/><stop offset="0.7" stop-color="#141c28"/><stop offset="1" stop-color="#1b2533"/></linearGradient>
<radialGradient id="lamp"><stop offset="0" stop-color="#f3dba2" stop-opacity="0.5"/><stop offset="1" stop-color="#f3dba2" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1600" height="900" fill="url(#sky)"/>
${parts.join("")}
<rect x="296" y="560" width="6" height="340" fill="#040507"/><rect x="282" y="552" width="34" height="10" fill="#040507"/>
<circle cx="299" cy="575" r="150" fill="url(#lamp)"/><circle cx="299" cy="566" r="5" fill="#f7e3b0"/>`;
  return wrap(body, ctx, ["flicker"]);
}

function lumens(ctx: Ctx): string {
  const rnd = seeded(71);
  const motes = Array.from({ length: 30 }, () => ({ x: 120 + rnd() * 1360, y: 430 + rnd() * 380, r: 2 + rnd() * 3, d: rnd() * 8, s: 6 + rnd() * 6 }));
  const crystals = Array.from({ length: 9 }, () => ({ x: 960 + rnd() * 300, y: 610 + rnd() * 60, h: 16 + rnd() * 26, d: rnd() * 5 }));
  const body = `
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060b09"/><stop offset="0.6" stop-color="#0d1913"/><stop offset="1" stop-color="#15261b"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#d8efa8" stop-opacity="0.9"/><stop offset="0.35" stop-color="#a9c77e" stop-opacity="0.35"/><stop offset="1" stop-color="#a9c77e" stop-opacity="0"/></radialGradient>
<linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d3326"/><stop offset="1" stop-color="#0a140f"/></linearGradient>
</defs>
<rect width="1600" height="900" fill="url(#sky)"/>
<path d="M0 560 L60 520 L90 560 L140 480 L190 560 L250 500 L300 560 L1300 560 L1360 490 L1410 560 L1460 470 L1520 560 L1570 510 L1600 540 L1600 900 L0 900 Z" fill="#09120d"/>
<ellipse cx="760" cy="760" rx="620" ry="90" fill="url(#lake)"/>
<path d="M880 720 C900 560 1240 540 1290 700 C1320 712 1340 700 1360 690 C1380 700 1376 724 1350 730 L880 730 Z" fill="#0a120d"/>
${crystals
  .map(
    (c) =>
      `<polygon points="${r1(c.x)},${r1(c.y)} ${r1(c.x + 7)},${r1(c.y - c.h)} ${r1(c.x + 14)},${r1(c.y)}" fill="#a9c77e" opacity="0.5"${anim(ctx, "twinkle", c.d)}/>`,
  )
  .join("")}
<path d="M0 900 L0 520 C40 520 60 600 70 700 L90 900 Z M1600 900 L1600 480 C1560 500 1540 620 1530 720 L1510 900 Z" fill="#050906"/>
${motes
  .map(
    (m) =>
      `<g${anim(ctx, "float", m.d, m.s)}><circle cx="${r1(m.x)}" cy="${r1(m.y)}" r="${r1(m.r * 5)}" fill="url(#glow)"/><circle cx="${r1(m.x)}" cy="${r1(m.y)}" r="${r1(m.r * 0.6)}" fill="#eaf7c8"/></g>`,
  )
  .join("")}`;
  return wrap(body, ctx, ["twinkle", "float"]);
}

const RENDERERS: Record<AtmosphereId, (ctx: Ctx) => string> = { nevoeiro, meridiana, pedralva, clara, lumens };

export function isAtmosphereId(id: string): id is AtmosphereId {
  return (ATMOSPHERE_IDS as readonly string[]).includes(id);
}

export function renderAtmosphere(id: AtmosphereId, animated: boolean): string {
  return RENDERERS[id]({ animated }).replace(/\n/g, "");
}
