import { expect, test, type Page } from "@playwright/test";
import { nevoeiro } from "../../src/scenarios/nevoeiro";

/** Caminho real até o final "A névoa recua" (encontrado pela busca dos testes unitários). */
const PATH_TO_RECUA = [
  "cais_praca",
  "praca_relogio",
  "praca_moradora",
  "praca_arraes",
  "praca_arquivo",
  "arquivo_vera",
  "arquivo_registros",
  "arquivo_porao",
  "arquivo_praca",
  "praca_pensao",
  "pensao_celeste",
  "pensao_praca",
  "praca_cais",
  "cais_farol",
  "farol_subir",
  "topo_acender",
];

const label = (id: string) => nevoeiro.storylets.find((s) => s.id === id)!.label;
const titleOf = (id: string) => nevoeiro.storylets.find((s) => s.id === id)!.title;

/** Espera a cartela de capítulo (se houver) sumir. */
async function waitChapterCard(page: Page) {
  await expect(page.getByRole("status").filter({ hasText: /^Capítulo/ })).toHaveCount(0, { timeout: 8000 });
}

async function startAdventure(page: Page, name = "Iara") {
  await page.goto("/");
  await page.getByRole("link", { name: "O Nevoeiro de Porto Lume" }).click();
  await page.getByLabel("Nome").fill(name);
  await page.getByLabel(/Jornalismo/).check();
  await page.getByRole("button", { name: "Começar aventura" }).click();
  await expect(page).toHaveURL(/\/jogo\/[a-z0-9-]+$/);
  await expect(page.getByRole("heading", { level: 2, name: "A última balsa" })).toBeVisible();
  await waitChapterCard(page);
}

async function choose(page: Page, id: string) {
  await page.getByRole("button", { name: label(id) }).click();
  await expect(page.getByRole("heading", { level: 2, name: titleOf(id) }).last()).toBeVisible();
  await expect(page.getByText("O narrador está escrevendo…")).toHaveCount(0);
  await waitChapterCard(page);
}

test("aventura completa: escolhas, ação livre, salvar, recarregar e concluir", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await startAdventure(page);

  // Ação livre que não corresponde a nada: resposta neutra, sem quebrar o caminho.
  await page.getByLabel("Descreva a sua própria ação").fill("assobiar uma canção antiga");
  await page.getByRole("button", { name: "Agir" }).click();
  await expect(page.getByText("assobiar uma canção antiga").last()).toBeVisible();
  await expect(page.getByText("O narrador está escrevendo…")).toHaveCount(0);

  for (const id of PATH_TO_RECUA.slice(0, 7)) await choose(page, id);

  // Recarregar mantém o estado.
  const turnLabel = await page.locator("header").getByText(/Capítulo \d/).textContent();
  await page.reload();
  await expect(page.getByRole("heading", { level: 2, name: titleOf("arquivo_registros") })).toBeVisible();
  await waitChapterCard(page);
  await expect(page.locator("header").getByText(/Capítulo \d/)).toHaveText(turnLabel!);

  for (const id of PATH_TO_RECUA.slice(7)) await choose(page, id);

  await expect(page.getByRole("heading", { name: "A névoa recua, o segredo fica" })).toBeVisible();
  await expect(page.getByLabel("Descreva a sua própria ação")).toHaveCount(0);

  await page.getByRole("link", { name: "Ver resumo da jornada" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "A névoa recua, o segredo fica" })).toBeVisible();
  await expect(page.getByText(/1 de 4 descobertos/)).toBeVisible();
  await expect(page.getByRole("region", { name: /Decisões que marcaram/ }).getByText("Reacendeu o farol")).toBeVisible();

  await page.goto("/");
  await expect(page.getByText("concluída: A névoa recua, o segredo fica")).toBeVisible();
  await expect(page.getByText("1/4 finais descobertos")).toBeVisible();

  expect(errors).toEqual([]);
});

test("ação livre equivalente a uma escolha aplica a mesma consequência", async ({ page }) => {
  await startAdventure(page);
  await choose(page, "cais_praca");
  await page.getByLabel("Descreva a sua própria ação").fill("Examino os ponteiros do relógio");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 2, name: "4h12" })).toBeVisible();
});

