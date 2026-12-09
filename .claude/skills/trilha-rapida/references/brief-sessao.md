# Modelo do brief da sessão de trabalho

A sessão nova só sabe o que estiver aqui. Preencha os `<...>`, apague o que não vale e mantenha o texto curto: o
`prompt` diz **o quê** e o `background` diz **como** e **em que condições**.

## `prompt` (a tarefa)

```text
Implemente <o quê>, num PR com base na `main`, a partir da branch atual `<branch>`.

Referência: <handoff em C:\Users\<usuário>\Downloads\<pasta>, só como guia de layout | as telas <X> e <Y> já feitas>.

O que entra:
1. <item, com o comportamento esperado>
2. <item>

Decisões do dono (com as palavras dele): "<citação>". <o que cada decisão implica>.

Fica de fora (vira pendência): <itens>.

Pronto quando: o PR estiver aberto com o CI verde e o link entregue ao dono <e o que mais for específico: estados no
Tweaks, Atualização na P<N>, etc.>.
```

## `background` (as condições)

```text
O Closery está em produção, e há também a demo pública com `CLOSERY_DEMO=1`. A `main` é protegida: só entra por PR com
o CI verde. A cota do dono é limitada: siga a skill `/trilha-rapida`, use subagentes em Sonnet, nada de workflow grande
e leia só o necessário.

Processo: plano curto no ledger `.git/sdd/<slug>/progress.md`; subagentes Sonnet por área sem arquivo em comum; uma
revisão única; `check-types`, `lint`, Vitest das pastas tocadas, E2E dos specs afetados e `visual:audit` nas telas
tocadas. O E2E completo fica com o CI. Testes por camada: <o que esta tarefa precisa provar no servidor, como a
permissão negada e os limites>.

Documentos: `ui-registry.md`, uma linha no `progress-tracker.md` e pendências no `.context/pendencias.md` a partir do
próximo id livre da `main` <só com sessão em paralelo: use de P<N> a P<M>, porque a outra sessão usa os seguintes>.
<Só se a tarefa cria tela ou estado novo: estados no Tweaks (vazio e cheio).> <Se muda comportamento: as três perguntas
do modo demo da skill.>

Ambiente:
- Esta worktree está fora do projeto de propósito.
- O `node_modules` é uma junção para o do checkout principal, e a Satoshi já está aqui.
- Para o `build`, copie o `.env.local` do checkout principal sem imprimir o conteúdo.
- Se o build reclamar da raiz do projeto por causa da worktree, o ajuste no `next.config.ts` é temporário e sai antes
  do commit.
- Confira a memória e as portas antes de build, E2E ou navegador (o E2E usa 3200 e 54329; o ambiente visual, 3202,
  3203 e 54332) e rode um de cada vez.
- <outra sessão em paralelo: qual, em que pasta, o que ela toca.>
```

## Exemplo de decisões no brief

Bom: `O dono aprovou: "Aprovo as cinco". (1) a combinação de rosto e fundo é única, com índice no banco; (2) quem já
tem conta ganha uma combinação gerada; ...`

Ruim: `Siga o que foi combinado.` A sessão nova não viu a conversa.
