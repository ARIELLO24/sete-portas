// Captura telas reais da aplicação (servidor precisa estar rodando).
// Uso: node scripts/capture-screens.mjs [baseURL] [pasta]
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const base = process.argv[2] ?? "http://localhost:3100";
const out = process.argv[3] ?? "docs/screenshots";
await mkdir(out, { recursive: true });

const viewports = [
  { name: "mobile", width: 375, height: 812 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
];

const browser = await chromium.launch();
const errors = [];

for (const vp of viewports) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, locale: "pt-BR" });
  const page = await context.newPage();
  page.on("console", (msg) => msg.type() === "error" && errors.push(`[${vp.name}] ${msg.text()}`));
  page.on("pageerror", (err) => errors.push(`[${vp.name}] ${err.message}`));

  await page.goto(base);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/hero-${vp.name}.png` });
  // Rola a página para renderizar seções com content-visibility e carregar imagens preguiçosas.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/home-${vp.name}.png`, fullPage: true });

  await page.goto(`${base}/aventuras/nevoeiro`);
  await page.getByLabel("Nome").fill("Iara");
  await page.getByLabel(/Jornalismo/).check();
  await page.screenshot({ path: `${out}/novo-${vp.name}.png`, fullPage: true });
  await page.getByRole("button", { name: "Começar aventura" }).click();
  await page.waitForURL(/\/jogo\//);
  await page.getByRole("heading", { level: 2, name: "A última balsa" }).waitFor();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/capitulo-${vp.name}.png` });
  await page.getByRole("status").filter({ hasText: /^Capítulo/ }).waitFor({ state: "detached", timeout: 8000 });

  const choose = async (label) => {
    await page.getByRole("button", { name: label }).click();
    await page.getByText("O narrador está escrevendo…").waitFor({ state: "detached" });
  };
  await choose(/Falar com o barqueiro/);
  await choose(/Subir a ladeira/);
  await page.getByLabel("Descreva a sua própria ação").fill("examinar os ponteiros do relógio");
  await page.getByRole("button", { name: "Agir" }).click();
  await page.getByText("O narrador está escrevendo…").waitFor({ state: "detached" });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/jogo-${vp.name}.png`, fullPage: false });

  if (vp.width < 1024) {
    await page.getByRole("navigation", { name: "Seções da aventura" }).getByRole("button", { name: "Pistas" }).click();
    await page.screenshot({ path: `${out}/painel-${vp.name}.png`, fullPage: false });
  }
  await context.close();
}

await browser.close();
if (errors.length) {
  console.error("Erros no console:\n" + errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Capturas salvas em ${out}`);
}
