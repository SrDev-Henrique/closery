# Modelo do brief da sessão de trabalho

A sessão nova só sabe o que estiver aqui. O `prompt` diz **o quê**; o `background` diz **como** e **em que condições**.
Preencha os `<...>` e apague o que não vale.

## `prompt`

```text
Implemente <o quê>, num PR com base em `<branch-padrão>`, a partir da branch atual `<branch>`.

Referência: <telas ou módulos parecidos que já existem; arquivo de design só como guia de layout>.

O que entra:
1. <item, com o comportamento esperado>
2. <item>

Decisões do usuário (com as palavras dele): "<citação>". <o que cada decisão implica>.

Fica de fora (vira pendência): <itens>.

Pronto quando: o PR estiver aberto com o CI verde e o link entregue ao usuário <e o que mais for específico>.
```

## `background`

```text
Economize tokens: leia só o necessário, use subagentes no modelo mais barato que dê conta e nada de orquestração
grande. Processo: plano curto; subagentes na medida da tarefa; uma revisão única; tipos, lint, testes das pastas
tocadas e o E2E dos fluxos afetados. A suíte completa fica com o CI.

Testes por camada: <o que esta tarefa precisa provar no servidor, como a permissão negada e os limites>; componente só
de comportamento; E2E com o fluxo principal e uma permissão negada.

Regras do projeto que importam aqui: <de AGENTS.md ou CLAUDE.md: tokens de design, migrações, privacidade,
documentos>.

Ambiente: <worktree e o que já está preparado nela (dependências por link, .env copiado sem imprimir); portas e
memória; outra sessão em paralelo, se houver, e o que ela toca>.
```

## Decisões no brief

Bom: `O usuário aprovou: "Aprovo as cinco". (1) a combinação é única, com índice no banco; (2) quem já tem conta ganha
uma combinação gerada; ...`

Ruim: `Siga o que foi combinado.` A sessão nova não viu a conversa.
