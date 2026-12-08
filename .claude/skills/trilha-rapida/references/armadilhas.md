# Armadilhas que já custaram tempo, e o conserto de cada uma

## Máquina (Windows, pouca memória)

| Sintoma | Causa | Conserto |
|---|---|---|
| `bun run lint` do checkout principal quebra com "biome.json aninhado" | worktree criada em `.claude/worktrees/` | worktree fora do projeto (`../closery-<slug>`) |
| Remover a worktree apagou o `node_modules` principal (risco) | `rm -rf` ou `git worktree remove` seguindo a junção | primeiro `cmd /c rmdir <worktree>\node_modules` (tira só a junção), depois `git worktree remove` |
| `bun run visual:app` falha no PowerShell com "command not found: sh" | o script chama `sh` | `& 'C:\Program Files\Git\usr\bin\bash.exe' -lc 'bun run visual:app'` |
| Mensagem de commit ou arquivo com acento chega quebrado | heredoc do Git Bash | ferramenta Write no arquivo e `git commit -F <arquivo>` |
| Build ou E2E morre sem motivo claro, ou a máquina trava | memória livre baixa (de 0,4 a 3 GB) | um pesado por vez; conferir a memória antes; derrubar servidores pelo PID no fim |
| Build falha no `TypeScript` apontando uma rota que não existe mais (ex.: `/api/avatar/v1`) | `.next/dev/types` velho, de um `next dev` antigo | apagar só `.next/dev/types` (cache fora do git) e buildar de novo |
| Build na worktree fora do projeto reclama da raiz | o Turbopack infere a raiz pela pasta | ajuste temporário no `next.config.ts`, que **sai antes do commit**; o controlador confere com `gh pr diff --name-only` |
| Duas sessões brigam pelo app visual | portas fixas (3202 app, 3203 Tweaks, 54332 banco) | conferir com `netstat -ano`; nunca derrubar o processo de outra sessão; esperar |

## CI e GitHub

| Sintoma | Causa | Conserto |
|---|---|---|
| E2E cai antes de qualquer teste: `RuntimeError: access to a null reference` no `[banco]` | o PGlite (WebAssembly) quebrando no CI | rodar de novo só o job que falhou (`gh run rerun <id> --failed`), depois que a execução inteira terminar |
| `src/components/ui/select.test.tsx` falha no caso do anel de foco | teste instável sob carga | rodar de novo uma vez; se repetir, consertar o teste num PR à parte |
| PR empilhado fechou sozinho, sem merge | a base era a branch de outro PR, apagada no merge dele | PR sempre com base `main` |
| Push direto na `main` recusado | a `main` está protegida | PR com o CI verde |
| Dois PRs com o mesmo `P<N>` | sessões paralelas usando o mesmo "Próximo id livre" | reservar um bloco de ids por sessão no brief |

## Ambiente visual

- **O relógio é inventado:** o app visual roda com o relógio visual (`VISUAL_NOW`, por exemplo 27/11/2026 18:00). A
  data e a hora diferentes da real são do teste, não defeito.
- **Migração nova no banco visual:** o banco visual só migra ao subir. Para levar a migração, derrube o `bun run
  visual:db` que **a sua sessão** subiu e suba de novo. O processo de outra sessão só se derruba com o "sim" do dono.
- **Teste no celular, na rede local:** é temporário e nunca vai para commit. A sessão principal sobe o app em `::` com
  o `BETTER_AUTH_URL` do IP da rede e libera esse endereço no Tweaks. No fim, desfaz tudo.
