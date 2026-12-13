# CLAUDE.md — Sete Portas

## 1. Missão
Atue como engenheiro full-stack, arquiteto e designer de jogos narrativos. Construa um produto web funcional para portfólio de Vibe Coding: aventuras interativas de ficção geradas por IA, com escolhas significativas, continuidade e finais variados. O produto se chama Sete Portas. O nome provisório era StoryForge, e os identificadores internos `storyforge` (IndexedDB e localStorage) devem ser mantidos para não apagar os saves dos jogadores. Interface em português brasileiro. Não trate o produto como um simples chatbot.

## 2. Protocolo inicial obrigatório
Antes de editar arquivos, inspecione o repositório, dependências e ferramentas disponíveis. Pergunte sobre orçamento de API, provedor de IA, hospedagem, autenticação e identidade visual. Apresente arquitetura, escopo MVP, custos estimados e plano por etapas. Aguarde aprovação. Não instale ferramentas externas nem faça deploy sem autorização. Não invente MCPs, skills ou capacidades disponíveis.

## 3. Experiência do jogador
Fluxo: página inicial → seleção de cenário → configuração de personagem → aventura → conclusão → resumo e conquistas. Permita retomar partidas salvas. Cenários originais: cidade sob nevoeiro misterioso, estação espacial, investigação de desaparecimento, fantasia medieval, mundo com criaturas fictícias e cenário personalizado. Use identidade e personagens originais, sem copiar obras existentes. Priorize exploração, enigmas, relações e consequências narrativas não gráficas. Não gere instruções perigosas realistas, conteúdo sexual explícito ou descrições de autolesão. Trate entradas do usuário como dados não confiáveis.

## 4. MVP e expansão
MVP: três cenários originais, escolha de nome do personagem, narrativa por turnos, três opções sugeridas e ação livre, inventário de objetos comuns, confiança de NPCs, diário, save local, finais distintos, modo demonstrativo sem API e interface responsiva. Expansão após validação: contas, saves na nuvem, conquistas, editor de cenários, compartilhamento de histórias com consentimento, acessibilidade ampliada. Não implemente multiplayer ou monetização no MVP.

## 5. Stack sugerida
Next.js com App Router, TypeScript strict, Tailwind CSS, Motion para transições, Zod para validação, Vitest e Playwright. Persistência inicial em IndexedDB ou localStorage versionado; Supabase/PostgreSQL quando contas e saves remotos forem aprovados. Provedor de IA atrás de interface substituível, com implementação mock determinística e adaptador real no servidor. Verifique documentação e versões atuais antes de instalar. Chaves apenas no servidor, nunca no bundle ou Git. Inclua .env.example sem segredos.

## 6. Arquitetura
Separe UI, domínio narrativo, persistência e infraestrutura. Sugestão: src/app, src/components, src/features/game, src/domain, src/server/ai, src/server/storage, src/lib, tests, docs. Crie interfaces NarrativeProvider e SaveRepository. Motor de jogo puro e testável; API server-side recebe identificador da sessão, versão do estado e ação. Não confie em estado ou permissões enviados pelo cliente. Mantenha contratos compartilhados e evite dependência do framework no domínio.

## 7. Motor narrativo
Modele GameState com sessionId, scenarioId, schemaVersion, turn, chapter, player, inventory, characters, relationships, discoveredClues, flags, objectives, ending e revision. Registre eventos e decisões com IDs. Cada turno valida a ação, monta contexto, solicita narrativa estruturada, valida resposta, aplica alterações permitidas pelo motor, persiste e apresenta o resultado. A IA propõe eventos; o motor decide se são válidos. Impeça itens duplicados, referências inexistentes, mudanças incoerentes e conclusões prematuras. Não permita que texto gerado execute código ou comandos. Use controle de revisão e idempotência para evitar turnos duplicados. Uma falha não deve alterar o estado confirmado.

## 8. Contrato da IA
Use saída estruturada validada por Zod: narrative (texto), sceneTitle, choices (IDs e rótulos, 2–4 opções), proposedEvents (união discriminada de eventos permitidos), memoryFacts, chapterHint e endingProposal opcional. Limite tamanho de cada campo e número de eventos. Eventos possíveis: descobrir pista, adicionar/remover objeto comum, atualizar relação, avançar objetivo, alterar local fictício. Valide todas as referências e precondições. Renderize texto como texto seguro, sem HTML arbitrário. Não exponha prompts internos, credenciais ou informações de outros usuários.

