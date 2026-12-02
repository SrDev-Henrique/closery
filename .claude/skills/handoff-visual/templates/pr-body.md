## Resumo

Visual novo de **`<tela>`**, do lote **`<slug>`**, a partir do handoff do Claude Design (spec do lote
`docs/superpowers/specs/<data>-visual-<slug>-design.md`, plano do lote `docs/superpowers/plans/<data>-visual-<slug>.md`),
sobre a `main` em `<base>`. Num lote de uma tela só, `<tela>` e `<slug>` são o mesmo nome.

```text
<caminho>   # o que mudou ali, numa linha
```

## Decisões

- **`<decisão>`** (dono | controlador): `<o que e por quê>`.

## Desvios da spec

- `<desvio>`: `<por quê; onde está registrado>`.

## Pixel perfect

Contra o protótipo renderizado, com `pixelmatch` (threshold 0.1) e as máscaras do que depende do agora. O piso é o do
`templates/pixel-brief.md`: zero item de classe 1 aberto e resíduos de classe 2 declarados por região.

Maior par: `<estado, largura, tema>`, `<antes → depois>`.

| Par | 1440 | `<terceira>` | 390 |
|---|---:|---:|---:|
| `<estado>` | `<antes → depois>` | | |

Itens de classe 1 corrigidos: `<letra (a a f) · o que era · commit>`.

Resíduos de classe 2, por região:

- `<região>`: `<anti-aliasing | lucide | truncamento intencional | até 4 px isolado | gaveta em cinza>`.

## Plano de teste

- [x] `bun run check-types` e `bun run lint`
- [x] Vitest em partes: `<arquivos · testes>`
- [x] E2E parcial depois da fundação (C1): `bun run test:e2e e2e/hydration.spec.ts` (+ `e2e/prefetch.spec.ts` se há página
  ou espelho novo; `e2e/<tela>.spec.ts` só se já existir): `<N passed>`
- [x] E2E completo antes dos passes visuais (C2): `bun run test:e2e`: `<N passed>`
- [x] E2E do portão (tudo, como hoje): `bun run test:e2e`: `<N passed>`
- [x] `bun run build`
- [x] `bun run visual:names --range=main...HEAD`: 0
- [x] Legibilidade: `<telas e capturas>`, `<correções>`
- [ ] CI verde no PR

## Pendências

- Fechadas: `<Pnn>`. Com `Atualização`: `<Pnn>`. Novas: `<Pnn a Pmm>`.

## Merge

`<migração? ordem de deploy? o que o dono confere>`. O merge é do dono, com o CI verde.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
