# Arquitetura

## Camadas

```mermaid
flowchart TB
  subgraph UI["UI — src/app, src/features, src/components (React / Next.js)"]
    Home[Início] --> New[Novo jogo]
    New --> Game[Tela de jogo]
    Game --> Summary[Resumo]
  end
  subgraph Domain["Domínio — src/domain (TypeScript puro, sem framework)"]
    Service[GameService<br/>lock por sessão · idempotência · timeout · retry limitado]
    Context[Contexto + memória<br/>compactação por orçamento]
    Engine[Motor<br/>applyTurn · validateEvent · finais]
    Schemas[Contratos Zod]
  end
  subgraph Ports["Portas"]
    NP[[NarrativeProvider]]
    SR[[SaveRepository]]
  end
  Mock[MockNarrativeProvider<br/>src/narrative/mock]
  FutureAI[Adaptador de IA real<br/>Fase 4 — planejado]
  IDB[IndexedDbSaveRepository]
  Mem[MemorySaveRepository]
  Scen[(Cenários<br/>src/scenarios)]

  Game -- "useGame()" --> Service
  Service --> Context --> NP
  Service --> Engine
  Service --> SR
  NP -.-> Mock
  NP -.-> FutureAI
  SR -.-> IDB
  SR -.-> Mem
  Engine --> Scen
  Mock --> Scen
```

- O **domínio** não importa React, Next nem APIs de navegador. Pode rodar no navegador (hoje), num Route Handler ou em testes.
- **UI** só conversa com o domínio via `GameService` (no hook `useGame`).
- **Cenários** são dados declarativos com condições serializáveis (sem funções), validados por `validateScenario`.

## Ciclo de um turno

```mermaid
sequenceDiagram
  participant UI
  participant S as GameService
  participant R as SaveRepository
  participant N as NarrativeProvider
  participant E as Motor
  UI->>S: playTurn({sessionId, actionId, expectedRevision, action})
  S->>S: valida requisição (Zod) e serializa por sessão
  S->>R: load(sessionId)
  alt actionId já processado
    S-->>UI: estado confirmado (replay, sem novo turno)
  else revisão diferente
    S-->>UI: conflict + estado atual
  end
  S->>E: assertActionAllowed (escolha oferecida? partida encerrada?)
  S->>N: generate(contexto) com timeout
  N-->>S: resposta não confiável
  S->>S: NarrativeResponseSchema.safeParse (até 2 tentativas se inválida)
  S->>E: applyTurn → eventos aceitos/rejeitados, capítulo, final
  S->>R: save(novoEstado, revisãoAnterior) — compare-and-swap
  S-->>UI: novo estado
```

Qualquer falha antes do `save` devolve o estado confirmado intacto.

## Contratos principais

### GameState (`src/domain/schemas.ts`)

`schemaVersion`, `sessionId`, `scenarioId`, `revision`, `turn`, `chapter`, `location`, `player {name, traitId}`, `inventory`, `obtainedItems`, `characters {met}`, `relationships (−5..5)`, `discoveredClues`, `flags`, `objectives (hidden|active|done|failed)`, `pendingChoices`, `journal`, `history (últimos 60)`, `memory {summary, facts}`, `ending`, `processedActions (últimos 20)`, `createdAt`, `updatedAt`.

### Resposta do narrador

`sceneTitle` (≤80), `narrative` (≤2500), `choices` (2–4, IDs únicos), `proposedEvents` (≤8), `memoryFacts` (≤5 × 200), `chapterHint?`, `endingProposal?`. Detalhes em [AI.md](AI.md).

### Eventos permitidos e regras do motor

| Evento | Rejeitado quando |
|---|---|
| `discover_clue` | pista inexistente, repetida ou sem pré-requisito |
| `add_item` | objeto inexistente, já no inventário ou já obtido antes |
| `remove_item` | objeto ausente |
| `meet_character` | personagem inexistente ou já conhecido |
| `update_relationship` | personagem inexistente ou ainda não conhecido; delta fora de ±2; valor limitado a ±5 |
| `advance_objective` | objetivo inexistente, já encerrado ou sem mudança |
| `change_location` | local inexistente, igual ao atual ou com acesso bloqueado (`requires`) |
| `set_flag` | marcador não declarado no cenário ou já definido |

Além disso: capítulo só avança de 1 em 1; final só é aceito com `turn ≥ minTurnsForEnding`, capítulo mínimo e condição do final verdadeira.

## Persistência

- `IndexedDbSaveRepository`: banco `storyforge` (nome interno mantido do nome provisório para não perder saves), store `saves`, chave `sessionId`. Gravação com verificação de revisão dentro da mesma transação.
- `MemorySaveRepository`: fallback quando o IndexedDB não existe (a UI avisa) e base dos testes.
- `migrateSave`: valida com Zod, aplica migrações `N → N+1` registradas em `MIGRATIONS`, rejeita versão futura ou dados corrompidos (o save é ignorado, nunca quebra a tela).
- Finais descobertos ficam em `localStorage` (`storyforge:v1:finais`), separados das partidas.

## Rotas

| Rota | Renderização |
|---|---|
| `/` | estática + ilhas cliente (partidas salvas, finais descobertos) |
| `/aventuras/[cenario]` | estática por cenário (`generateStaticParams`) |
| `/jogo/[sessao]` | casca estática; conteúdo no cliente (o save está no navegador) |
| `/jogo/[sessao]/resumo` | idem |
