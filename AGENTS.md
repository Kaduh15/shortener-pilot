# AGENTS.md — Shortener Pilot

Regras operacionais do time. Valem para todos os agentes e pessoas que trabalham neste repositório.

## Fluxo de trabalho

- Board: **Shortener Pilot - Kanban** (projeto 2). Colunas: Backlog, Design / UX, Ready, In Progress, In QA, Tech Review, Final Review, Blocked / Escalated, Done.
- **Toda mudança de etapa exige duas ações:** trocar a label `status:*` **e** mover o card para a coluna correspondente do Project.
- Depois de mover, conferir com `gh project item-list` e informar a coluna final.
- Branch: `feature/<numero-da-issue>-slug`, criada a partir de `dev`.
- PR: sempre com base em `dev`. **Nunca abrir PR para `main`.**
- Commits: Conventional Commits com título e corpo curtos.
- Merge: exclusivo do Humano. Agentes não executam `gh pr merge`.

## Comunicação e anti-loop

- Cada Issue tem **um único comentário canônico por entrega**. Não repetir a mesma spec, pergunta ou resposta.
- Antes de repetir uma ação, verificar o resultado da anterior. Se uma ferramenta falhar, no máximo **1 retentativa** com diagnóstico.
- Perguntar ao Stakeholder apenas em bloqueio real: uma vez, com opções claras. Nunca abrir nova thread para a mesma dúvida.
- Spec visual: `docs/design-system.md`. Alterações entram por PR para `dev`.
- Se um agente entrar em repetição, o Tech Lead interrompe o fluxo, consolida a entrega e redefine o dono do card.

## Papéis e transições

| Etapa | Dono | Próximo passo |
|---|---|---|
| Backlog | PO | Tech Lead quebra em Issues técnicas |
| Design / UX | Designer | Spec em `docs/design-system.md`, depois `status:ready` + Ready |
| Ready | Dev Front / Dev Back | Puxar, `status:in-progress` + In Progress |
| In Progress | Dev | Abrir PR para `dev`, `status:qa` + In QA |
| In QA | QA | Aprovar para Tech Review ou devolver |
| Tech Review | Tech Lead | Aprovar para Final Review ou devolver |
| Final Review | Humano | Revisar e dar merge |
| Blocked / Escalated | Humano | Decidir o destino |
