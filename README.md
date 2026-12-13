# Sete Portas

[![CI](https://github.com/ARIELLO24/sete-portas/actions/workflows/ci.yml/badge.svg)](https://github.com/ARIELLO24/sete-portas/actions/workflows/ci.yml)

Aventuras interativas de ficção com escolhas que importam, memória do mundo e finais diferentes. Projeto de portfólio de *vibe coding*: o código foi escrito com assistência de IA (Claude Code) a partir de um harness de requisitos fornecido pelo autor, com revisão e testes automatizados descritos abaixo.

**Jogue agora:** https://sete-portas.vercel.app

> **Estado atual:** MVP em **modo demonstrativo**. O narrador combina trechos escritos à mão com regras determinísticas. **Não há IA generativa em execução**: nenhuma chave de API, nenhum custo, nenhum servidor de IA. A integração com IA real está planejada (Fase 4) e usará o mesmo contrato validado.

![Página inicial](docs/screenshots/hero-desktop.png)

![Tela de jogo no desktop](docs/screenshots/jogo-desktop.png)

## O que funciona hoje

| Recurso | Estado |
|---|---|
| Cinco universos originais (Porto Lume, Estação Meridiana, Pedralva, Sete Dias Sem Clara, A Migração dos Lumens) | ✅ implementado |
| Nome e ofício do personagem (o ofício muda caminhos e relações) | ✅ |
| Narrativa por turnos, 3 escolhas sugeridas + ação livre | ✅ ação livre interpretada por palavras-chave, com verbos prontos, ideias da cena e ajuda |
| Inventário, confiança de personagens, pistas, objetivos, diário | ✅ |
| Decisões irreversíveis e 4–5 finais por universo (23 no total) | ✅ todos verificados como alcançáveis |
| Visual cinematográfico: atmosfera ilustrada (SVG/CSS) por universo, cartelas de capítulo | ✅ sem imagens externas; animações desligadas com movimento reduzido |
| Objetos 3D interativos por universo (three.js) | ✅ modelados com primitivas; carregados sob demanda; desligados sem GPU (fica a ilustração) |
| Save automático local (IndexedDB) versionado, retomar e apagar | ✅ |
| Resumo da jornada, marcos e finais descobertos | ✅ |
| Interface responsiva, abas no celular, teclado, movimento reduzido | ✅ |
| Narrador com IA real | 🕓 planejado (contrato, validação e renderização de prompt já existem) |
| Contas, saves na nuvem, editor de cenários, cenário personalizado | 🕓 planejado |

## Como rodar

Requisitos: Node.js 20.9+ (testado com 22.17) e npm.

```bash
npm ci                # instala dependências exatas do lockfile
npm run dev           # http://localhost:3000
```

Nenhuma variável de ambiente é necessária. Veja `.env.example` para as reservadas à Fase 4.

### Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` / `npm start` | build de produção e servidor |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript estrito |
| `npm test` | testes unitários e de integração (Vitest) |
| `npm run test:e2e` | testes E2E (Playwright; faz build antes com `npm run build`) |
| `npm run check` | lint + typecheck + testes + build |
| `node scripts/capture-screens.mjs` | gera capturas reais em `docs/screenshots` (servidor rodando na porta 3100) |

**Deploy:** o repositório está conectado à Vercel; cada push na `main` publica em https://sete-portas.vercel.app.

**Fluxo de trabalho:** a branch `main` é protegida. Crie uma branch, abra um pull request e mescle (com rebase) depois que o CI passar; o merge publica o site.

**Integração contínua:** a cada push e pull request, o GitHub Actions (`.github/workflows/ci.yml`) roda lint, typecheck, testes unitários, build e os testes E2E (desktop e celular).

Para o E2E, instale o navegador uma vez com `npx playwright install chromium`.

**Problema conhecido do npm no Windows:** se o Vitest acusar `Cannot find native binding` (rolldown), apague `node_modules` e rode `npm ci` de novo (bug do npm com dependências opcionais, npm/cli#4828).

## Arquitetura em uma frase

Um **motor de regras puro** (TypeScript, sem React/Next) recebe a ação do jogador, pede ao **narrador** uma resposta estruturada, **valida com Zod**, aplica só os eventos permitidos e grava o resultado com **controle de revisão**. O narrador propõe; o motor decide.

Detalhes, diagramas e contratos em [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). Decisões e motivos em [`docs/DECISIONS.md`](docs/DECISIONS.md). Contrato do narrador e plano de IA em [`docs/AI.md`](docs/AI.md). Andamento e testes em [`docs/PROGRESS.md`](docs/PROGRESS.md).

```
src/
  domain/          motor puro: schemas, regras, contexto, serviço de turno
  narrative/mock/  narrador demonstrativo determinístico
  scenarios/       conteúdo dos cinco universos (dados declarativos)
  lib/storage/     saves: IndexedDB, memória e migrações
  server/ai/       preparação para IA real (renderização do prompt, JSON Schema)
  features/        telas: início, novo jogo, jogo, resumo
  components/      layout, atmosferas ilustradas e primitivos de UI
tests/unit         Vitest      tests/e2e   Playwright
```

## Como editar conteúdo

Cada universo é um arquivo em `src/scenarios/`. Locais, personagens, objetos, pistas, objetivos, decisões e finais são declarados como dados; os trechos jogáveis são *storylets* com condições declarativas (`{ clue: "x" }`, `{ trust: "vera", min: 2 }` etc.). Ao editar, rode `npm test`: o teste de cenários valida referências e limites e **verifica por busca exaustiva que todos os finais continuam alcançáveis**.

## Limitações conhecidas

- O narrador demonstrativo entende ações livres por palavras-chave: ações sem correspondência recebem uma resposta neutra, sem efeito. Ele não improvisa como uma IA generativa.
- Os saves ficam no navegador em que a partida foi criada; limpar os dados do site apaga as partidas.
- O 3D só aparece com aceleração de GPU; em máquinas sem GPU (ou navegadores de teste) fica apenas a ilustração 2D. Para forçar, use `?3d` na URL.
- Há uma latência simulada de ~0,3 s por turno para o estado “O narrador está escrevendo…” ser perceptível.
- Sem contas, nuvem ou compartilhamento (fora do escopo do MVP).
- Lighthouse em produção (2026-12-12): desempenho 86–89 no desktop e 76–77 no celular simulado; acessibilidade, boas práticas e SEO 100. Detalhes e condições em [`docs/LIGHTHOUSE.md`](docs/LIGHTHOUSE.md).

## Uso de IA e autoria

- **Requisitos e direção:** o autor escreveu o harness de requisitos (`CLAUDE.md`), que define a missão, a experiência do jogador, a arquitetura, o contrato da IA, o roadmap e os critérios de aceite, e dirigiu o projeto. Ele não escreveu o código linha a linha.
- **Implementação:** gerada com Claude Code seguindo o harness, em etapas, com checagens de lint, tipos, testes e build a cada etapa.
- **Histórias:** os cinco universos, personagens e textos são originais, escritos durante o desenvolvimento assistido por IA.
- **Verificação:** 103 testes unitários/integração e 28 E2E (desktop e celular) — ver `docs/PROGRESS.md` para o que foi executado e quando. O site está publicado em https://sete-portas.vercel.app, mas não há métricas de uso: ele não coleta analytics.