test("teclado: atalhos numéricos e foco visível", async ({ page, isMobile }) => {
  test.skip(isMobile, "atalhos de teclado são para desktop");
  await startAdventure(page);
  await page.locator("body").click({ position: { x: 5, y: 300 } });
  await page.keyboard.press("2"); // segunda opção: falar com o barqueiro
  await expect(page.getByRole("heading", { level: 2, name: "O barqueiro" })).toBeVisible();
  // O foco vai para o título da nova cena (leitores de tela anunciam a mudança).
  await expect(page.getByRole("heading", { level: 2, name: "O barqueiro" })).toBeFocused();
  await page.keyboard.press("Tab");
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
  expect(outline).not.toBe("none");
});

test("celular: painéis em abas", async ({ page, isMobile }) => {
  test.skip(!isMobile, "apenas celular");
  await startAdventure(page);
  const tabs = page.getByRole("navigation", { name: "Seções da aventura" });
  await tabs.getByRole("button", { name: "Objetos" }).click();
  await expect(page.getByText("Lanterna de mão")).toBeVisible();
  await expect(page.getByRole("button", { name: label("cais_teo") })).toBeHidden();
  await tabs.getByRole("button", { name: "História" }).click();
  await expect(page.getByRole("button", { name: label("cais_teo") })).toBeVisible();
});

test("apagar partida pela página inicial", async ({ page }) => {
  await startAdventure(page, "Caio");
  await page.goto("/#partidas");
  await page.getByRole("button", { name: "Apagar a partida de Caio" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Apagar partida" }).click();
  await expect(page.getByText("Nenhuma partida salva ainda.")).toBeVisible();
});

test("validação do nome e partida inexistente", async ({ page }) => {
  await page.goto("/aventuras/meridiana");
  await page.getByLabel("Nome").fill("<script>");
  await page.getByRole("button", { name: "Começar aventura" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Use apenas letras" })).toBeVisible();

  await page.goto("/jogo/sessao-que-nao-existe");
  await expect(page.getByRole("heading", { name: "Esta história se perdeu na névoa." })).toBeVisible();
});

test("movimento reduzido: a aventura funciona sem animações", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await startAdventure(page);
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  await page.getByRole("button", { name: label("cais_teo") }).click();
  // Sem deslocamento: a nova cena aparece no lugar, sem animação de translação.
  const transform = await page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { level: 2, name: "O barqueiro" }) })
    .evaluate((el) => getComputedStyle(el).transform);
  expect(["none", "matrix(1, 0, 0, 1, 0, 0)"]).toContain(transform);
  await context.close();
});

for (const path of ["/", "/aventuras/pedralva", "/jogo/inexistente-0001"]) {
  test(`sem rolagem horizontal em 320px: ${path}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 320, height: 700 } });
    const page = await context.newPage();
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await context.close();
  });
}

for (const [title, firstScene] of [
  ["Sete Dias Sem Clara", "O estúdio vazio"],
  ["A Migração dos Lumens", "A caravana parada"],
] as const) {
  test(`novo universo jogável: ${title}`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: title }).click();
    await page.getByLabel("Nome").fill("Rui");
    await page.getByRole("button", { name: "Começar aventura" }).click();
    await expect(page.getByRole("heading", { level: 2, name: firstScene })).toBeVisible();
    await waitChapterCard(page);
    await page.getByRole("list").getByRole("button").first().click();
    await expect(page.locator("header").getByText(/Turno 1/)).toBeAttached();
  });
}

test("ação livre: ideias da cena preenchem o campo e funcionam", async ({ page }) => {
  await startAdventure(page);
  const ideas = page.getByRole("button", { name: /^Escrever: / });
  await expect(ideas.first()).toBeVisible();
  const idea = (await ideas.first().textContent())!.replace("Escrever: ", "").trim();
  await ideas.first().click();
  const input = page.getByLabel("Descreva a sua própria ação");
  await expect(input).toHaveValue(idea);
  await expect(input).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("header").getByText(/Turno 1/)).toBeAttached();
  await expect(input).toHaveValue("");
  await waitChapterCard(page);

  await page.getByRole("button", { name: "Como funciona?" }).click();
  await expect(page.getByText("um verbo + algo da cena")).toBeVisible();
  await page.getByRole("button", { name: "Falar com…" }).click();
  await expect(input).toHaveValue("Falar com ");
});

test("sem GPU, a página não renderiza 3D (fica a ilustração)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("img", { name: /farol de Porto Lume/ })).toBeAttached();
  await page.waitForTimeout(1500);
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("artefato 3D carrega na página inicial sem erros", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/?3d");
  await expect(page.locator("canvas").first()).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Mostrar O Sino de Pedralva" }).click();
  await expect(page.getByRole("img", { name: /sino de Pedralva/ })).toBeAttached();
  expect(errors).toEqual([]);
});
