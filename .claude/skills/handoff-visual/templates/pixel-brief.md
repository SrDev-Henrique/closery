# Pixel perfect de `<tela>` do lote `<slug>` (`feat/visual-<slug>-<tela>`, <data>)

Você conduz o passe de pixel de uma tela do lote: compara o protótipo renderizado com o app, estado por estado, e corrige
o que difere, na ordem do piso (abaixo). A referência é o protótipo renderizado (`.git/sdd/visual-<slug>/ref/<tela>/`),
nunca as screenshots do handoff. Num lote de uma tela só, `<tela>` é o próprio `<slug>`.

## Ambiente (um servidor e um navegador por vez)

1. Portas livres: `netstat -ano | grep -E ':(3202|54332)\s' | grep LISTEN` (de pé com o banco visual, o script avisa e
   segue).
2. Banco visual, em segundo plano: `bun run visual:db`.
3. App de produção, em segundo plano: `bun run visual:app` (env.sh, relógio visual, build e `next start -H localhost -p 3202`)
   (para iterar numa correção, `bun run visual:app dev`; os números finais são do build). O `-H localhost` deixa o app
   fora da rede local; o relógio visual (`scripts/visual/clock.cjs`) é o que faz app, seed e páginas concordarem na data.
4. Mundo e pessoas, só na primeira vez (o banco visual fica em disco e é compartilhado entre as branches):
   `bun run visual:seed base` e `bun run visual:people`; depois, `bun run visual:seed avatars`. O estado de cada par o
   `visual:pairs` (e o `measure`, o `probe` e o `interact`) semeia sozinho.
5. Cópias do protótipo: `bun run visual:proto --config=visual-<slug>/proto.config.mjs` (sem sobra da lista).

## Pares

- A configuração da tela é `scripts/visual/screens/<tela>.mjs`: estados (semente, setor, pessoa, tema, caminho,
  larguras, cópia, passos), `patch` e `masks` do que depende do agora, regiões. Ela já nasce com o `css` (as simulações
  de medida) e com as máscaras do shell: se faltar um deles, é defeito da tarefa que a promoveu, e você o registra no
  `pixel-<tela>.md`; não é achado do meio do pixel. Antes de medir, confira que cada máscara cobre só o shell (sidebar,
  cabeçalho global, imagens): nenhuma região da tela (rail, cartões, listas) pode ficar escondida. Máscara que esconde
  conteúdo da tela é item de classe 1 (b) e vai para o `pixel-<tela>.md`.
- Antes de mexer: `bun run visual:pairs --screen=<tela> --out=visual-<slug>/<tela> --sufixo=-antes`.
- Cada estado × 1440×900 e 390×844 × escuro e claro, mais:
  - a terceira largura, entre os cortes de área útil da tela (`<largura>`), só nos estados cujo layout muda no corte;
  - a tela com a sidebar recolhida, em um estado;
  - os estados de interação e de falha, com os passos (`click`, `hover`, `focus`, `tab`, `drag`, `failRequests`…) dos
    dois lados.
- Diferença a investigar: `node scripts/visual/measure.mjs --screen=<tela> --state=<estado> --width=<L> --out=visual-<slug>/<tela>`
  (caixa, tipografia, cor, raio e padding pelo texto), `node scripts/visual/sbs.mjs` (protótipo, app e diferença
  empilhados com zoom), `node scripts/visual/crop.mjs` e `node scripts/visual/probe.mjs --out=visual-<slug>/<tela>`
  (uma expressão nas duas páginas; `--app-only` dispensa o `--out`).
- As correções saem como `fix(visual): …`, uma por causa, com o teste que prova o efeito (`code-standards.md §7`).
  Divergência que pede escolha (ícone, texto, comportamento) vai ao dono; texto diferente entre os lados é defeito da
  cópia ou do seed.
- Regressão: mexeu numa peça comum já medida? Rerode os pares da tela piloto do lote e de qualquer tela já mergeada que
  use a peça (ex.: `--screen=inicio`).

## Piso

O piso substitui a meta de um percentual por par. Ele diz o que se corrige sempre, o que se declara e quando o pixel
fecha.

### Classe 1: corrige sempre

- (a) Ordem, estrutura ou hierarquia diferente.
- (b) Elemento, estado, ícone ou texto que falta, sobra ou difere (inclusive ícone de traço, tamanho ou cor diferente do
  protótipo).
- (c) Texto que quebra ou trunca em outro ponto.
- (d) Bloco com altura, largura ou posição diferente em mais de 4 px. Também uma diferença menor que se acumula e
  empurra o resto (a soma passa de 4 px).
- (e) Cor, tom ou token que se vê diferente (fundo, texto, borda, sombra presente ou ausente), e raio ou borda trocados.
- (f) Contraste, foco, alvo de 44 px abaixo de 860 px, rolagem horizontal.

### Classe 2: resíduo declarado

- O que entra:
  - diferença de até 4 px numa medida isolada, sem efeito acumulado e sem mudar a quebra;
  - anti-aliasing do texto;
  - a versão do lucide (o desenho do glifo; a espessura do traço, o tamanho e a cor que o protótipo define não entram);
  - truncamento intencional;
  - a gaveta em escala de cinza.
- Cada resíduo é uma linha no `pixel-<tela>.md`, **por região**, com a causa.
- Classe 2 não abre rodada de correção.

### Teto

Um par acima de 0,5% só fecha com as regiões que explicam a diferença listadas, como classe 2 ou como decisão do dono.
O pixel fecha com zero item de classe 1 aberto.

### Rodadas

- Os pares da tela rodam uma vez antes de mexer (`--sufixo=-antes`, acima).
- As correções saem **por área** (uma região da tela, ex.: cabeçalho, lista, rodapé):
  - uma rodada de correção por área;
  - depois dela, rerode só os pares que mostram a área;
  - a área fecha quando a nova medida não acha item de classe 1.
- Uma rodada final de todos os pares da tela registra o depois.

### Armadilhas de 1 a 4 px: as primeiras suspeitas

Antes de medir à mão, confira estas, que respondem pela maior parte das diferenças pequenas:

- `leading-*` escrito antes do `text-*` na mesma string (o twMerge o descarta: o `leading` vai depois);
- falta de `leading-[normal]` onde o protótipo não declara `line-height`;
- padding duplicado (do pai e do filho);
- pílula com borda transparente (a borda ocupa espaço que o protótipo não tem);
- `line-height` herdado de um ancestral.

## Saída

`.git/sdd/visual-<slug>/pixel-<tela>.md`:

| Par | Largura | Tema | Antes | Depois | Altura (app / protótipo) | O que sobra e por quê |
|---|---:|---|---:|---:|---|---|

Mais, em seções:

- **Classe 1:** cada item corrigido, com a letra (a a f) e o commit; nenhum aberto.
- **Classe 2:** os resíduos, uma linha por região, com a causa.
- **Decisões pedidas ao dono.**
- O que faltava na configuração da tela, se faltou algo (defeito da tarefa que a promoveu).

Os servidores se derrubam pelo PID no fim. A resposta final é curta: o maior par, quantos itens de classe 1 e commits, e
as decisões pendentes.
