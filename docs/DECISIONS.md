# Decisões

Registro das decisões técnicas e de produto, com o motivo. Mais recentes no fim.

## D1 — Escopo do MVP só com narrador demonstrativo (2026-12-12)
**Decisão:** sem IA real, orçamento de API zero, sem login, hospedagem alvo Vercel (deploy só com autorização).
**Motivo:** respostas do responsável na Fase 0. O MVP precisa funcionar sem chave e sem custo.

## D2 — Cenários: nevoeiro, estação espacial, fantasia medieval
**Motivo:** escolhidos pelo responsável entre os recomendados; tons bem diferentes entre si (mistério atmosférico, ficção científica contemplativa, intriga política).

## D3 — Motor e narrador rodam no navegador no MVP
**Decisão:** o `GameService` roda no cliente, com saves em IndexedDB. Não há Route Handler de turno.
**Motivo:** sem IA real não há segredo para proteger no servidor, e os saves são locais por decisão de escopo. Um servidor validando estado que ele não guarda não acrescentaria segurança.
**Consequência / Fase 4:** o domínio é independente de framework; o mesmo `GameService` poderá rodar num Route Handler. Para não confiar em estado vindo do cliente, a opção preferida é guardar o estado no servidor (ou assinar o estado com HMAC se os saves continuarem locais). Decisão a tomar junto com a escolha do provedor.

## D4 — Narrador demonstrativo baseado em storylets
**Decisão:** conteúdo autoral em pequenos trechos com condições declarativas (pistas, objetos, confiança, marcadores, capítulo, turno). Sugestões = até 2 cenas + 1 deslocamento, priorizando locais com novidade.
**Motivo:** determinístico e testável, permite ação livre por palavras-chave e produz exatamente o mesmo contrato que uma IA real produziria, exercitando toda a validação do motor.

## D5 — Condições como dados, não funções
**Motivo:** serializáveis, validáveis (`validateScenario`) e prontas para um futuro editor de cenários.

## D6 — O narrador propõe, o motor decide
**Decisão:** toda resposta é validada com Zod e cada evento individualmente contra o estado e o cenário. Eventos inválidos são descartados e registrados em `rejected`; o restante do turno segue.
**Motivo:** requisito do harness. Mesmo um narrador confiável hoje (mock) será substituído por um não confiável (IA).

## D7 — Idempotência e concorrência
**Decisão:** cada ação tem `actionId`; ações já processadas devolvem o estado confirmado. Turnos da mesma sessão são serializados por lock e a gravação usa *compare-and-swap* na revisão.
**Motivo:** evita turnos duplicados por duplo clique, reenvio após erro ou duas abas.

## D8 — Retry limitado
**Decisão:** resposta inválida → no máximo 2 tentativas no total. Timeout ou erro de rede → nenhuma repetição automática; a UI oferece “Tentar novamente”, que reenvia o mesmo `actionId`.
**Motivo:** controle de custo quando houver IA paga.

## D9 — Resumo cumulativo derivado do estado
**Decisão:** `memory.summary` é gerado pelo motor a partir do estado estruturado (capítulo, local, pistas, decisões, relações, inventário). Fatos de memória do narrador são complementares, deduplicados e limitados.
**Motivo:** “resumos não substituem estado estruturado”: pistas e decisões nunca dependem de texto gerado.

## D10 — Next.js 16 com Cache Components
**Decisão:** manter `cacheComponents` (padrão do create-next-app atual). Páginas de jogo são cascas estáticas com `<Suspense>`; conteúdo é carregado no cliente.

## D11 — Tipografia e identidade
**Decisão:** Literata (narrativa e títulos), Geist (interface), Geist Mono (metadados), servidas pelo `next/font` (auto-hospedadas no build). Paleta carvão com uma cor de destaque por cenário (âmbar, verde-água, terracota). Sem imagens externas.

## D12 — Linguagem neutra em gênero para o jogador
**Decisão:** textos tratam o jogador por “você” e evitam adjetivos flexionados (o nome escolhido não define gênero). Rótulos de confiança usam substantivos (“Desconfiança”, “Simpatia”).

## D13 — Busca exaustiva de finais nos testes
**Decisão:** um teste faz busca em largura sobre as escolhas sugeridas e exige que todos os finais sejam alcançáveis, sem conclusão antes do mínimo de turnos; o caminho encontrado é reexecutado no motor completo.
**Motivo:** editar conteúdo narrativo quebra caminhos com facilidade; o teste pega isso. Custo: ~50 s no conjunto de testes.

