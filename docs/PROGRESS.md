# Progresso

_Última atualização: 2026-12-12_

## Fases

| Fase | Estado |
|---|---|
| 0 — Inspeção, perguntas, plano aprovado | ✅ concluída |
| 1 — Scaffold, design tokens, início e cenários | ✅ concluída |
| 2 — Motor determinístico, escolhas, estado e finais | ✅ concluída |
| 3 — Interface de jogo, diário e saves | ✅ concluída |
| 4 — IA real | 🟡 parcial: contrato, validação, testes de falha do provedor, renderização de prompt e JSON Schema prontos. **Sem adaptador de provedor** (orçamento zero; aguarda decisão) |
| 5 — Testes, acessibilidade, responsividade, documentação | ✅ concluída (Lighthouse medido: ver LIGHTHOUSE.md) |
| 6 — Deploy | ✅ Vercel (produção), autorizado em 2026-12-12: https://sete-portas.vercel.app |

## Atualização — Lighthouse (2026-12-12)

- Medição inicial e pós-otimização em produção: ver [LIGHTHOUSE.md](LIGHTHOUSE.md). Desempenho 63–69 → 76–89; acessibilidade 96 → 100 em todas as páginas medidas.
- Otimizações (PR #2, D19): atmosferas como SVG estáticos, 3D sob demanda, content-visibility, contraste, correção do envio antes da hidratação.

## Atualização — nome e repositório (2026-12-12)

- Produto renomeado para **Sete Portas** (D18) e publicado na Vercel.
- Repositório público: https://github.com/ARIELLO24/sete-portas (branch `main`). Commits com o e-mail privado do GitHub (noreply), a pedido do responsável.
- Endereço oficial: https://sete-portas.vercel.app (projeto Vercel renomeado para `sete-portas`). O endereço antigo `storyforge-livid-zeta.vercel.app` continua respondendo.
- Branch `main` protegida (2026-12-12): só entra por pull request, com os dois jobs do CI aprovados e branch atualizada; vale também para administradores; histórico linear; sem force push nem exclusão. Mesclar com **rebase** (o squash pode assinar o commit com o e-mail principal da conta).
- CI no GitHub Actions (`.github/workflows/ci.yml`): lint, typecheck, testes unitários, build e E2E a cada push/PR. A Vercel publica em paralelo; o CI avisa (badge e e-mail do GitHub), mas não bloqueia o deploy.
- Deploy automático ativado (2026-12-12): cada push na `main` do GitHub publica em produção; outras branches geram prévias. O deploy manual (`npx vercel deploy --prod`) continua possível.

## Atualização — ação livre guiada e 3D (2026-12-12)

- Ação livre: `actionHints` no contrato (D16), painel com verbos, ideias e ajuda em `turn-controls.tsx`. Save v2 com migração.
- 3D: `src/components/three/` (modelos, canvas, wrapper com detecção de GPU), `src/features/home/hero-showcase.tsx` (D17).
- Verificações: lint ✅, typecheck ✅, `npm test` ✅ 103 testes, build ✅, Playwright ✅ 28 passaram / 2 pulados por projeto (workers limitados a 3 por causa do WebGL em CPU).
- Publicado em produção (autorizado em 2026-12-12): fluxo completo e 3D (`?3d`) verificados no endereço público, sem erros de console.

## Atualização — conteúdo e design (2026-12-12)

- Novos universos: `src/scenarios/clara.ts` e `src/scenarios/lumens.ts` (5 finais cada). Total: 5 universos, 23 finais.
- Novo design: `src/components/atmosphere/backdrop.tsx`, `src/features/home/hero-backdrops.tsx`, `src/features/game/components/chapter-card.tsx`; páginas de início, novo jogo, jogo e resumo redesenhadas.
- Verificações após a mudança: lint ✅, typecheck ✅, `npm test` ✅ 96 testes, build ✅, Playwright ✅ 22 passaram / 2 pulados por projeto. Capturas refeitas em `docs/screenshots` (inclui hero, cartela de capítulo e os novos universos), sem erros de console.
- Publicado em produção (autorizado em 2026-12-12): https://sete-portas.vercel.app — rotas dos novos universos respondem 200 e o fluxo completo roda sem erros de console.

## Verificações executadas (2026-12-12, Windows 11, Node 22.17.1)

| Verificação | Resultado |
|---|---|
| `npm run lint` | ✅ 0 problemas |
| `npm run typecheck` | ✅ sem erros |
| `npm test` | ✅ 8 arquivos, 86 testes (~100 s, dos quais ~50 s são a busca de finais) |
| `npm run build` | ✅ build de produção |
| `npx playwright test` | ✅ 18 passaram, 2 pulados por projeto (atalhos de teclado só no desktop; abas só no celular). Chromium desktop 1440×900 e Pixel 7 |
| Capturas reais 375/768/1440 | ✅ `docs/screenshots`, sem erros de console |

### O que os testes cobrem

- **Motor:** inventário (duplicatas, inexistentes, reobtenção), relações (precisa conhecer, limites ±5), pistas, objetivos encerrados, locais bloqueados, marcadores não declarados, imutabilidade da entrada, capítulo de 1 em 1, finais prematuros, ações após o fim.
- **Contrato:** respostas inválidas (quantidade de escolhas, IDs repetidos, tamanhos, evento desconhecido, delta exagerado), limites da ação livre e do nome.
- **Serviço:** save/load, idempotência, conflito de revisão, concorrência (duas ações simultâneas → uma aplicada), resposta inválida com retry limitado, timeout sem retry, erro do provedor, eventos proibidos descartados, isolamento de sessões, exclusão.
- **História longa:** 40 turnos por cenário com escolhas e ações livres (inclui injeção e HTML), invariantes a cada turno (sem contradição: pistas e decisões não regridem), orçamento do contexto, recarga idêntica.
- **Cenários:** integridade das referências; **todos os 23 finais alcançáveis** por busca exaustiva; cada ofício alcança ao menos um final.
- **Saves:** migração (válido, corrompido, versão futura, cadeia de migrações, migração ausente), IndexedDB (fake-indexeddb) e memória com controle de revisão.
- **E2E:** aventura completa até um final com ação livre e recarga no meio, ação livre equivalente a escolha, atalhos de teclado e foco, abas no celular, apagar partida, validação de nome, partida inexistente, movimento reduzido, ausência de rolagem horizontal em 320 px.

### Problemas encontrados e corrigidos durante a verificação

- Com `prefers-reduced-motion`, a cena nova ainda entrava com translação (o `MotionConfig` não bastou) → `useReducedMotion` explícito (pego pelo E2E).
- Busca de finais levava 518 s → memoização de `allowedFlags` e busca só sobre o estado canônico (~50 s).
- Bug do npm com binários opcionais do rolldown no Windows → reinstalação limpa (lockfile agora inclui todas as plataformas).
- Textos com gênero gramatical presumido do jogador → reescritos (D12).

## Pendências / próximos passos

1. **Decidir o provedor de IA e o orçamento** para a Fase 4: adaptador server-side, Route Handler de turno, estado no servidor ou assinado (D3), rate limit.
2. Medir Lighthouse (acessibilidade e desempenho) e registrar as condições.
3. Revisar a seção “Uso de IA e autoria” do README com a contribuição real do autor.
4. Deploy feito (Vercel, projeto `sete-portas`). Novos deploys: `npx vercel deploy --prod`. Fluxo completo verificado em produção com o script de capturas, sem erros de console.
5. Expansão (pós-validação): cenário personalizado, editor de cenários, contas e saves na nuvem.

## Arquivos relevantes

- Motor: `src/domain/engine.ts`, `src/domain/service.ts`, `src/domain/schemas.ts`, `src/domain/context.ts`
- Narrador demo: `src/narrative/mock/`
- Conteúdo: `src/scenarios/*.ts`
- Tela de jogo: `src/features/game/components/game-screen.tsx`
- Testes: `tests/unit/`, `tests/e2e/adventure.spec.ts`