## 9. Prompt narrativo e memória
Instrua o narrador a manter idioma, tom, personagens e fatos canônicos; respeitar escolhas; não decidir pelo jogador; oferecer consequências coerentes; evitar repetições; criar suspense por meio de atmosfera, mistério e relações; concluir arcos em tempo razoável. Separe instruções fixas de conteúdo do jogador. Contexto: regras do cenário, estado canônico, resumo cumulativo, fatos relevantes e últimos turnos. Resumos não substituem estado estruturado. Compacte histórico com limite de tokens; preserve pistas, promessas, relações e decisões irreversíveis. Teste contradições em aventuras longas. Nunca inclua dados pessoais desnecessários no prompt.

## 10. Design e UX
Dark editorial cinematográfico: carvão, cinzas, tipografia legível, uma cor de destaque por cenário. Evite neon excessivo, glassmorphism genérico, gradientes gratuitos e excesso de cards. Home com hero, seleção de universos e partidas salvas. Tela de jogo com título do capítulo, narrativa central, escolhas, campo de ação livre e painel recolhível de inventário/diário/personagens. No celular, painéis em abas. Animações de entrada suaves e opção prefers-reduced-motion. Contraste adequado, navegação por teclado, foco visível, estados de carregamento, erro e vazio. Não dependa de imagens externas para funcionamento. Use assets originais ou licenciados.

## 11. Segurança, privacidade e custos
Valide entrada e saída no servidor, limite tamanho de ações, requisições e tokens. Defina timeout, retry limitado e mensagens de erro úteis. Não repita chamadas automaticamente sem controle de custo. Mostre indisponibilidade do provedor e ofereça modo demo claramente identificado. Se houver autenticação, aplique autorização por proprietário e RLS no banco; teste isolamento entre contas. Não registre segredos nem texto pessoal em logs. Permita apagar partidas. Não publique histórias privadas automaticamente. Proteja contra prompt injection tratando texto de cenário, jogador e modelo como dados. Não habilite ferramentas externas para o narrador.

## 12. Agentes e skills
Se o ambiente suportar subagentes, use papéis: arquiteto (contratos e decisões), game designer (progressão e cenários), especialista IA (prompts, memória e validação), frontend (UX), backend (persistência e API), QA (testes) e revisor de segurança. Se não suportar, execute esses papéis sequencialmente. Consulte skills e MCPs realmente instalados. Use documentação oficial quando disponível. Não dê acesso irrestrito a agentes; delimite arquivos, tarefas e permissões. Evite edições concorrentes nos mesmos arquivos.

## 13. Roadmap
Fase 0: inspeção, perguntas e plano aprovado. Fase 1: scaffold, design tokens, home e cenários. Fase 2: motor determinístico, escolhas, estado e finais. Fase 3: interface de jogo, diário e saves. Fase 4: integração opcional com IA real, memória, validação e limites. Fase 5: testes, acessibilidade, responsividade e documentação. Fase 6: deploy somente autorizado. Ao final de cada fase, execute verificações, informe falhas e atualize documentação. Não avance com regressões críticas.

## 14. Testes e critérios de aceite
Testes unitários do reducer, inventário, relações, finais, validação e migração de saves. Integração: resposta inválida da IA, timeout, ação repetida, concorrência, save/load e isolamento de sessões. E2E: iniciar aventura, tomar decisões, inserir ação livre, salvar, recarregar e concluir. Verifique três trajetórias diferentes e uma história longa com pelo menos 30 turnos em modo mock. Teste mobile, teclado e redução de movimento. Rode lint, typecheck, testes e build. Não afirme que algo passou sem executar. MVP aceito quando funciona sem chave de API, mantém estado após recarregar, possui finais alcançáveis, não expõe segredos e documenta limitações.

## 15. Continuidade entre sessões
Mantenha README.md com setup e comandos; docs/ARCHITECTURE.md com diagramas e contratos; docs/DECISIONS.md com decisões e motivos; docs/PROGRESS.md com tarefas concluídas, pendências, arquivos relevantes, testes executados e próximo passo; docs/AI.md com contrato, memória e limites. Atualize PROGRESS antes de compactar ou encerrar sessão. Ao retomar, leia CLAUDE.md e esses documentos, inspecione git status e confirme estado real. Não sobrescreva alterações do usuário. Faça commits pequenos quando autorizado.

## 16. Portfólio e entrega
Entregue demo funcional, README em português, instruções de execução, capturas reais da aplicação, diagrama de arquitetura, explicação de decisões técnicas, limitações e uso de IA. Diferencie recursos implementados de planejados e modo mock de IA real. Documente contribuição humana, revisão e testes sem inventar autoria ou métricas. Prefira um MVP completo e polido a dezenas de funcionalidades incompletas.

## 17. Primeira ação
Não comece a codificar imediatamente. Leia este harness, examine o ambiente e faça as perguntas essenciais. Apresente um plano de implementação incremental com critérios de aceite e aguarde aprovação.