## D14 — Dois universos novos (2026-12-12)
**Decisão:** “Sete Dias Sem Clara” (investigação de desaparecimento, noir anos 1960) e “A Migração dos Lumens” (vale com criaturas fictícias). Completam os cenários listados no harness, exceto o personalizado.
**Motivo:** pedido do responsável (“mais conteúdo”), escolhendo novos universos em vez de aprofundar os existentes. Nenhuma mudança no motor foi necessária: os testes parametrizados cobriram os novos cenários automaticamente (integridade, alcance de todos os finais, 40 turnos).

## D15 — Direção visual cinematográfica (2026-12-12)
**Decisão:** cada universo ganha uma atmosfera ilustrada só com SVG e CSS (farol com facho, gigante gasoso, montanhas com brasas, cidade sob chuva, vale com luzes flutuantes). Hero em tela cheia alternando os universos, universos em faixas largas, cartela de capítulo ao começar e ao mudar de capítulo, transição com desfoque entre cenas. Títulos em Cormorant Garamond; narrativa continua em Literata.
**Motivo:** escolha do responsável entre três direções. SVG/CSS mantém a regra de não depender de imagens externas e permite pausar tudo com `prefers-reduced-motion` (cartela fica estática e mais curta; hero não alterna).

## D16 — Ação livre guiada (2026-12-12)
**Decisão:** o contrato do narrador ganhou `actionHints` (até 4 ideias de ação para a cena). O narrador demonstrativo sugere o que existe na cena mas não está entre as escolhas numeradas. A interface mostra verbos prontos, as ideias (que preenchem o campo sem enviar) e uma explicação “Como funciona?”.
**Motivo:** a ação livre era a parte mais fraca sem IA; o jogador não sabia o que o interpretador entendia. Um teste garante que toda ideia exibida é entendida.
**Consequência:** o GameState passou para a versão 2, com migração v1 → v2 (`actionHints: []`); saves antigos continuam funcionando.

## D17 — Objetos 3D com three.js (2026-12-12)
**Decisão:** `three` + `@react-three/fiber`, um artefato por universo modelado só com primitivas (farol, gigante gasoso, sino, câmera, Ancestral), no hero, na tela de criação e no final. Carregado com `next/dynamic` (chunk separado de ~244 KB gzip), pausado fora da tela e sem animação automática com movimento reduzido.
**Restrição:** não renderiza quando o navegador usa WebGL por software (SwiftShader/llvmpipe) — nos testes isso deixava a página lenta a ponto de atrasar a navegação. `?3d` força o 3D (usado nos testes e capturas).

## D18 — Nome do produto: Sete Portas (2026-12-12)
**Decisão:** o nome provisório “StoryForge” foi substituído por “Sete Portas”, escolhido pelo responsável entre as sugestões. A home apresenta os universos como “portas” (cinco abertas).
**Mantido de propósito:** identificadores internos `storyforge` (banco IndexedDB) e `storyforge:v1:finais` (localStorage). Trocá-los apagaria, na prática, as partidas e finais já salvos pelos jogadores; não aparecem para o visitante. O projeto e o endereço na Vercel também ainda usam o nome antigo.

## D19 — Desempenho: ilustrações como arquivos e 3D sob demanda (2026-12-12)
**Contexto:** Lighthouse em produção deu desempenho 63–69 com até 5,2 s de bloqueio da thread principal (celular simulado) e acessibilidade 96 (contraste).
**Decisões:**
- As atmosferas viraram SVG estáticos servidos em `/atmosferas/<id>.svg` (gerados no build a partir de `src/lib/atmospheres.ts`) e usados em `<img>`, com variante `-estatica.svg` via `<picture>` para movimento reduzido. Tirou ~1.000 elementos SVG da árvore do React: HTML da home de 223 KB para 50 KB e payload RSC de 108 KB para 28 KB.
- three.js só carrega após a primeira interação (ou 6 s ociosos) e não carrega em aparelhos modestos (memória < 4 GB, menos de 4 núcleos ou economia de dados). `?3d` continua forçando.
- Faixas de universos com `content-visibility: auto` (não são estilizadas/pintadas fora da tela).
- Chuva animada com `transform` em vez de `background-position` (composta na GPU) e laço sem salto.
- Cinza fraco `#77756e` → `#8a8880` (contraste 4,19 → 5,44).
- Ilustrações visíveis na abertura carregam com prioridade (evita piorar o LCP).
- Botão “Começar aventura” desabilitado até a hidratação: antes, um clique cedo demais enviava o formulário nativo e recarregava a página (achado por teste E2E intermitente).
