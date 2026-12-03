# Visual dos cadastros do admin: Destinos, Setores, Turnos, Itens, Equipe e Administração (spec de design)

Data: 2026-12-02 · Branch da piloto: `feat/visual-cadastros-destinos` (base `bf18639`, merge do PR #23) · Lote `cadastros`
(roteiro §2.5, fila 3) · três handoffs do designer, fora do git, em `.git/sdd/visual-cadastros/`: `handoff-cadastros/` (Setores,
Turnos, Itens e Destinos, um README só), `handoff-equipe/` e `handoff-administracao/`. Processo: `/handoff-visual`, Etapa 2.
Um PR por tela, na ordem `destinos` (piloto), `setores`, `turnos`, `itens`, `equipe`, `administracao`. Pendências que o lote
mexe: **P82** (parte do admin), **P88** (fecha), **P23**, **P24**, **P25**, **P32**, **P85**, **P86**, **P96**, **P129** (só
`Atualização`) e as novas **P137** a **P140** (§3.3).

> **Atualização (2026-12-03): trilha de restyle do MVP.** O dono redirecionou o lote em 2026-12-02: esta spec é só **guia de layout**. A fundação nova (F1 a F18: `Dialog size`, `alert-dialog`, scrim próprio, `SheetHandle`, `DayBar`), as decisões D4 a D12, os pares de pixel (§10) e o plano grande não valem; vale a funcionalidade de hoje, e o que ficou de fora está na P143. Ver `architecture.md §10` ("Trilha de restyle do MVP").

A base é o código da `main` em `bf18639`, conferido em `.git/sdd/visual-cadastros/mapa-atual.md` e em
`.git/sdd/roadmap/map-cadastros.md` (Etapa 0.5). Onde o mapa e o código divergem, vale o código (§14). Os números de pixel vêm
das cópias renderizadas do protótipo (170 referências em `.git/sdd/visual-cadastros/ref/<tela>/<estado>-<tema>-<largura>.png`),
das medidas da Etapa 0.6 (`medidas.md` e `medidas/<tela>/*.txt`), da tabela hex para token (`tokens-tabela.md`) e do contraste
(`contraste.md`). Nenhum nome real, foto ou texto operacional do handoff entra aqui: o mundo da spec é o inventado (§10.1).

## 1. Objetivo

Levar as seis telas de cadastro do admin do layout antigo (`AdminPageHeader`, `AdminListRow`, `EditDialog` em contorno, formulário
inline no topo, `SectorSwitcher`) ao desenho novo, nas duas peles, sem mudar a regra de negócio que o dono não decidiu mudar:

- **Cabeçalho:** voltar "Administração" em pílula de 40, `h1` 72/60/44, descrição e o botão "Novo {…}" de 52 alinhado embaixo;
- **Lista:** cartão de raio 30 com linhas, **inativos** na lista (Destinos) ou em seção própria (Setores, Turnos, Itens), cartão de
  setor com bloco colorido, linha do dia com barra e sobreposição hachurada, tabela de itens com ordem e ↑↓, tabela de pessoas e grade
  de convites, hub com cinco cartões;
- **Modal** no lugar do formulário inline (540 centrado no desktop, folha presa embaixo com alça no celular) e **confirmação
  `alertdialog`** antes de desativar e antes de descartar o que foi digitado;
- **Dialog global** com a medida do README (D5, D11) e um véu próprio a .55 (D10); afeta os consumidores do `Dialog` já entregues (§10.4);
- **P82 (parte do admin) e P88**: o admin sai do layout antigo; a cor do setor aparece na lista.

**Regra de ouro** (`AGENTS.md`): nada aqui toca o caminho de quem passa ou recebe o turno. O que pesa é a ordem dos itens e dos turnos
(`sort_order` alimenta a passagem): o ↑↓ continua a um toque e passa a trocar só entre os ativos (D4), para nunca haver um clique sem
efeito. "Desativar" ganha uma confirmação e fechar um modal com texto digitado também (um toque a mais, de propósito: `ui-rules §2.7` e o
README); "Reativar" e fechar um modal intocado continuam diretos.

**O protótipo renderizado manda no valor fino; o token do projeto manda na cor.** Onde o README e o render divergem, vale o render, e a
divergência entra no `pixel-<tela>.md` (exemplos já medidos no §2.5).

## 2. Decisões

### 2.1 Do dono (`.git/sdd/visual-cadastros/decisions.md`, 2026-12-02; D9 a D12 na revisão da spec)

| # | Decisão | Consequência nesta spec |
|---|---|---|
| D1 | Esconder a "Atividade recente" (não construir `admin_event`) | A Administração sai só com hero e cartões. Nada de migração `0006` nem de gravar evento nas 19 actions. A atividade vira a **P137** (G, PR próprio depois). O pixel da Administração compara contra uma cópia do protótipo sem a seção (§10.2) |
| D2 | P23 (editar o nome) fica pendente | "Editar pessoa" só com Papel e Setor; "{nome} · {e-mail}" é só o subtítulo. Sem `renamePerson` e sem action nova: `actionsAuth` e `actionsInventory` não mudam. A P23 ganha `Atualização` |
| D3 | Manter o ↑↓ dos Turnos | `MoveButtons` em `ShiftRowActions`, como nos Itens (círculo de 36, 44 no celular, desabilitado no primeiro e no último). Vira a **P138** (perguntar ao designer onde ele quer o ↑↓ na linha). O pixel declara a região |
| D4 | Reordenar só entre os ativos | `moveItem` e `moveShift` trocam com o vizinho **ativo**; os inativos mantêm a **posição relativa**; `canMoveUp/Down` pelos ativos (algoritmo no §5.1). Mudança de regra: tarefa de Contrato com teste de servidor RED (item com um inativo ao lado) antes da tela; `moveShift` no PR 3 e `moveItem` no PR 4 |
| D5 | Dialog global "tudo do README": 540, 460, padding 28, alça no celular (o scrim é a D10, as larguras a D11) | **Contraria SF-E15 da F** (480, padding 24, sem alça). O `Dialog` muda na piloto (§4.2 F2 a F4); "todos os diálogos" inclui `NewRequestDialog`, `CancelRequestDialog`, `DeleteCommentButton` e o "Descartar a correção?" da Passagem de turno. O de hoje tem 480 e é a medida do protótipo da F: os pares dela passam a registrar o desvio D5 no `pixel.md`, sem corrigir de volta (§10.4) |
| D6 | "Convite gerado" e "Link de nova senha" fecham, mas pedem confirmação | Esc, clique fora, X e "Gerar outro convite" abrem "Descartar o link?" (`alertdialog` de 460, "Voltar" e "Descartar") enquanto o link não foi copiado nem compartilhado; depois disso fecham direto (§6.5, §7). Diálogo sobre diálogo: tarefa de Contrato com E2E |
| D7 | Barras do dia no claro mantidas; texto dos inativos da Equipe corrigido | (i) A barra do dia fica como o desenho, `aria-hidden` (repete o horário e a duração em texto); 1,36 a 1,79:1 no claro, abaixo de 3:1: desvio declarado, **P139**. (ii) Nome, e-mail e o meta (chip do papel e setor) de uma pessoa inativa usam `muted-foreground` (4,84 a 6,02:1), sem opacidade; só o avatar fica em cinza a 50% |
| D8 | As 8 recomendações técnicas do mapa | A tabela do §2.2 |
| D9 | Esc e clique fora nos modais de cadastro "Novo" e "Editar" (`CadastroDialog`, F12) | Fecham direto se o formulário está intocado; com texto digitado ou campo mudado abrem "Descartar o que você digitou?" (`alertdialog` `confirm` de 460, "Voltar" e "Descartar", `ConfirmDialog` em modo controlado). Vale para os modais de Turnos (horários), Itens e Equipe (nome de referência) e para o X; as fases de link seguem a D6. Cumpre `ui-rules §2.7` |
| D10 | Scrim | `--color-scrim` fica .45 (`FilterSheet`, `RequestSheet` e o drawer da sidebar não mudam). Token novo só do `Dialog`, `--color-scrim-dialog` a .55, que a folha de baixo do `Dialog` no celular também usa. Os pares de sheet e drawer não rodam de novo por causa do véu |
| D11 | Larguras do modal pelo render | `size` do `Dialog`: `narrow` 500 (Destinos), `form` 540, `wide` 560 (Turnos) e `confirm` 460 (o README diz 540 para todos; o render mede os quatro) |
| D12 | Contraste e 16 px | O thumb do `Segmented` no claro (cerca de 1,23:1 sobre o trilho `--accent`, família da P85) fica como o desenho: a opção marcada também muda de tinta e a ajuda embaixo muda (§2.4). O campo readonly do link usa 16 px, não os 14 do README (`ui-rules §2.3`; desvio de 2 px) |

### 2.2 As oito técnicas aceitas (D8)

| Q | Decisão | Onde pesa |
|---|---|---|
| Q1 | O `admin_event`, quando voltar (P137), nasce **sem `orgId`**: o projeto é de uma organização só | só P137 |
| Q3 | **Paginação fica** (`AGENTS.md`): ativos em 50 por página (`Pagination` compacta de hoje); inativos em seção própria com parâmetro de página próprio (`inativos`, como a Equipe já faz com `convites`), em Setores, Turnos e Itens; o controle só aparece com mais de uma página. Destinos e Equipe têm lista única (README) | §5.1 |
| Q7 | `<select>` **nativo**, restilizado a 52 (o seletor do aparelho é o certo no celular) | F7 |
| Q8 | **`alert-dialog` do Base UI** na piloto (skill instalada e `library-docs.md` primeiro; hoje ele está como "fora"); o `ConfirmDialog` passa a `role="alertdialog"`, foco inicial no botão seguro, clique fora não fecha sem decisão | F4 |
| Q9 | Abas de setor: **`nav` + `aria-current="page"`**, no padrão do `Segmented mode="link"` (não `role="tablist"`: P86); visual do README | F13 |
| Q10 | Os `toast.warning` de sobreposição **saem**; o aviso fica no modal e na linha | §6.3 |
| Q11 | **`PageHero` estendido por props aditivas**; o padrão de hoje não muda | F10 |
| Q12 | **Consulta própria** para o hub; `getAdminOverviewCounts` (compartilhado com o Início, P96) não engorda | §5.5 |

### 2.3 Regras derivadas e decisões de engenharia (ciência do dono)

- `--danger`, `--danger-foreground` e `--danger-hover` do projeto no lugar de `--dang`/`--dangInk` do protótipo; rosa `--sector-pink`
  `#f2a7c6`, não `#f2a7c3`; sombra `--shadow-dialog` (igual ao README); hachura a **135°** (a do render), não os 45° do README.
- **Cópia nova** do cancelamento de convite, a do README ("Cancelar o convite de {nome}?" / "O link deixa de funcionar agora. Para
  convidar de novo, gere outro convite."); "Desativar" pede confirmação em setor, turno, item e destino (pessoa e convite já pedem);
  "Reativar" não pede; modal no lugar do formulário inline; "Compartilhar" só com `navigator.share`. Tudo isso é feature, nunca `refactor`.
- **Engenharia:** (E1) D4 troca as **posições** dos dois vizinhos ativos na lista completa e renumera a lista inteira (§5.1). (E2) A
  alça do `Dialog` só em `form`, `narrow` e `wide`; `confirm` e o `BlockedDialog` não têm alça (as referências `ref/destinos/desativar-escuro-390`
  e `ref/setores/bloqueado-escuro-390` mostram a folha sem ela). (E3) Cortes por container (`@container/main`): Setores 3 colunas com
  ≥ 1100, 2 abaixo e 1 no celular; Turnos e Itens em linha larga com ≥ 960 e empilhada abaixo; Equipe 1000; hub 1060 (a 1100 de janela o
  container mede 820: os pares de 1100 caem nas colunas e linhas estreitas). (E4) A meta de testes é um **teto**, não um alvo (§9).
  (E5) Ferramenta: o estado de tela ganha `initScript` (§10.2, I13). (E6) Estado `lista-recolhida` (sidebar recolhida) em Setores,
  Itens, Equipe e hub, como `sidebar-recolhida-admin-escuro` de `passagens.mjs`. (E7) `MoveButtons` vira F18. (E8) "Primeiro acesso" do hub é
  "nenhum setor **ativo**" (a contagem do `overview.ts` é de ativos); com setores só inativos o cartão Setores também diz "COMECE AQUI".
  (E9) O ícone do cartão invertido usa `bg-primary-foreground/15` (nada de cor crua), o selo "COMECE AQUI" `bg-background text-foreground`.
- Limites cobertos: vazio, 1, 5 e 6+ setores (a cor repete), nome longo (60), item de nome longo, setor sem turno e sem item, inativos, a
  própria conta, operador × administrador (§8).

### 2.4 Desvios declarados do desenho (o `pixel-<tela>.md` registra cada um)

| Desvio | Onde | Motivo |
|---|---|---|
| Alvos de 44 px abaixo de 860: ↑↓ (36 vira 44), botão que abre os Inativos (36 vira 44), o voltar (40 no render vira 44), ações de linha (o protótipo já usa 44) | celular | T7 (`ui-rules §5`) |
| Tooltip e `aria-label` em controle só com ícone: o X ("Fechar"), os ↑↓ (já têm) e o copiar do campo do link (nome "Copiar o link do campo", tooltip "Copiar link", novo) | modais, Itens, Turnos | `AGENTS.md`, P47 |
| Token no lugar de hex (`tokens-tabela.md`: tudo igual, exceto o grupo `danger`; `--line` só difere na escrita); `--danger*` do projeto (escuro `#3a1f1b` e `#ff9393`, claro `#fbe3df` e `#b80000`), e a regra "`--danger*` só em Solicitações" (SC-D4) **acaba**; hover do "Desativar" em `--danger` (o `--dang` do README), não `--danger-hover` | tudo | `rawColors.test.ts`; precedente da F; contraste 7,08 e 5,65 |
| Rosa `#f2a7c6`; hachura a 135°; texto dos inativos da Equipe sem opacidade (D7); barra do dia `aria-hidden` e abaixo de 3:1 no claro (D7, P139) | Setores, Turnos, Equipe | decisões do dono |
| Thumb do `Segmented` no claro a cerca de 1,23:1 (indicador de estado abaixo de 3:1; a opção marcada também muda de tinta e a ajuda abaixo muda), campo do link em 16 px (não 14) | Itens, Equipe | D12; P85 |
| Cópia do "Cancelar convite" e as mensagens de campo do README (§5.4); confirmações que o protótipo não tem ("Descartar o que você digitou?" D9, "Descartar o link?" D6) | Equipe, cadastros | README vence o código nas mensagens; `ui-rules §2.7` |
| Largura do modal 500, 540, 560 e 460 (D11); véu do `Dialog` a .55 (D10), no lugar do .45 da F | modais | o render manda; decisões do dono |
| `nav` + `aria-current` no lugar de `role="tablist"`; o thumb do segmented pela mola do projeto no lugar de `left .35s cubic-bezier` | abas, Papel e Tipo | Q9, `ui-rules §9` |
| Régua 00H a 24H visível também no celular (o README diz que some; o render mantém uma só no topo do cartão) | Turnos | o render manda |
| ↑↓ na linha dos Turnos (o protótipo não os desenha); o botão dos Inativos é um `<button>` dentro do `<h2>` (o protótipo faz o contrário) | Turnos, Itens | D3 (P138); HTML válido |
| Sem "Atividade recente"; sem `toast.warning` de sobreposição; `<select>` nativo (a lista aberta é a do aparelho) | Administração, Turnos, Itens, Equipe | D1, Q10, Q7 |
| Contraste não textual abaixo de 3 aceito: as barras do dia no claro, a hachura, o contorno de 1px `--border` do "Gerar outro convite", `--accent` sobre `--card` | Turnos, Equipe | `contraste.md`, P84 |

### 2.5 O render manda: o que já foi medido contra o README

Tile do Destinos de **44** (README: 40); nome do setor **32** e raio do bloco colorido **22** (README: 34 e 24); inativos de Setores,
Turnos e Itens são **cartões soltos** de raio 24 (`14 14 14 18` em Setores, `14 14 14 20` nos outros), não linhas; **Setores está em 3
colunas a 1440** (cartões em x 320, 685,3 e 1050,7; README: 2) e em 2 a 1100 (cartões de 362); o botão do hero é Satoshi **15** com padding
`0 22 0 18` e gap 8 (o `pill-md` de hoje é 16 com gap 10); "Copiar link" e "Compartilhar" também são 52 de **15**; o botão dos Inativos dos
Itens é h2 + contador de 28 + círculo de 36 (200,4 de largura a 1440). Cada um vira número em §6.

## 3. Escopo

### 3.1 Dentro: as seis telas, um PR por tela

| # | Tela | Rota (já existe, com o espelho nulo em `@detalhe/admin/**`) | Cria | Tamanho |
|---|---|---|---|---|
| 1 | `destinos` (piloto) | `/admin/destinos` | hero com voltar de 40, `Dialog` de D5/D10/D11, `alert-dialog`, botões, campo de 52, vazio, selo INATIVO, modal de cadastro com o descarte (D9), fluxo "confirmar antes de desativar" | G (~14 a 16 tarefas) |
| 2 | `setores` | `/admin/setores` | `InactiveSection`, cartão com bloco colorido, prévia ao vivo, `BlockedDialog`, cor em 44 | M (~9 a 10) |
| 3 | `turnos` | `/admin/turnos` | `SectorTabs`, `DayBar`, `--hatch`, prévia do modal, `overlapSegments`, `formatDuration`, `dayBarSegments`, contagem por setor, **`moveShift` entre ativos (D4)**, `MoveButtons` F18 | G (~11 a 12) |
| 4 | `itens` | `/admin/itens` | tabela com ordem, `Segmented` 52, select de unidade, seção recolhida (`collapsible`), **`moveItem` entre ativos (D4)** | M a G (~10) |
| 5 | `equipe` | `/admin/equipe` | modal de convite em duas fases, tabela de pessoas, grade de convites, avatar 48, cor do setor, `LinkShareBlock` e o "Descartar o link?" | G (~14 a 16) |
| 6 | `administracao` | `/admin` | cartões do hub, pilha de avatares, selos, primeiro acesso | M (~8) |

Nenhuma rota nova, nenhum espelho novo, nenhuma Server Action nova, nenhuma migração (`library-docs.md §14`: a página nula do slot
só é obrigatória para página nova). Cada `page.tsx` segue sem `metadata` e com o `<h1>` dentro do `<Suspense>`, depois de
`requireAdmin()` (operador cai em `notFound()`, T12); o esqueleto de cada página ganha a grade nova.

### 3.2 Fora

`admin_event` e a atividade (P137); a P23 (D2); o Dashboard (G); Conta, Onboarding, entrada, privacidade, erro e 404 (o resto da P82);
qualquer tela de operação; `/redefinir-senha` e `/convite` (o link de nova senha continua abrindo a tela de hoje).

### 3.3 Pendências da linha do lote

| Pendência | O que ganha ou fecha | PR |
|---|---|---|
| **P82** (telas sem desenho novo) | só `Atualização` datada: a parte do admin saiu do layout antigo; Conta, entrada, privacidade, erro e 404 seguem. Continua "Aberto, não triado" | 6 |
| **P88** (cor do setor fora da lista) | **Resolvida**: o cartão mostra a cor e o nome dela | 2 |
| **P23** | `Atualização`: o desenho da Equipe não prevê o campo; `/conta` é do lote `conta` | 5 |
| **P24** (ordem sem acento) | `Atualização`: as telas novas repetem `lower(name)` em `C.UTF-8` (abas, cartões, pessoas); a correção, quando vier, vale para elas | 2, 3 |
| **P25** (corrida convite × desativar setor) | `Atualização`: a pré-checagem do cliente não a resolve; o servidor segue a verdade | 2 |
| **P32** (`ActiveToggleButton` no masculino; select vazio) | `Atualização`: o botão segue no masculino (Pessoa tem o próprio fluxo); o `PersonForm` com 0 setores segue como está | 5 |
| **P85** (thumb do seletor no claro) | `Atualização`: o `Segmented size="lg"` repete o contraste do desenho (D12); a correção, quando vier, vale para ele | 4 |
| **P86** (setas do `SectorPicker`) | `Atualização`: não a resolve (é de Passagens); as `SectorTabs` nascem sem o defeito (links, sem seleção por foco) | 3 |
| **P96** (6 contagens no Início) | `Atualização`: o hub tem consulta própria; a do Início não engorda | 6 |
| **P129** item (2) (`surface` sem `aria-invalid`) | `Atualização`: o `Input surface lg` ganha o anel de erro (F8) | 1 |
| **P127** item (7) | pode reaparecer no portão (flake do `select.test.tsx` sob carga); não é do lote | todos |
| **P137** Atividade recente do admin (`admin_event`, 19 actions e o aceite do convite), escondida (D1), sem `orgId`, atenção à LGPD | nova | 1 |
| **P138** Desenho do ↑↓ dos Turnos: perguntar ao designer (D3) | nova | 3 |
| **P139** Barras do dia dos Turnos no claro abaixo de 3:1 (D7) | nova | 3 |
| **P140** `EmptyState` mora em `components/admin/` mas o Dashboard e o Início o usam; mover quando o admin deixar de usá-lo | nova | 6 |

A Etapa 9 de cada PR escreve a entrada (aqui só os títulos). Outras que a revisão achar: a partir da P141.

## 4. Fundação: tokens, formas e peças

### 4.1 Tokens (`globals.css`; pares novos no `themeContrast.test.ts`, que lê o CSS)

| Token ou valor | Situação | Ação |
|---|---|---|
| `--color-scrim` | existe, `.45` (`dialog.tsx`, `FilterSheet`, `RequestSheet`, `sidebar.tsx`) | **não muda**; as linhas 565 e 585 do guarda ficam |
| `--color-scrim-dialog` | novo | `rgba(0,0,0,.55)` no `@theme`; só o `Dialog` e o `AlertDialog` (a folha de baixo no celular também); o guarda ganha uma asserção. O contraste do painel sobre o véu no escuro (na F, 1,28:1, que só mora num comentário de `dialog.tsx:65` e no título do caso que sai de `dialog.test.tsx:87`) é remedido a .55 e gravado em `contraste.md` do lote e no comentário |
| `--shadow-dialog` | existe, `0 30px 80px rgba(0,0,0,.45)` | igual ao README: nada |
| `--info*`, `--success*`, `--warning*`, `--thumb*`, `--frame`, `--seg`, `--accent`, `--card`, `--border`, `--primary*`, `--danger*`, `--sector-*`, `--on-pastel*` | existem | nada (`tokens-tabela.md`) |
| hachura | não existe (e cor crua é proibida) | `--hatch` (`rgba(28,27,25,.42)`, fixo nos dois temas como o `--on-pastel*`) e a classe `.bg-hatch` (135°) em `globals.css`; período e espessura medidos no render por `probe` do `background-image` computado |
| botão de 40 (44 no celular), avatar 48, campo, select e segmented de 52 | não existem | F6, F15, F7, F9 |
| raios 22, 24, 26 | só como classe arbitrária | `rounded-[22px]`, `[24px]`, `[26px]` (o costume do projeto) |

Pares no guarda (todos medidos em `contraste.md`; o do contador da aba, ativa e inativa, não está lá e a tarefa o mede): Desativar
(`--danger-foreground` sobre `--accent`, 5,93 e 5,60; hover sobre `--danger`, 7,08 e 5,65), confirmar (`--card` sobre
`--danger-foreground`, 7,00 e 6,91), erro de campo (`--danger-foreground` sobre `--card` e `--accent`), selo INATIVO, contadores, régua do
dia e duração (`--muted-foreground` sobre `--card`, 6,02 e 5,98), o meta e o texto dos inativos da Equipe (D7), chips Controle, Estoque e de
convites (`--info-foreground` sobre `--info`, `--success-foreground` sobre `--success`), aviso de sobreposição (`--warning-foreground` sobre
`--warning`, 7,47 e 6,56), nome e chip da cor sobre cada pastel (`--on-pastel`, de 6,56 a 10,27), as cinco barras do dia (no escuro passam; no
claro o guarda registra a exceção da D7), toast (`--primary-foreground` sobre `--primary`, 14,99 e 15,26), `Segmented` (`--thumb-foreground` sobre
`--thumb` e `--foreground` sobre `--seg`; o thumb sobre o trilho `--accent` no claro é a exceção da D12), hub (título 24/900 sobre `--card`,
descrição a .72, unidade a .7, seta a .55 como não texto, card invertido e a descrição dele, "COMECE AQUI" e "PRECISA DE UM SETOR").

### 4.2 Peças (F1 a F18): extensão aditiva de peça que existe, peça nova, e em qual PR nasce

| # | Peça | Natureza | O que o padrão preserva | Nasce em |
|---|---|---|---|---|
| F1 | `SheetHandle` (alça 40×5, raio 9, `--muted-foreground` a .45, `pt-2.5`; recebe `className` e as props do contêiner, `aria-hidden`) | **extração** de `FilterSheet.tsx:66` (contêiner `flex justify-center pt-2.5 pb-0.5`) e `RequestSheet.tsx:64` (`data-slot="request-sheet-handle"`, `md:hidden`), tarefa `refactor` própria antes de qualquer feature | os dois sheets ficam iguais (testes existentes verdes sem edição) | 1 |
| F2 | `--color-scrim-dialog` a .55 | token (D10) | `--color-scrim` e os três overlays que o usam não mudam | 1 |
| F3 | `Dialog` global: prop `size` (`form` 540, o padrão; `narrow` 500; `wide` 560; `confirm` 460), padding 28, gap 24, X de 44 em `accent`; **alça só em `form`, `narrow` e `wide`**; abaixo de 860 todos viram folha presa embaixo (`inset-x-0 bottom-0`, raio `32 32 0 0`, sem a folga de 12); véu `bg-scrim-dialog`. O "Descartar a correção?" de `CorrectionForm` passa `size="confirm"` | **muda o padrão por decisão do dono (D5, D10, D11)**: não é aditiva | véu animado pelo `overlayMotion`, painel pelo `dialogMotion`, `ring-1`, `max-h calc(100dvh - 24px)` com rolagem, X depois do conteúdo no DOM (o foco inicial cai no primeiro campo), toast **acima** do véu e do painel, `showCloseButton` | 1 |
| F4 | `ui/alert-dialog` (CLI: `bunx shadcn@latest add alert-dialog --overwrite`, depois `git checkout -- src/components/ui/button.tsx`, `library-docs.md §2`) **reaproveitando** a casca do `Dialog` (a classe do painel, o véu, o movimento e o `size`: `ui-rules §6` manda uma casca só); `ConfirmDialog` em `role="alertdialog"`, `size="confirm"`, foco inicial em "Voltar" (`initialFocus`), clique no véu não fecha (conferir na doc e fixar por teste; se a doc não garantir, ignorar `reason: 'outside-press'`); **modo controlado** (`open`/`onOpenChange`, `trigger` opcional) para D6, D9, `BlockedDialog` e a pré-checagem de Setores; aninhado, o filho **não renderiza véu próprio** (a doc do Base UI) e o pai fica no lugar, sem escala (`--nested-dialogs` não é usado) | extensão do `ConfirmDialog`; o primitivo é novo | só fecha no sucesso, mostra o erro do servidor dentro, trava o Esc enquanto roda; `confirmVariant` omitido (o `destructive`/`outline` de hoje) vale para quem não o passar; o admin passa `danger-solid`. **No PR 5**, sem nenhum `destructive` à vista, saem `destructive`, `confirmVariant` e o ramo `outline`: o botão fica sempre `danger-solid` com "Voltar" `accent` | 1 |
| F5 | `BlockedDialog` (alertdialog `confirm` sem alça; círculo de 48 em `--warning` com `TriangleAlert` de 20 em `--warning-foreground`, a 18 do título, medidos em `medidas/setores/bloqueado-escuro-1440.txt`; título, texto, "Voltar" e um `Link` primário) | nova, em `admin/` | só Setores a usa | 2 |
| F6 | `Button`: tamanho `pill-row` (40, `max-md:h-11`, padding `0 16`, Satoshi 14/700), tamanho `pill-cta` (52, Satoshi 15/700, gap 8, padding `0 22 0 18` com ícone, ícone 18), variante `accent-danger` (fundo `--accent`, texto `--danger-foreground`, hover `--danger`) e variante `line` (transparente, borda 1px `--border`, hover `--accent`) | extensão aditiva | `pill-md` (16) e as demais não mudam; "Editar" = `accent` + `pill-row`; "Reativar" = `default` + `pill-row`; submit do modal = `pill-lg` (56); botões do confirmar = `pill-dialog` | 1 |
| F7 | `Input variant="surface"` com `size="lg"` (52, raio 16, padding `0 16`, foco inset 2px na tinta = o `tone="accent"` de hoje; `Omit<…, "size">` do `<input>`, como o `NativeSelect` já faz); `NativeSelect` com `variant="surface" size="lg"` (52, raio 16, padding `0 44 0 16`) e `SelectField` repassa; `time` em Geist Mono 16 por `className` | extensão aditiva | `Input` 44, `NativeSelect h-9` e o `RequestForm` (que usa o `SelectField`) não mudam | 1 (Input), 4 (select) |
| F8 | `FieldError variant="icon"` (`CircleAlert` 16 + `--danger-foreground`, Geist 13,5, `role="alert"`) e o anel `--danger-foreground` de 2px no campo `surface` com `aria-invalid` (P129 item 2) | extensão aditiva | `FieldError` de hoje (`destructive`, sem ícone) | 1 |
| F9 | `Segmented size="lg"` (trilho 52 com padding 4, item de 44; trilho `bg-accent` por `className`, medido 52,51,47) | extensão aditiva | `md` (Início) e `sm` (Período) | 4 |
| F10 | `PageHero`: `backSize="lg"` (40; `max-md:h-11`; padding `0 16 0 10`), `actionAlign="end"` (descrição ao lado do `h1` e a ação alinhada embaixo, `flex-wrap` com gap `20 24`) e `headingId` (põe `id` e `tabIndex={-1}` no `h1`, para o foco voltar a ele; sem cliente no `PageHero`, que é Server Component; um helper de cliente em `admin/` chama `focus()`); o hub passa só `className` (`pt-7 pb-11`) | extensão aditiva | `pt-6`, voltar de 36, ação centrada no `h1`: padrão intacto | 1 |
| F11 | `CadastroCard` (raio 30, padding horizontal 26 e 18 a 390, separador `--border` da 2ª linha), `CadastroEmpty` (cartão, padding 28 e 22, título Satoshi 900 22, texto 15, botão `pill-dialog`), `CadastroListSkeleton`, `InactiveBadge` redesenhado (contorno 1px `--border`, Geist Mono 10,5/500, `.06em`, 22 de altura, padding `0 8`) e `InactiveSection` (`h2` Satoshi 32/26 + contador de 28 + cartões soltos de raio 24; o `collapsible`, com `button aria-expanded` + `aria-controls` e `chevronMotion`, sem animar a altura, é construído **no PR 4**, onde só Itens o usa) | novas (o `InactiveBadge` só o admin usa) | `EmptyState` e `Pagination` ficam (Dashboard e Início usam o primeiro) | 1 (card, vazio, selo), 2 (seção) |
| F12 | `CadastroDialog` (controlado: `open`, `onOpenChange`, `dirty`, `title`, `context`, `leading`, `size`, filhos) e as ilhas "Novo {…}" e "Editar {…}" (botão + diálogo + formulário; a mesma ilha serve ao hero e ao vazio). **D9:** o pedido de fechar (Esc, clique fora, X) fecha direto se `dirty` é falso; senão abre o `ConfirmDialog` controlado "Descartar o que você digitou?" ("Voltar" mantém tudo, "Descartar" fecha). `dirty` = algum campo difere do valor inicial (o formulário o informa); enviando, nada fecha; sucesso fecha sem perguntar | nova; substitui o `EditDialog` | `Dialog` por baixo; reabrir volta ao valor salvo | 1 |
| F13 | `SectorTabs` (`nav aria-label="Setor"` com a trilha `relative` e rolável (`ui-rules §6`) + `ul` de `Link`s `?setor=<id>`, `aria-current`, pílula 44 com bolinha de 10, nome Satoshi 700 15 e contador Geist Mono 12; ativa `--primary`, as outras `--card`; nome acessível com a contagem) | nova; substitui o `SectorSwitcher` | o `nav` com nome "Setor" e os links `a:not([aria-current])` que `prefetch.spec.ts` (b) e o helper `chooseSector` procuram; o laço de prefetch do `library-docs.md §14` (um `Link` por setor para o mesmo caminho) | 3 |
| F14 | `DayBar` (Server Component, CSS por porcentagem, `aria-hidden`) e `--hatch` | nova | só Turnos usa | 3 |
| F15 | `UserAvatar` 48 e prop `overlap` do `AvatarStack` (−10 do README; hoje `-ml-2` = 8) | extensão aditiva | os tamanhos de 26 a 84 e o `-ml-2` | 5, 6 |
| F16 | Cartões do hub (`AdminHubCard`, pilha da Equipe, selos) em `components/admin/hub/` (o `uiRegistryDoc` não varre `app-shell`, P97) | novas | `AdminOverview` fica em `app-shell/` | 6 |
| F17 | `LinkShareBlock` (campo do link de 60, readonly em 16 px, copiar de 44, nota, "Copiar link" e "Compartilhar"; a prop `label` mantém os dois `aria-label` de hoje, "Link do convite" e "Link para copiar"), a marca "copiado" no `useShareLink` (só depois de `copy()` ou `share()` darem certo: o `AbortError` da folha fechada e a falha da cópia não contam) e o "Descartar o link?" | nova; une `InviteLinkCard` e `ResetLinkBody` | `useShareLink` (copiar, `navigator.share`, `AbortError` silencioso) | 5 |
| F18 | `MoveButtons`: círculo `accent` de 36 (o `outline` de hoje sai; só Turnos e Itens o usam), `data-slot="move-buttons"` no contêiner, entrada no registro e `Histórico` | extensão | `size="icon"` (44 no celular), `aria-label` e tooltip de hoje | 3 |

Saem, cada um no PR em que perde o último consumidor: `SectorSwitcher` (4), `AdminPageHeader`, `AdminListRow`, `AdminListSkeleton`, `EditDialog`,
`ChoiceGroup` e `InviteLinkCard` (5), com os testes deles (apagar não é reescrever).

## 5. Dados

Sem migração e sem Server Action nova. Tudo no SQL (`AGENTS.md`), `import "server-only"`, escrita de vários statements em
`db.transaction()` (`moveItem` e `moveShift` já são).

### 5.1 Ativos e inativos, paginação e reordenação (Setores, Turnos, Itens)

- `listSectors`, `listShifts` e `listItems` passam a devolver `{ active, inactive }`, cada um um `Page` de 50, com `pagina` e `inativos`
  na URL (`resolvePage` clampa, `parsePage` já recusa lixo). A ordem é a de hoje: Setores `lower(name)`, id; Turnos e Itens `sort_order`,
  `created_at`, id.
- **Posição do item** ("01") = deslocamento da página + índice entre os **ativos**; `canMoveUp/Down` pelo primeiro e último **ativo** (as
  consultas `firstRow`/`lastRow` de `items.ts` e `shifts.ts` ganham `eq(active, true)`).
- **D4:** `moveItem` e `moveShift` leem **todos** os registros do setor (`FOR UPDATE`, ativos e inativos), acham o vizinho **ativo** na direção
  pedida (pulando os inativos), **trocam as posições dos dois ativos na lista completa** e renumeram a lista inteira com `planSortUpdates` (o empate
  de `sort_order` se desfaz, como hoje). Os inativos mantêm a **posição relativa**, não o valor. Uma pura nova em `reorder.ts`,
  `moveAmongActive(rows, id, direction)`, faz a conta. `moveShift` entra no PR 3 (Turnos já separa os inativos e já tem o ↑↓) e `moveItem` no PR 4.
- **Contagem por setor** (abas): `countActiveItemsBySector` e `countActiveShiftsBySector` (`count(*)` com `GROUP BY sector_id` sobre `active`, no SQL);
  setor sem linha vale 0; só os setores de `listActiveSectors` entram nas abas (um setor inativo some delas, e criar turno ou item nele recusa com
  `SECTOR_INACTIVE`).
- **Turnos para o modal:** `listShifts` também devolve `ranges` (os turnos ativos do setor, até 200, os mesmos que já calcula para os avisos e que
  `getShiftFormDefaults` lê), para a prévia mostrar os "fantasmas" mesmo com mais de 50 ativos.
- **Puras** (`shiftRules.ts`, `timeOfDay.ts`, `itemOptions.ts`, sem `server-only`): `overlapSegments(a, b)` (a interseção em minutos, com a travessia da
  meia-noite, vazia quando só encosta), `shiftDurationMinutes(range)`, `formatDuration(minutos)` ("45 min", "8 h", "8 h 30 min"), `dayBarSegments(range,
  overlaps)` (os segmentos e as faixas hachuradas em porcentagem do dia, que o `DayBar` só desenha) e o `unitLabel` que hoje é local de `ItemsAdmin.tsx`. A
  tela usa também `shiftSegments`, `findOverlaps` e `formatOverlapWarning` de hoje.

### 5.2 Setores: pré-checagem do bloqueio

`SectorRow` já traz `activePeople` e `pendingInvites` (`listSectors`, subconsultas no SQL). Uma função pura decide
`bloqueado = activePeople + pendingInvites > 0` e devolve o texto de `sectorBlockedMessage(pessoas, convites)` (três variantes de hoje;
com 0 e 0 não bloqueia). O servidor segue a verdade: `setSectorActive` continua recusando com `SECTOR_IN_USE` e a corrida (P25) cai na
mensagem do `ConfirmDialog`.

### 5.3 Equipe

`listPeople` troca o `count()` por `count(*)`, `count(*) filter (where deactivated_at is null)` e `count(*) filter (where deactivated_at is
not null)` na mesma consulta (o resumo "6 ativas · 1 inativa" é do total, não da página); `PersonRow` e `PendingInviteRow` ganham `sectorColor`
(o `join` com `sector` já existe; falta selecionar `sector.color`). A lista de pessoas segue única, ativos antes de inativos
(`(deactivated_at is null) desc`, `lower(name)`), com `pagina`; os convites seguem com `convites`. A validade usa `formatDateAtTimeBR`
("dd/mm/aaaa às HH:MM", `America/Sao_Paulo`, `src/features/handovers/saoPaulo.ts:116`).

### 5.4 Mensagens (`messages.ts`)

`cancelInviteTitle(nome)` e a descrição nova do cancelamento de convite; `requiredNameMessage(entidade)` ("Informe o nome do setor.", "…do turno.",
"…do item.", "…do destino."), usada por `validateName` e pelos schemas no lugar do "Informe o nome." genérico; "Início e fim precisam ser horários
diferentes." no lugar do "O início e o fim não podem ser iguais." (`schemas.ts` e `shifts.ts`). Muda texto, não regra; os testes de domínio acompanham.

### 5.5 Hub

`getAdminHubExtras(db)` (consulta própria, em `src/features/admin/`): as cores dos setores ativos (`lower(name)`, id, até 200) e os ids das seis
primeiras pessoas ativas (`lower(name)`, id, `limit 6`); a contagem de pessoas e de convites vem do `getAdminOverviewCounts` de hoje, que não muda
(P96). "Primeiro acesso" = `counts.sectors === 0`, que conta setores **ativos** (E8).

## 6. Telas e componentes

Valores do render (`medidas.md`; a largura vem no título de cada bloco). Tudo em tokens. O que a conferência de pixel acha de 1 a 4 px a
mais vai para o `pixel-<tela>.md`, não para teste.

### 6.1 `destinos` (piloto, PR 1)

**Hoje:** `src/app/(app)/admin/destinos/page.tsx`; `components/admin/destinations/{DestinationsAdmin,DestinationCreateForm,
DestinationRowActions}.tsx`; `NameForm`, `ActiveToggleButton`, `AdminListRow`, `AdminPageHeader`, `EmptyState`, `Pagination`. As três actions de
`destinos/actions.ts` não mudam.

| Parte | Especificação (1440 a menos que diga) |
|---|---|
| Hero | `PageHero` com `backHref="/admin"`, `backLabel="Administração"`, `backSize="lg"` (141,3×40 no render, `ChevronLeft` 16; 44 no celular), `actionAlign="end"`, `headingId`; seção `20 0 44` (`8 0 32` no celular), gap 20 entre o voltar e a linha; `h1` "Destinos" 72/60/44 (68,4 de altura a 72), descrição 17/1,5 `--muted-foreground` ("Para onde os pedidos de material vão. Valem para todos os setores."), gap 14; CTA "Novo destino" (`pill-cta`, `Plus`, 157,8×52) alinhado embaixo; a 390 ocupa a largura toda (358×52) |
| Lista | `CadastroCard` com linhas de `py 14` (76 de altura), gap `12 16`; tile redondo de 44 em `--accent` com `MapPin` de 19; nome Geist 16/600 (inativo: `--muted-foreground`); ações à direita com gap 8: "Editar" (`accent` + `pill-row`, 70,3×40) e "Desativar" (`accent-danger` + `pill-row`, 92,8×40). A 390 as ações descem para baixo do nome, alinhadas a ele (x 94), com 44 de altura |
| Inativo (mesma lista) | nome `--muted-foreground`, `InactiveBadge`, nota Geist 13,5 "Não aparece em novas solicitações. As antigas continuam com ele." (gap 3), tile esmaecido, só "Editar" e "Reativar" (`default` + `pill-row`); `aria-label` "Reativar {nome}" |
| Modal "Novo destino" / "Editar destino" | `CadastroDialog size="narrow"` (500×306 a 1440; padding 28, gap 24); título Satoshi 26/900; X de 44; um campo "Nome do destino" (rótulo Geist 14/600, gap 8, `Input surface lg`, ajuda 13,5 "Vale para todos os setores."), depois botão `pill-lg` de 56 "Criar destino" ou "Salvar alterações" (gap 22). A 390 é folha presa embaixo com alça. Esc, clique fora e X: D9 |
| Erros | "Informe o nome do destino."; "Já existe um destino com este nome." (+ " Ele está inativo: reative-o na lista." quando o repetido é inativo, `nameTakenMessage`); `FieldError variant="icon"` e anel de 2px; erro de rede no toast de hoje. O nome do "Novo" nasce vazio (exceção F2-9); o "Editar" nasce com o nome salvo; o erro do servidor mantém o digitado |
| Desativar | `ConfirmDialog` `size="confirm"` (460, sem alça): "Desativar {nome}?", "O destino some das novas solicitações. As solicitações abertas para ele continuam como estão. Você pode reativar depois.", botões à direita "Voltar" (`accent`) e "Desativar" (`danger-solid`, 48); a 390 os dois dividem a largura. Toasts: "Destino criado.", "Alterações salvas.", "Destino desativado.", "Destino reativado." |
| Vazio | `CadastroEmpty`: "Nenhum destino ainda." / "Crie o primeiro destino, por exemplo o almoxarifado. Sem destino, ninguém consegue abrir uma solicitação." / "Criar o primeiro destino" (abre o mesmo modal; o CTA do hero fica) |
| Paginação | lista única, 50 por página (`listDestinations` já ordena `desc(active)`, nome, id); `Pagination` compacta abaixo do cartão, só com mais de uma página |
| Esqueleto | hero (voltar, `h1`, descrição, CTA) e `CadastroListSkeleton` com quatro linhas |

Consome da fundação: F1 a F12. Quando o gatilho desmonta (a linha trocou de seção), o foco vai ao `h1` pelo `headingId`. A piloto também carrega a rodada de pares do §10.4.

### 6.2 `setores` (PR 2)

**Hoje:** `components/admin/sectors/{SectorsAdmin,SectorCreateForm,SectorRowActions,SectorColorChoice}.tsx`, `NameForm`.

| Parte | Especificação |
|---|---|
| Hero | como o §6.1: "Setores", "Onde cada pessoa trabalha. Turnos e itens são cadastrados por setor.", CTA "Novo setor" (141,7×52) |
| Grade | `<ul aria-label="Setores ativos">`, gap 16, **3 colunas com container ≥ 1100** (1440), 2 abaixo (a 1100 de janela o container mede 820) e 1 no celular. Cartão `--card` raio 30, padding `10 10 20`, gap 18 (349,3×284 a 1440, 362×284 a 1100). **Bloco da cor**: raio 22, padding `18 18 16`, gap 28, fundo `bg-sector-*`, texto `--on-pastel`; chip do nome da cor (Geist Mono 11/500, `.06em`, maiúsculo, fundo `--on-pastel-secondary`, "LILÁS"); nome Satoshi 32/900 (`break-words`, o de 60 cabe). Linhas de contexto Geist 14,5, gap 8, padding `0 10`: `Users` + "1 pessoa ativa" ou "Nenhuma pessoa" (`--muted-foreground`), `Mail` + "1 convite pendente" ou "Nenhum convite pendente"; ícones de 16. Ações em metade da largura cada (150,7×40): "Editar" e "Desativar" (44 a 390) |
| Inativos | `InactiveSection`: `h2` "Inativos" (Satoshi 32, 26 a 390) + contador; cartão solto de raio 24 (`14 14 14 18`, 71 de altura) com amostra de cor de 36 esmaecida, nome em `--muted-foreground`, `InactiveBadge`, nota 13,5 "Turnos e itens dele ficam guardados e voltam ao reativar.", "Editar" e "Reativar" |
| Modal "Novo setor" / "Editar setor" | `size="form"` (540): título e X; **prévia ao vivo** (bloco de raio 22 na cor escolhida com o chip da cor e o nome digitado, "Nome do setor" em tom apagado quando vazio; `aria-hidden`); campo "Nome do setor" (52); "Cor" em `SectorColorChoice` (radiogroup, pílulas de 44 em `--accent` com amostra de 18; a marcada em `--primary`; nome da cor sempre visível); nota "Sugerida: {cor}, a cor menos usada entre os setores ativos." só no "Novo" (`suggestColorForNewSector`: a cor já nasce marcada); botão `pill-lg` "Criar setor" / "Salvar alterações". Esc, clique fora e X: D9 |
| Desativar permitido | `ConfirmDialog`: "Desativar {nome}?" com o texto do desenho (turnos e itens guardados) |
| Desativar bloqueado | pré-checagem (§5.2) abre o `BlockedDialog` (`confirm`, sem alça): círculo com `TriangleAlert`, "Não dá para desativar {setor} agora", `sectorBlockedMessage(…)`, "Voltar" e "Ir para Equipe" (link primário para `/admin/equipe`, 138×48; a 390 os dois dividem a largura) |
| Erros | "Informe o nome do setor.", "Já existe um setor com este nome." (+ complemento de inativo), "Escolha uma das cores da lista." (o servidor; a UI nunca deixa sem cor) |
| Vazio | "Nenhum setor ainda." / "Crie o primeiro setor para cadastrar turnos, itens e convidar operadores." / "Criar o primeiro setor". Sem ativos e com inativos: o vazio **e** a seção Inativos |
| Paginação | `pagina` abaixo da grade e `inativos` abaixo da seção (§5.1) |

### 6.3 `turnos` (PR 3)

**Hoje:** `components/admin/shifts/{ShiftsAdmin,ShiftForm,ShiftRowActions}.tsx`, `shiftRules.ts`, `SectorSwitcher`.

| Parte | Especificação |
|---|---|
| Hero e abas | hero como o §6.1 ("Turnos", "Horários de cada setor. Um turno pode passar da meia-noite.", "Novo turno" 144,1×52). `SectorTabs` abaixo do hero: pílulas de 44 (`0 16 0 14`, gap 9), a ativa `--primary`, as outras `--card`, contador (setor sem turno mostra 0); a 390 a linha rola na horizontal, de ponta a ponta (padding `2 16`); o setor da URL entra na vista ao montar. Sem setor ativo: `CadastroEmpty` com o link "Ir para Setores" (o handoff não desenha; sem par, sem CTA no hero) |
| Cartão da lista | `CadastroCard`; cabeçalho com "TURNO" e a régua 00H, 06H, 12H, 18H, 24H (Geist Mono 11, `space-between`); linha `py 16`, gap 12: coluna de 200 com o nome (Geist 16/600), o horário "06:00–14:00" (Geist Mono 13,5/500) e a duração "8 h" (13, `--muted-foreground`), a **barra do dia**, as ações (gap 20); abaixo, os avisos alinhados à barra (`pl 220`, gap 8). **Abaixo de 960 de container** (a 1100 de janela e no celular): sem a palavra TURNO e sem a coluna de 200; a linha é uma coluna (nome e horário, barra, ações à esquerda, avisos) e a régua aparece uma só vez, no topo do cartão; a tarefa mede a 1100 por `probe` |
| Barra do dia | trilho de 32 (README; conferir por `probe`: a referência sugere 36) em `--accent`, raio 10, linhas de grade a cada 6 h (`--border`); segmentos na cor do setor, raio 8, com 2 de respiro; a travessia da meia-noite vira dois segmentos; a sobreposição é uma faixa `.bg-hatch` sobre o trecho de `overlapSegments`. `aria-hidden` (D7). A 390 a barra desce para baixo do nome e ocupa a largura toda, depois as ações (44), depois os avisos |
| Avisos (não bloqueiam) | chip `--warning`/`--warning-foreground` com `TriangleAlert` de 14 (Geist 13/600, `formatOverlapWarning`: "Sobrepõe o turno {nome} ({início}–{fim})"); chip `--accent` com `Moon` "Atravessa a meia-noite" |
| Ações | ↑↓ (`MoveButtons` F18, D3, antes de "Editar", P138), "Editar", "Desativar" (`accent-danger`); `moveShift` só entre ativos (D4) |
| Inativos | `InactiveSection`: cartão solto de raio 24 (`14 14 14 20`), nome, `InactiveBadge`, horário em Geist Mono, "Editar" e "Reativar"; sem barra, sem ↑↓ |
| Modal | `size="wide"` (560, 504 de conteúdo); cabeçalho com o título "Novo turno" / "Editar turno", o setor logo abaixo (bolinha de 8 e o nome, gap 4) e o X; "Nome do turno" (52); "Início" e "Fim" lado a lado (246 cada, gap 12, `type="time"` `step=60`, Geist Mono 16, 52); dica "Fim menor que o início atravessa a meia-noite." (13,5, gap 10); **prévia ao vivo** em bloco `--background` (padding 16, raio ~24): régua 00h a 24h, trilho dos outros turnos ativos em cinza ("fantasmas"), o trilho do turno em edição na cor do setor com as faixas hachuradas, e um `<output>` com o horário (Geist Mono 13/500), a duração (`formatDuration`) e "Atravessa a meia-noite." quando for o caso; bloco `--warning` com um `TriangleAlert` por turno sobreposto e "Dá para salvar assim. O aviso continua na lista."; submit `pill-lg` "Criar turno" / "Salvar alterações" (56). Esc, clique fora e X: D9 (os horários mudados contam) |
| Valores iniciais | o "Novo" nasce com `getShiftFormDefaults` (nome "Turno N", início onde o último ativo termina, 8 h); o "Editar" com os valores salvos |
| Erros | "Informe o nome do turno.", "Já existe um turno com este nome neste setor." (+ complemento), "Início e fim precisam ser horários diferentes.", "Informe um horário válido, como 06:00." |
| Desativar | "O turno sai da passagem de turno a partir de agora. As passagens já feitas continuam no histórico. Você pode reativar depois." Sem `toast.warning` ao salvar nem ao reativar (Q10): o aviso fica na linha e no modal |
| Vazio | "Nenhum turno em {setor}." / "Crie o primeiro turno. A passagem de turno usa esses horários." / "Criar o primeiro turno"; sem ativos e com inativos: o vazio **e** a seção Inativos |
| Paginação | `pagina` abaixo do cartão dos ativos; `inativos` abaixo da seção |

### 6.4 `itens` (PR 4)

**Hoje:** `components/admin/items/{ItemsAdmin,ItemForm,ItemRowActions}.tsx`, `itemOptions.ts`, `ChoiceGroup`, `SelectField`.

| Parte | Especificação |
|---|---|
| Hero e abas | "Itens", "O que se conta na passagem de cada setor.", "Novo item" (137×52); `SectorTabs` com a contagem de itens ativos (7, 6, 5, 4, 0 no mundo visual) |
| Nota | acima do cartão, `ArrowUpDown` + "A ordem da lista é a ordem da passagem de turno." (Geist 14, gap 8) |
| Tabela | `CadastroCard`, `<ol aria-label="Itens ativos">` (a ordem é semântica; o ordinal "01" é Geist Mono 12, largura fixa, isento de `tabular-nums` por ser rótulo e não quantidade, e fica `aria-hidden`), cabeçalho ORDEM, ITEM, UNIDADE, TIPO, AÇÕES (Geist Mono 11, `aria-hidden`). Linha `py 12`, gap 18, colunas `ord name unit kind act` nos x 346, 476, 904, 1060 e 1178 a 1374 (larguras exatas medidas por `probe` na tarefa): ordinal + ↑↓ de 36 em `accent` (F18, desabilitado no primeiro e no último ativo); nome Geist 16/600/21,6 (quebra: o de nome longo ocupa duas linhas); unidade 14,5 `--muted-foreground` (`unitLabel`: "Outro" mostra o texto gravado); tipo em `Badge size="lg"` (26): Controle `info` com `Sigma`, Estoque `success` com `Package`; "Editar" e "Desativar". **Abaixo de 960 de container** (a 1100 de janela e no celular) a linha vira `"name kind" "unit unit" "ord act"` (gap `10 12`, padding `18 0` a 390) e some o cabeçalho; a tarefa mede a 1100 por `probe` |
| Inativos | `InactiveSection collapsible`, **recolhida** por padrão: `<h2>` com um `<button aria-expanded aria-controls>` (h2 + contador de 28 + círculo de 36 com `ChevronDown`, 200,4×43 a 1440, `min-h-11` a 390); aberta mostra a nota "Não aparecem na passagem. As contagens antigas continuam no histórico e no Dashboard." e cartões soltos de raio 24 (`14 14 14 20`) com nome, `InactiveBadge`, "{tipo} · {unidade}" (13,5), "Editar" e "Reativar" |
| Modal | `size="form"`; título, o setor abaixo (bolinha e nome) e o X; "Nome do item" (52); "Unidade" (`NativeSelect surface lg`, opções de `itemOptions.ts` e "Outro…") e, só com "Outro", "Outra unidade" (`maxLength` 20, erro "Informe a unidade."), lado a lado; "Tipo" em `Segmented size="lg"` (Controle com `Sigma`, Estoque com `Package`) e a ajuda que muda com a escolha (`ITEM_KIND_HELP`); submit `pill-lg` "Criar item" / "Salvar alterações". O item novo entra no fim da ordem (`createItem` já faz) e nasce com unidade "Unidade" e tipo Controle. Esc, clique fora e X: D9 |
| Erros | "Informe o nome do item.", "Já existe um item com este nome neste setor." (+ complemento), "Informe a unidade.", "A unidade pode ter no máximo 20 caracteres." |
| Desativar | "O item sai da passagem de turno a partir de agora. As contagens já feitas continuam no histórico e no Dashboard. Você pode reativar depois." |
| Vazio | "Nenhum item em {setor}." / "Crie o primeiro item. É o que o operador conta na passagem." / "Criar o primeiro item"; sem ativos e com inativos: o vazio **e** a seção Inativos |
| Paginação | `pagina` abaixo da tabela; `inativos` dentro da seção, só visível com ela aberta |

### 6.5 `equipe` (PR 5)

**Hoje:** `components/admin/team/{TeamAdmin,InviteForm,InviteLinkCard,PersonForm,PersonRowActions,PasswordResetLinkButton,PendingInviteActions,
useShareLink}.tsx`, `roleOptions.ts`.

| Parte | Especificação |
|---|---|
| Hero | "Equipe", "Pessoas, papéis e convites.", CTA "Convidar pessoa" (`pill-cta` com `UserPlus`, 182,9×52); corpo em coluna com gap 48 |
| Convites pendentes | `h2` Satoshi 32 (26 a 390) + contador de 28 (`--card`, Geist Mono 12,5); `<ul>` de `<li>` em grade de 2 colunas com container ≥ 1000 e 1 abaixo, gap 12; cartão `--card` raio 26, padding `18 18 18 20`, gap `14 16`, `flex-wrap`: ícone redondo de 44 em `--info` com `Mail` de 19; título Geist 16/600 (o nome de referência, ou "Sem nome de referência" em `--muted-foreground`) e o chip do papel (24, `--accent`, Geist Mono 11, bolinha do setor: "Operador · Carga" ou "Administrador"); "Válido até dd/mm/aaaa às HH:MM · Convidado por {nome}" (13,5, `--muted-foreground`); "Cancelar convite" (`accent-danger` + `pill-row`, 142×40; `aria-label` com o nome). Vazio: "Nenhum convite pendente." / "Quem você convidar aparece aqui até aceitar o convite." |
| Cancelar convite | `ConfirmDialog` `confirm`: "Cancelar o convite de {nome}?" (sem nome: o texto do cartão), "O link deixa de funcionar agora. Para convidar de novo, gere outro convite.", "Voltar" e "Cancelar convite"; toast "Convite cancelado." |
| Pessoas | `h2` "Pessoas" + contador + à direita "6 ativas · 1 inativa" (14, só com inativos); `CadastroCard` (padding `4 26 8`) com `<ul>` de `<li>` (os E2E procuram `main > listitem`); com container ≥ 1000 grade `minmax(0,1.5fr) minmax(0,1fr) auto` gap 20 e cabeçalho PESSOA, PAPEL E SETOR, AÇÕES (`aria-hidden`); abaixo, bloco empilhado com o meta e as ações recuados 58 (a 390 o cartão tem padding 18). Linha `py 16`: avatar de 44 em moldura `--frame` com inclinação de ±4° alternada, nome 16/600, e-mail 13,5 com reticências, selos "VOCÊ" (`--primary`, Geist Mono 10,5) e `InactiveBadge`; chip do papel (26, `--accent`, Geist Mono 11,5) + bolinha de 9 e o setor 14, ou "Todos os setores" (`--muted-foreground`); ações "Editar", "Nova senha" (`accent` + `pill-row`), "Desativar" (`accent-danger`), "Reativar" (`default`) |
| Regras da linha | a própria conta: selo VOCÊ, só "Nova senha" e a nota "Peça a outro administrador para mudar a sua conta." (13); inativa: sem "Nova senha", só "Editar" e "Reativar", avatar em cinza a 50%, nome, e-mail e meta (chip e setor) em `--muted-foreground`, sem opacidade (D7); `aria-label` com o nome ("Editar {nome}", "Gerar link de nova senha para {nome}", "Desativar {nome}", "Reativar {nome}") |
| Convidar (fase 1) | `CadastroDialog size="form"`: "Nome de referência (opcional)" (placeholder "Ex.: Eva, turno da noite", ajuda "Só para você reconhecer o convite na lista."), "Papel" em `Segmented size="lg"` (Operador, o padrão, e Administrador), "Setor" (`NativeSelect surface lg`, só no Operador, o primeiro setor ativo marcado), ou, no Administrador, o bloco `--accent` com `Info` "Administradores veem todos os setores."; submit `pill-lg` "Gerar convite". Sem setor ativo, o Operador não envia e explica (comportamento de hoje). Esc, clique fora e X: D9 (o nome de referência digitado conta) |
| Convite gerado (fase 2) | o mesmo diálogo troca de conteúdo: círculo de 44 em `--success` com `Check` à esquerda do título "Convite gerado" (o título começa a 62 da borda interna); chip-resumo "Operador · Carga · Eva" (Geist Mono 12, bolinha do setor); `LinkShareBlock` (campo de 60, `--accent`, raio 18, `input readonly` em 16 px que seleciona tudo ao focar, copiar de 44 em `--card`); nota "Válido até {data}. O link aparece só agora: se perder, cancele o convite e gere outro."; "Copiar link" (`default`, 238×52) e "Compartilhar" (`accent`, só com `navigator.share`), lado a lado; "Gerar outro convite" (`line`, largura toda, 52). Toast "Convite gerado." O foco vai ao título ao trocar de fase |
| Editar pessoa | `leading` = `UserAvatar` 48 (título a 62 da borda), subtítulo "{nome} · {e-mail}" (14,5), Papel e Setor iguais ao convite, "Salvar alterações" (toast "Alterações salvas."). As regras de hoje (`SELF_ROLE_MESSAGE`, `LAST_ADMIN_MESSAGE`, setor inativo) continuam como erro do modal; Esc, clique fora e X: D9 |
| Link de nova senha | o `LinkShareBlock` num `CadastroDialog` com o nome da pessoa de subtítulo, a nota "Válido até {data}, uma vez só. Quem abrir o link troca a senha e todos os acessos abertos dessa pessoa são encerrados. O link aparece só agora: se perder, gere outro (o anterior deixa de valer).", "Copiar link" e "Compartilhar"; abre depois de gerado (como hoje) |
| Descartar o link? (D6) | `ConfirmDialog` `confirm` sobre os diálogos "Convite gerado" e "Link de nova senha", "Descartar o link?", texto do §14, "Voltar" e "Descartar" (`danger-solid`); vale para o X, o Esc, o clique fora e "Gerar outro convite" enquanto o link não foi copiado nem compartilhado. "Descartar" fecha o diálogo; em "Gerar outro convite" volta à fase 1 com o formulário nos valores iniciais (nome vazio, Operador, o primeiro setor) e o foco em "Nome de referência (opcional)" (P29) |
| Desativar pessoa | `ConfirmDialog` de hoje na casca nova, com o texto de hoje; toasts "Pessoa desativada." e "Pessoa reativada." |
| Paginação | `pagina` abaixo da tabela de pessoas e `convites` abaixo da grade, cada `<nav>` com o próprio nome ("Paginação dos convites pendentes", como hoje) |

### 6.6 `administracao` (PR 6)

**Hoje:** `src/app/(app)/admin/page.tsx` (esqueleto de título e cinco cartões), `components/app-shell/AdminOverview.tsx`,
`features/admin/overview.ts`.

| Parte | Especificação (1440 a menos que diga) |
|---|---|
| Hero | `PageHero` sem voltar: `h1` "Administração" 72 (60 com área útil < 900, 44 no celular), lead "Cadastros que a passagem de turno usa." 17, padding `28 0 44` (`12 0 32`) |
| Grade | `<ul aria-label="Cadastros">`, gap 16: 3 colunas com container ≥ 1060, 2 abaixo (a 1100 a Equipe ocupa a linha toda, 740) e 1 no celular; a **Equipe ocupa 2 colunas** (714,7 contra 349,3) |
| Cartão | `Link` com `aria-label` "{Título}: {N} {unidade}" (na Equipe, "Equipe: 6 pessoas ativas, 2 convites pendentes"; sem convites, sem a segunda parte); `--card` raio 30, padding 24, coluna com gap 28, `min-height` 230 (sem mínimo no celular), hover `--accent` (`transition .15s`); topo: ícone de 48 em `--accent` (`Users`, `Layers`, `Clock`, `ListChecks`, `MapPin`, de 20) e `ArrowUpRight` a .55; base: número Satoshi 52/900 `tabular-nums` (gap 8) + unidade 15 a .7 ("pessoas ativas" ou "ativos"), título Satoshi 24/900, descrição 14,5 a .72 (as cinco do README) |
| Equipe | à direita da base, pilha de até 6 avatares de 40 (`--frame`, ±4°, sobreposição de 10: F15) e, abaixo, o selo "N convites pendentes" (30, `--info`, `Mail` de 14, Geist 13/600), que some com 0; a Equipe mede 279 de altura com o selo, 247 sem |
| Setores | à direita, bolinhas de 14 com a cor de cada setor ativo e o anel `0 0 0 2px --card` |
| Primeiro acesso (nenhum setor **ativo**) | Setores **invertido** (fundo `--primary`, texto `--primary-foreground`, ícone sobre `bg-primary-foreground/15`, sem hover) com o selo "COMECE AQUI" (`bg-background text-foreground`, Geist Mono 11,5, `.04em`); Turnos e Itens com "PRECISA DE UM SETOR" (`--accent`, `--muted-foreground`); Equipe "1 pessoa ativa" com o avatar do admin e sem selo. Vale também com setores só inativos (E8) |
| Sem a atividade | nada abaixo da grade (D1); a página termina no último cartão com o `pb-12` do layout |
| Esqueleto | hero e cinco cartões na grade nova |

## 7. Interação e acessibilidade

- **Modal de formulário** (`Dialog`/`CadastroDialog`): foco preso; o foco inicial é o primeiro campo (o X vem depois do conteúdo no DOM); Esc, clique fora e X fecham direto se o formulário está intocado e, com algo digitado ou mudado, abrem "Descartar o que você digitou?" (D9; `ui-rules §2.7`: nenhum caminho descarta texto livre sem confirmação). "Descartar" fecha e reabrir volta ao valor salvo; o foco volta ao gatilho. Se o gatilho desmontar (a linha mudou de seção), o foco vai ao `h1` da tela pelo `headingId` (F10), nunca ao `body`. Na troca de fase do convite o foco vai ao título.
- **`alertdialog`** (`ConfirmDialog`, `BlockedDialog`): `role="alertdialog"` com título e descrição ligados; o foco inicial é "Voltar" (o botão seguro); Esc cancela; o clique no véu não decide; durante a ação o Esc e os botões ficam travados e o erro do servidor aparece dentro, sem fechar.
- **Diálogo sobre diálogo (D6, D9)**: "Descartar o link?" abre sobre "Convite gerado" e "Link de nova senha", e "Descartar o que você digitou?" sobre os modais de cadastro (padrão "Close confirmation" da doc do `alert-dialog`: o `onOpenChange` do pai recebe o pedido de fechar e abre o filho; o filho não tem véu próprio e o pai fica no lugar). O primeiro Esc fecha só o de cima; "Voltar" devolve o foco ao pai; "Descartar" fecha o pai (em "Gerar outro convite", volta à fase 1). O toast fica **acima** dos dois diálogos (`ui-rules §6`).
- **Teclado:** `SectorTabs` são links (Tab e Enter; as setas não trocam de setor); o "Inativos" recolhido é um botão com `aria-expanded`; `Segmented` tem `radiogroup` como hoje.
- **Nomes acessíveis:** toda ação de linha leva o nome do registro; a aba leva a contagem ("ULD, 4 turnos"); o hub leva "{Título}: {N} {unidade}"; o ícone de copiar do campo do link se chama "Copiar o link do campo" (o botão primário segue "Copiar link"); a prévia do setor e do turno, a barra do dia e os cabeçalhos de coluna são `aria-hidden`; a lista de itens é `ol` (a ordem é semântica); pessoas e convites são `ul/li`.
- **Alvo de 44 px abaixo de 860:** `pill-row`, ↑↓, o botão dos Inativos, as abas, o voltar e o X do modal (§2.4). **Tooltip** em todo controle só com ícone. A trilha de `SectorTabs` é `relative` e a página nunca rola na horizontal (provado no spec parametrizado, §9.3).
- **Movimento:** só `m` (`motion/react-m`) e os tokens de `src/lib/motion.ts`, sempre com o ramo reduzido: entrada do `Dialog` (`dialogMotion`, véu pelo `overlayMotion`), thumb do `Segmented` (`MOTION_SPRING.thumb`), `chevronMotion` nos Inativos, pendente dos botões pela `PENDING_OPACITY`. Nada anima na carga nem na hidratação; a altura da seção não anima.
- **Hidratação:** sem largura nem `matchMedia` no render das páginas (os cortes são CSS e container query); `navigator.share` só depois de montar; a hora vem do servidor em `America/Sao_Paulo`.

## 8. Erros e limites

| Caso | Regra |
|---|---|
| Vazio | cada tela tem o vazio do README com o botão que abre o modal; com **zero ativos e inativos existentes** (Setores, Turnos, Itens) mostra o vazio e a seção Inativos; Turnos e Itens sem setor ativo têm `CadastroEmpty` com "Ir para Setores" e nada mais; o hub em primeiro acesso (§6.6) |
| 1, 5 e 6+ setores | com 5 as cores se esgotam e a sugerida é a primeira da paleta; com 6 ou mais a cor repete (`suggestSectorColor` pega a menos usada); as abas rolam; a grade de Setores segue em 3 colunas (2 e 1 nos cortes) |
| Nome longo (60) | no cartão do setor (`break-words`), na aba (rola), no chip, no título do modal e no `ConfirmDialog` quebram; item de nome longo ocupa duas linhas e não empurra a unidade; destino idem |
| Setor sem turno, sem item, sem pessoa, sem convite | "Nenhuma pessoa", "Nenhum convite pendente", aba com 0, vazio da lista |
| Inativos | seção com contador; só "Editar" e "Reativar"; Itens recolhido; nome repetido de um inativo diz onde reativar; reativar pessoa em setor inativo recusa (`PERSON_SECTOR_INACTIVE_MESSAGE`) |
| Operador × administrador | as cinco subpáginas devolvem `notFound()` ao operador e o título só aparece depois do portão (E2E `(d)` de `cadastros.spec.ts`); `/admin` é coberta em `auth.spec.ts` |
| A própria conta | selo VOCÊ, nota, só "Nova senha"; o último administrador ativo e o próprio papel recusam com a mensagem do servidor dentro do modal |
| Setor bloqueado | pré-checagem no cliente; o servidor decide (corrida: a recusa `SECTOR_IN_USE` aparece no `ConfirmDialog`) |
| Corrida e rede | o servidor segue a verdade; `ConfirmDialog` e os formulários mostram a mensagem do `messages.ts` e mantêm o digitado; `INTERNAL` mostra o texto fixo |
| Mais de 50 | uma lista de 51 ativos mostra a segunda página (`pagina=2`); 51 inativos, `inativos=2`; página fora do intervalo é clampada |
| Reordenar | o primeiro ativo não sobe, o último não desce; com um inativo no meio, o ↑↓ pula o inativo (D4); dois cliques seguidos serializam (`FOR UPDATE`) |
| Horários | início = fim recusa; atravessar a meia-noite é válido e vira dois segmentos; encostar (fim de um = início do outro) não sobrepõe; a sobreposição avisa e salva |
| Link do convite | aparece uma vez; sair sem copiar pede confirmação (D6); a cópia que falha e a folha de compartilhar fechada sem enviar não contam como "copiado"; sem `navigator.share` não há "Compartilhar" |
| Textos | `"Outra unidade"` até 20, nome de referência até 80, nome até 60: o limite mostra a mensagem e mantém o digitado |

## 9. Testes

**Regra de camadas** (aprovada pelo dono; vale para todo o lote). Os testes que já existem não se reescrevem: o que muda de propósito é apagado ou
ajustado (a tabela no fim desta seção). **Teto de cerca de 3 a 4 mil linhas de teste unitário por tela**, não alvo a atingir: as estimativas por PR
(PR 1 de 1,2 a 1,8 mil; PR 2 de 1 a 1,5 mil; PR 3 de 2 a 2,5 mil; PR 4 de 1,5 a 2 mil; PR 5 de 2,5 a 3 mil; PR 6 de 0,6 a 1 mil) ficam abaixo dele, e
"só comportamento" manda mais que o teto: nunca se enche teste para chegar a um número.

| Camada | O que prova | O que não prova |
|---|---|---|
| 1. Domínio e servidor (Vitest + PGlite) | profundidade de hoje, sem corte: regra de negócio, permissão, validação, limites, SQL e agregação, rastro de correção, corrida | — |
| 2. Componente (jsdom) | só comportamento: o que aparece em cada estado, a interação, o nome acessível, o erro mostrado | texto fixo, classe, tamanho, espaçamento (texto só quando é comportamento: o rótulo de uma ação ou a mensagem de erro, em geral o nome que o teste usa para achar o botão) |
| 3. E2E por tela | o fluxo principal, uma permissão negada e um ou dois erros críticos | foco, contraste e alvo de 44 px elemento a elemento |
| 4. Pixel e legibilidade | texto, tamanho, espaçamento, cor, quebra de linha, contraste, foco e alvo (`visual:audit`) | — |

### 9.1 Domínio e servidor

- **Reordenar entre ativos** (`moveItem`, `moveShift`; RED antes da tela): sobe e desce pulando o inativo vizinho; os inativos **mantêm a posição relativa** e
  a lista inteira é renumerada; o primeiro e o último ativo são no-op; empate de `sort_order` se desfaz; dois cliques serializam; id inexistente
  (`NOT_FOUND`); `canMoveUp/Down` pelos ativos; a ordem lida pela passagem (`listActiveShifts`, `targets.ts`) não muda. A pura `moveAmongActive` com os
  mesmos casos.
- **Listas:** `listSectors`, `listShifts` e `listItems` separam ativos e inativos; `pagina` e `inativos` independentes; clamp; 50, 51 e 0 linhas; ordem de
  cada lista; setor de outro não entra; posição entre os ativos; `ranges` com mais de 50 ativos. Contagem por setor (`countActive…BySector`): setor sem
  linha vale 0, inativo e outro setor não contam.
- **Pré-checagem do bloqueio:** a função pura (0 e 0, 1 e 0, 0 e 1, n e m) e o servidor continuam recusando com `SECTOR_IN_USE` quando a linha do cliente
  estava velha (a corrida).
- **Equipe:** `listPeople` devolve ativas e inativas do total, não da página (0 inativos, todos inativos, mais de uma página); `sectorColor` em
  `PersonRow` e `PendingInviteRow` (admin e convite de admin: sem setor, `null`); escopo e permissão de hoje intactos.
- **Hub:** `getAdminHubExtras` (cores só dos ativos; seis avatares com sete ativos; inativos fora; sem setores; só o admin); `getAdminOverviewCounts` não muda
  (testes de hoje, sem edição).
- **Puras:** `overlapSegments` (sem sobreposição, encosta, contida, parcial, travessia contra normal, duas travessias, iguais), `shiftDurationMinutes`,
  `formatDuration` (45 min, 1 h, 8 h, 8 h 30 min, travessia), `dayBarSegments` (as porcentagens do segmento, da travessia e da faixa), `requiredNameMessage`, a
  descrição nova do cancelamento de convite.
- **Guardas existentes** (não são teste de componente): `themeContrast.test.ts` (os pares do §4.1 e a asserção do `--color-scrim-dialog`), `rawColors`,
  `uiRegistryDoc` (uma entrada por componente novo de `admin/`), `actionsAuth`, `actionsInventory` e `routeStructure` (sem edição: nenhuma action nem rota
  nova), `appPagesAuth`. Nenhuma migração: nenhum teste de schema.

### 9.2 Componente (comportamento, lista curta por peça)

- **`Dialog`:** abre e fecha; Esc; o foco volta ao gatilho; o X tem o nome "Fechar" e mostra o tooltip ao receber o foco.
- **`ConfirmDialog`:** é um `alertdialog`; o foco inicial é "Voltar"; Esc fecha; o clique no véu não fecha; sucesso fecha; falha mostra a mensagem e
  continua aberto; pendente trava os botões; em modo controlado obedece ao `open`.
- **`BlockedDialog`:** abre; "Voltar" fecha; "Ir para Equipe" é um link para `/admin/equipe`; não há botão que confirme.
- **`ActiveToggleButton`:** "Desativar" abre a confirmação e só chama a action ao confirmar ("Voltar" não chama); "Reativar" chama direto; falha da action
  mostra o erro; em Setores, com pessoa ou convite, abre o aviso e nunca chama a action.
- **`CadastroDialog` e as ilhas (D9):** intocado, Esc, clique fora e X fecham direto; com texto digitado ou campo mudado abrem "Descartar o que você
  digitou?" ("Voltar" mantém o texto, "Descartar" fecha e reabrir volta ao salvo); enviar com sucesso fecha sem perguntar; enquanto envia nada fecha; apagar
  o que se digitou (voltar ao inicial) conta como intocado.
- **Formulários** (destino, setor, turno, item, pessoa): nome vazio mostra o erro do campo; sucesso fecha e avisa; erro do servidor (nome repetido, limite) aparece
  no campo e mantém o digitado; "Editar" nasce com o valor salvo e "Novo" com o padrão.
- **Setores:** a prévia acompanha o nome e a cor escolhidos; a nota da cor sugerida só existe no "Novo" e a cor já nasce marcada.
- **Turnos:** a prévia (`<output>`) acompanha início e fim e mostra a travessia quando o fim é menor; o aviso de sobreposição lista os turnos e não impede o
  envio; início igual ao fim mostra o erro; nenhum `toast.warning` é chamado. `DayBar`: um elemento por segmento (`data-slot`) e um por faixa de `dayBarSegments`,
  `aria-hidden`.
- **`SectorTabs`:** é um `nav` com o nome "Setor"; um link por setor com `?setor=`; `aria-current` só no atual; o nome acessível leva a contagem; as setas do
  teclado não navegam.
- **Itens:** a ordem dos ativos; o ↑ do primeiro e o ↓ do último desabilitados; mover chama a action com a direção; "Outro" mostra "Outra unidade" e vazio mostra
  o erro; trocar o Tipo troca a ajuda; os Inativos começam recolhidos e o botão alterna `aria-expanded`. Listas sem ativos mostram o vazio e a seção Inativos; sem
  setor ativo (Turnos e Itens), o vazio com o link e nenhum CTA.
- **Equipe:** o Administrador troca o setor pela nota e envia sem setor; o convite gerado mostra o link e copiar marca "copiado"; a cópia que falha e a folha de
  compartilhar fechada sem enviar **não** marcam; Esc, clique fora, X e "Gerar outro convite" sem copiar abrem "Descartar o link?" ("Voltar" mantém o link,
  "Descartar" fecha, ou volta à fase 1 com o foco no nome de referência) e depois de copiar ou compartilhar fecham direto; o mesmo no "Link de nova senha"; a
  própria conta não tem "Editar" nem "Desativar" e mostra a nota; a inativa só tem "Editar" e "Reativar"; "Cancelar convite" confirma.
- **Hub:** cada cartão é um link com o nome "{Título}: {N} {unidade}"; sem convites não há selo; em primeiro acesso (inclusive com setores só inativos) aparecem
  "Comece aqui" e "Precisa de um setor".
- **`PageHero`:** o voltar é um link com o nome; a ação aparece; `headingId` põe o `h1` no foco quando pedido; o padrão não mudou = os testes de hoje do
  componente seguem verdes sem edição (o pixel das telas donas, rerodado, cobre o resto).
- **Sem teste de componente** para `Button`, `Input`, `NativeSelect`, `Segmented`, `FieldError`, `UserAvatar` e `AvatarStack` novos: são visuais (pixel e
  legibilidade) e os testes de hoje provam que o padrão não mudou.

### 9.3 E2E por tela e spec parametrizado

Por tela, só o fluxo, uma permissão negada e um ou dois erros críticos. Foco, contraste e alvo de 44 px ficam num **spec novo, `e2e/cadastros-estilo.spec.ts`,
parametrizado por rota** (as seis, a 1440 e 390, nos dois temas, página e modal aberto onde há): todo controle visível tem 44 px de altura a 390, o foco por Tab é
visível (`focusRingVisible`), o contraste do texto visível passa (`contrastOf`, fora do que o §2.4 declara) e a página não rola na horizontal (`ui-rules §6`, a
trilha de `SectorTabs` inclusive). Não há asserção elemento a elemento; nasce no PR 1 com Destinos e cada PR acrescenta a sua rota.

| Tela | Fluxo, permissão negada e erros (E2E) |
|---|---|
| Destinos | criar pelo modal, editar, desativar passando por "Voltar" e pela confirmação, reativar; digitar e Esc abre "Descartar o que você digitou?" ("Voltar" mantém, "Descartar" fecha) e sem digitar o Esc fecha direto (D9); erro: nome repetido de um inativo diz onde reativar; negada: o operador em `/admin/destinos` (`(d)`) |
| Setores | criar com a cor sugerida e editar a cor; aviso "Não dá para desativar" com "Ir para Equipe" e a recusa do servidor com a linha velha; erro: nome repetido |
| Turnos | criar com sobreposição salva e o aviso fica na linha, sem toast; reordenar pulando o inativo (D4); erro: início igual ao fim |
| Itens | criar com unidade "Outro"; reordenar pulando o inativo (D4); abrir os Inativos e reativar; erro: "Outro" sem texto |
| Equipe | convidar, copiar e fechar; sair sem copiar pede confirmação; cancelar convite; desativar pessoa; negada: `(d)`; erro: o último administrador |
| Administração | os cartões levam às telas; primeiro acesso; negada: `/admin` em `auth.spec.ts` |

### 9.4 O que muda de propósito, por PR

| PR | Testes unitários e de componente | E2E |
|---|---|---|
| 1 | `dialog.test.tsx`: **apagam-se** os casos de casca que afirmam classe (linhas 87, 105, 121, 140, 148, 191, 206, 255 e 285; ficam o X com nome e tooltip, Esc, clique, `showCloseButton`, o título e a descrição, o toast acima e o movimento); `touchTargets.test.tsx`: apaga-se o caso do X do Dialog (linhas ~94 a 109); `ptBrLabels.test.tsx` fica; `ConfirmDialog.test.tsx` (`alertdialog`, foco, modo controlado); `ActiveToggleButton.test.tsx` (o clique agora confirma), `DestinationsAdmin`, `DestinationCreateForm`, `DestinationRowActions`, `NameForm`, `names`, `messages`, `schemas` (mensagem de nome); `themeContrast.test.ts` (pares e `--color-scrim-dialog`) | `cadastros.spec.ts` (a) e (g) (apagam-se as asserções de 540, de alça e de folga; ficam X com tooltip e foco); `solicitacoes.spec.ts` ~2696 a 2704, ~2739, ~2808 a 2810, ~2870 e 2874 a 2875 (apagam-se as asserções de geometria do Dialog: 480, folga de 12, `padding-top 24`, `row-gap 18`; ficam toast acima, rolagem e foco); `touch-targets.spec.ts` (o trecho do admin vira o spec parametrizado); `hydration.spec.ts` (b) ganha as rotas e o modal aberto |
| 2 | `SectorsAdmin`, `SectorCreateForm`, `SectorRowActions`, `SectorColorChoice` | `cadastros.spec.ts` (a) e (f) |
| 3 | `ShiftsAdmin`, `ShiftRowActions`, `ShiftForm.test.tsx:143` (`toast.warning` sai e a mensagem de horário muda), `turnos/actions.test.ts:118`, `shifts.test.ts:387` e `schemas.test.ts:192` (a mensagem de horário), `MoveButtons.test.tsx` | `cadastros.spec.ts` (a); `prefetch.spec.ts` (b) nas `SectorTabs` de `/admin/turnos` |
| 4 | `ItemsAdmin`, `ItemRowActions`, `ItemForm`, `items.test.ts` (D4 e listas); apaga-se `SectorSwitcher.test.tsx` | `cadastros.spec.ts` (a); `prefetch.spec.ts` (b) em `/admin/itens`, sem o `SectorSwitcher` (o helper `chooseSector` e `SWITCHER_PATHS` seguem as `SectorTabs`) |
| 5 | `PendingInviteActions.test.tsx:57-61` (o texto novo), `InviteForm.test.tsx`, `PasswordResetLinkButton.test.tsx`, `PersonRowActions.test.tsx:117` (os dois `aria-label` ficam), `TeamAdmin`, `PersonForm`, o ramo `destructive` do `ConfirmDialog`; apagam-se `InviteLinkCard`, `ChoiceGroup`, `EditDialog`, `AdminListRow`, `AdminPageHeader` e `AdminListSkeleton` com os testes | `cadastros.spec.ts` (b) (o convite pelo modal, no lugar do formulário inline), (c) (afirma que o confirmar do admin **não** é `--danger-foreground`: passa a afirmar o contrário, a SC-D4 acaba), (e) e (h); `redefinir-senha.spec.ts` ~50 a 65 (procura `main > listitem` e o rótulo "Link para copiar") |
| 6 | `AdminOverview` (a estrutura nova) | `auth.spec.ts` ~161 a 188 (o hub), `hydration.spec.ts` |

## 10. Verificação visual

Cada par = estado × tema (escuro e claro) × largura 1440×900 e 390×844; a **terceira largura, 1100×900**, só nos estados-base (os de layout que muda no corte: Setores
em 2 colunas, Turnos e Itens empilhados, Equipe e hub nas colunas estreitas); a **sidebar recolhida** num estado (`lista-recolhida`). Máscaras (nos dois lados): a
sidebar do shell, o cabeçalho (76) e as imagens (`img`) e o campo `input[readonly]` do link, por tipo de elemento e **nunca por região** (os avatares são por rota no
app e `data:` no protótipo, e o link tem o token do servidor; a moldura, o raio e a inclinação seguem comparados). O estado do seed é o **mundo**, não a página:
`<tela>:lista`, `<tela>:vazio` etc.; abrir o modal é passo.

### 10.1 O mundo visual (relógio 27/11/2026 18:00)

Vocabulário novo em `scripts/visual/vocabulary.mjs` (na tarefa do seed de cada PR): Elisa, Fábio, Gisele e Hugo Teste (os avatares reaproveitam os quatro de
`avatars.json`), o nome de referência `Eva`, os setores ULD (lilás), Carga (pêssego), Operações (azul), Rampa (verde), Hangar (rosa, sem turnos nem itens) e Galpão (azul,
inativo), os destinos Doca Norte, Doca Sul, Armazém 3, Terminal B e Box 7 (inativo), os itens do ULD (sete ativos: Rede de proteção rasgada, Cinta azul enrolada, "Cintas
recolhidas no terminal B para conferência e devolução" (nome longo de propósito), Sacos de proteção, Base de alumínio, Rede de proteção nova, Selos numerados; dois inativos:
Cinta de trava e Etiqueta de teste) e os turnos do ULD (Turno 1 06:00–14:00, Turno 2 14:00–22:00, Turno 3 22:00–06:00, Reforço 12:00–16:00 sobrepondo os dois primeiros,
Madrugada 00:00–06:00 inativo). Contagens fixas: 6 pessoas ativas, 5 setores, 12 turnos, 22 itens, 4 destinos, 2 convites pendentes (Eva, "Operador · Carga", por Ana Teste,
válido até 03/12/2026 às 14:20; e um de Administrador sem nome de referência, por Elisa Teste, até 02/12/2026 às 09:00). Pessoas: Ana Teste e Elisa Teste (admin), Carla (ULD),
Fábio (Carga), Gisele (Operações), Hugo (Rampa) e Diego Teste (inativo). A conta que olha as telas é a Ana (`person: "ana"`).

| Seed (`<tela>:<mundo>`) | Reproduz |
|---|---|
| `destinos:lista`, `destinos:vazio` | os 4 ativos e Box 7 inativo; nenhum destino |
| `setores:lista`, `setores:vazio` | os 5 ativos (ULD 1 pessoa e 0 convites, Carga 1 pessoa e 1 convite, Operações e Rampa 1 pessoa, Hangar 0 e 0) e Galpão; nenhum setor |
| `turnos:lista` | contadores 4, 3, 2, 3, 0 (o `sem-turnos` é o `sector: "Hangar"`) |
| `itens:lista` | contadores 7, 6, 5, 4, 0 e os 2 inativos do ULD (o `sem-itens` é o `sector: "Hangar"`) |
| `equipe:lista`, `equipe:vazio` | as 7 pessoas e os 2 convites; só a Ana e nenhum convite |
| `administracao:dados`, `administracao:primeiro-acesso` | as contagens fixas; sem setores, só a Ana |

O rascunho de `.git/sdd/visual-cadastros/screen-<tela>.mjs` tem um seed por estado: a tarefa troca por estes dez mundos e acrescenta os passos. `modal`, `editar`,
`desativar` etc. usam o mundo `lista`. As 72 cópias do protótipo (36 estados × 2 temas, fora do git; as do hub se chamam `admin-<estado>-<tema>`) já estão no
`proto.config.mjs`; a Etapa 3 só confere que continuam sem sobra de nome.

### 10.2 Pares por tela

Legenda: **eq.** = `equivalence` (a cópia nasce com o modal aberto e, onde há, os campos preenchidos; no app o clique o abre e o passo digita os mesmos valores). Com
passos nos dois lados não há `equivalence` (a ferramenta a recusa). Todo estado de modal roda a 1440 e 390 nos dois temas; os de base também a 1100. O registro que cada
passo clica (Turno 1, Reforço, Selos numerados, Fábio Teste, Eva…) é o que a cópia mostra: a tarefa o confere em `ref/<tela>/<estado>-*` e iguala o passo do app (só Destinos,
Carla Teste e Carga estão confirmados nas medidas).

| Tela | Estado (cópia) | App: passos | Largura |
|---|---|---|---|
| `destinos` | `lista`, `vazio` | a página | 3 |
| | `novo`, `editar`, `desativar` | clicar "Novo destino", "Editar Doca Norte", "Desativar Terminal B" (eq.) | 2 |
| | `repetido` | clicar "Novo destino", digitar "Doca Norte", clicar "Criar destino" (eq.: a cópia já nasce com o erro; o app mostra a resposta do servidor) | 2 |
| `setores` | `lista`, `vazio` | a página | 3 |
| | `lista-recolhida` (escuro, sem cópia própria: a `lista`) | clicar "Alternar menu" no app e "Alternar barra lateral" no protótipo, esperar 900 ms | 1440 |
| | `novo`, `editar`, `repetido` | como em Destinos; no `editar`, o setor que a cópia edita (conferir em `ref/setores/editar-*`) | 2 |
| | `desativar` | clicar "Desativar Hangar" (o único sem pessoa nem convite) (eq.) | 2 |
| | `bloqueado` | clicar "Desativar Carga" (eq.): o aviso e "Ir para Equipe" | 2 |
| `turnos` | `lista`, `sem-turnos` | a página (`sem-turnos` com `sector: "Hangar"`) | 3 |
| | `lista-sem-setas` | a `lista` com `css` que oculta os ↑↓ (`[data-slot="move-buttons"]`), para medir o resto da linha (a presença deles é a D3) | 2 |
| | `novo`, `editar`, `desativar` | clicar "Novo turno" (e digitar os valores da cópia), "Editar Turno 1", "Desativar Reforço" (eq.) | 2 |
| | `sobreposicao` | clicar "Novo turno" e preencher nome e horários da cópia (início `20:00`, fim `02:00`) (eq.: a prévia e o aviso nascem do que se digita) | 2 |
| `itens` | `lista`, `inativos`, `sem-itens` | a página; `inativos` clica o botão "Inativos" nos dois lados | 3 |
| | `lista-recolhida` | como em Setores | 1440 |
| | `novo`, `editar`, `desativar` | clicar "Novo item", "Editar Rede de proteção rasgada", "Desativar Selos numerados" (eq.) | 2 |
| | `outro` | "Novo item", escolher "Outro…" e digitar a unidade da cópia (eq.) | 2 |
| `equipe` | `lista`, `vazio` | a página | 3 |
| | `lista-recolhida` | como em Setores | 1440 |
| | `convidar`, `editar`, `nova-senha`, `desativar`, `cancelar-convite` | clicar "Convidar pessoa", "Editar Carla Teste", "Gerar link de nova senha para Carla Teste", "Desativar Fábio Teste", "Cancelar convite Eva" (eq.) | 2 |
| | `convidar-admin` | app: clicar "Convidar pessoa" e "Administrador"; protótipo: clicar "Administrador" na cópia `convidar` (passos nos dois lados, sem eq.): o setor dá lugar à nota (README, tela 06) | 2 |
| | `convite-gerado`, `nova-senha` | com o `initScript` abaixo; `convite-gerado`: "Convidar pessoa" e "Gerar convite" nos dois lados (o link difere: máscara no `input`) | 2 |
| `administracao` | `dados`, `primeiro-acesso` | a página, contra a cópia **sem a seção de atividade** | 3 |
| | `lista-recolhida` | como em Setores, sobre `dados` | 1440 |

**`initScript` (tarefa de ferramenta pequena, E5):** o protótipo mostra "Compartilhar" sempre (238×52 em `medidas/equipe/convite-gerado-escuro-1440.txt`) e o app só com
`navigator.share`. O estado de tela ganha o campo `initScript` (texto executado antes de qualquer script da página, nos dois lados, por `context.addInitScript`, no mesmo ponto de
`openApp` e `openProto` de `capture.mjs` em que `css` já entra via `addStyleTag`), validado em `screen.mjs` e com teste em `test/visual/screen.test.ts`; `convite-gerado` e
`nova-senha` o usam para definir `navigator.share`. Se a leitura de `capture.mjs` e `pairs.mjs` mostrar que a mudança é maior que isso, o plano declara o desvio (o par sem
"Compartilhar" fica como resíduo de decisão) e diz qual.

**Administração sem a atividade (D1):** o protótipo ainda desenha "Atividade recente". A cópia ganha uma regra de CSS (a troca é feita no `proto.config.mjs`, fora do git)
que oculta o `h2`, o texto e o cartão de eventos, e o `gap` de 56 some junto; a página inteira é comparada, sem máscara de região. Os PNGs de `ref/administracao/` foram
capturados com a seção: a Etapa 5 os regera. Alternativa descartada: um par só da região dos cartões (perderia o espaçamento e o fim da página).

### 10.3 Interações e falhas (passos nos dois lados; `eq.` onde só um lado interage)

| Estado | Passos | `expect` ou prova |
|---|---|---|
| Esc e clique fora, intocado | abrir "Novo destino"; `press Escape`; abrir de novo; clicar no véu | modal fechado, foco no gatilho, nada gravado |
| Esc e clique fora, digitado (D9) | abrir "Novo destino", digitar, `press Escape` (só no app) | abre "Descartar o que você digitou?" (eq.: o protótipo fecha direto, é a D9); "Voltar" mantém o texto |
| Destinos, nome repetido de inativo | digitar "Box 7" e criar | a mensagem leva " Ele está inativo: reative-o na lista." (só no app: `probe`) |
| Setores, prévia e cor | digitar um nome, trocar a cor | a prévia muda nos dois lados (as cópias têm a prévia ao vivo) |
| Turnos, prévia | digitar início e fim | o `<output>` e a faixa hachurada mudam |
| Itens, tipo e "Outro" | clicar "Estoque"; escolher "Outro…" | a ajuda muda; aparece "Outra unidade" |
| Equipe, link | "Convidar pessoa", "Gerar convite", `press Escape` (só no app) | abre "Descartar o link?" (eq.: o protótipo fecha direto, é a D6) |
| Falha de rede | `failRequests` na Server Action (`{ method: "POST", header: "next-action" }`) e criar | o modal fica aberto, o digitado fica, a mensagem de erro aparece (`expect.failedRequests: 1`) |

**Simulações de medida (`css` do estado; "simulação de medida, nunca correção"):** a 390 o ↑↓ do protótipo é de 36 e o do app de 44 (T7): `css` que fixa
`[data-slot="move-buttons"] button` em 36 só para medir o resto da linha de Itens; idem o botão dos Inativos (36 contra 44). O `type="time"` mostra AM/PM conforme o locale do
navegador: a ferramenta não fixa o locale (`capture.mjs` e `audit.mjs` só passam `reducedMotion`) e os dois lados usam o mesmo Chromium, então o AM/PM é igual nos pares.

### 10.4 Piso do pixel e regressão

**Piso** (`/handoff-visual`, Etapa 5): classe 1 (ordem, estrutura, elemento ou texto que falta ou sobra, quebra em outro ponto, bloco com mais de 4 px de diferença, cor ou token que
se vê diferente, contraste, foco, alvo de 44 px, rolagem horizontal) **corrige sempre**; classe 2 (até 4 px numa medida isolada, anti-aliasing, glifo do lucide) é **resíduo
declarado** por região, sem abrir rodada; **teto de 0,5% por par**, acima disso só com as regiões que explicam a diferença listadas, como classe 2 ou decisão do dono. Declarados
desde já como decisão do dono ou desvio, nunca classe 1: o `--danger*`, os ↑↓ dos Turnos (D3), a barra do dia no claro (D7), o texto dos inativos da Equipe (D7), o thumb do
`Segmented` no claro e o campo do link em 16 px (D12), a largura e o véu do Dialog nas telas da F (D5, D10, D11), as confirmações que o protótipo não tem (D6, D9), o `Select`
nativo aberto, o AM/PM do `time`.

**Regressão (a rodar no fim da piloto, antes do PR 1, e de novo se um PR mexer na peça):** só os consumidores do `Dialog` e do `PageHero`; o `--color-scrim` não muda, então
`FilterSheet`, `RequestSheet` e o drawer **não** rodam de novo por causa do véu (só se outro item os tocar).

| Consumidor mexido | Tela dona | Pares a rerodar |
|---|---|---|
| `ConfirmDialog` (o "Apagar comentário?" de `DeleteCommentButton`) | Solicitação completa (F) | `dialogo-apagar-escuro` e `-claro` (a casca e o véu mudam; o desvio D5 é registrado, não corrigido) |
| `CancelRequestDialog` e `CancelReasonForm` (`layout="dialog"`) | Solicitação completa (F) | `dialogo-cancelar-escuro`, `dialogo-cancelar-erro-escuro` e os `-claro` |
| `NewRequestDialog` | Solicitações | sem par (o desenho não chegou, SF-D1): legibilidade com o diálogo aberto |
| `CorrectionForm` ("Descartar a correção?", agora `size="confirm"`) | Passagem de turno | sem par: legibilidade com o diálogo aberto |
| `PasswordResetLinkButton` | Equipe (este lote) | os pares da Equipe (`nova-senha`) |
| `EditDialog` | sai no PR 5 | nenhum |
| `PageHero` (F10) | Passagens | `varias-admin-escuro` e `varias-admin-claro` (`HandoverHistory`) |
| | Passagem de turno | `preenchendo-admin-escuro`/`-claro` (`NewHandover`), `resumo-aguardando-escuro`/`-claro` (`HandoverDetail`) e `corrigir-motivo-escuro`/`-claro` (`CorrectionForm`) |
| | Solicitações | `quadro-varias-admin-escuro` e `-claro` (`RequestsScreen`) |

**Legibilidade** (`visual:audit`, a 1440, 820 e 390, nos dois temas): as seis rotas de `legibilidade.mjs` (`admin`, `admin-setores`, `admin-turnos`, `admin-itens`, `admin-destinos`,
`admin-equipe`) ganham `steps` com o modal aberto, o `alertdialog` e o "Convite gerado"; o contraste não textual abaixo de 3 só é defeito novo se o par não estiver no §2.4.

## 11. Documentos

Por PR (Etapa 9): `ui-registry.md` (entrada por peça nova de `admin/`, exigida por `uiRegistryDoc`, e `Histórico` datado do `Dialog`, `ConfirmDialog`, `PageHero`, `Button`, `Input`,
`NativeSelect`, `Segmented`, `FieldError`, `UserAvatar`, `AvatarStack`, `MoveButtons` e do `SheetHandle` extraído; entradas de `AdminListRow`, `AdminPageHeader`, `EditDialog`,
`SectorSwitcher` e `ChoiceGroup` com o fim); `ui-tokens.md` (`--color-scrim-dialog`, `--hatch`, `pill-row`, `pill-cta`, `accent-danger`, `line`, avatar 48, os tamanhos de 52);
`ui-rules.md` (§6, o Dialog global passa a ter `size` e a folha com alça; `--danger*` deixa de ser só de Solicitações; a seção "Cadastros do admin" com o descarte da D9);
`library-docs.md` (§2: o `alert-dialog` deixa de estar "fora", com o comando do CLI e o `initialFocus`; o parágrafo do Dialog global da F; §22 com o `initScript`);
`architecture.md` (registro com D1 a D12 e as peças); `progress-tracker.md`; `pendencias.md` (P88 resolvida; P82, P23, P24, P25, P32, P85, P86, P96 e P129 com `Atualização`; P137 a P140 como
"Aberto, não triado"); `memory.md`; e, fora do git, o roteiro §2 e §3 depois de cada merge. O walkthrough didático no chat fecha cada PR. O README dos handoffs não vai para o git.

## 12. Riscos

1. **Peças já medidas (R1 do mapa):** `Dialog`, `ConfirmDialog`, `PageHero`, `Input`, `FieldError` e `Segmented` são da F, de Passagens ou do Início. A D5 muda o `Dialog` de fato
   (não é aditiva): a rodada de pares do §10.4 fecha a piloto; o resto entra como prop aditiva. O véu próprio (D10) isola `FilterSheet`, `RequestSheet` e o drawer.
2. **A piloto é grande (R2):** quase toda peça nasce em `destinos`; as tarefas `refactor` e as primitivas (alça, `Dialog`, `alert-dialog`, botões, campo) vêm antes da tela.
3. **Mudança de comportamento disfarçada de visual (R3):** confirmar antes de desativar e antes de descartar, ativos e inativos separados, ↑↓ entre ativos, avisos sem toast, modal no
   lugar do inline. Tarefa de feature, nunca `refactor` (`AGENTS.md`).
4. **E2E e guardas que quebram de propósito (R4):** a lista por PR está no §9.4.
5. **`getAdminOverviewCounts` é do Início (R5):** o hub tem consulta própria (Q12).
6. **`SectorTabs`, teclado e prefetch (R6):** `nav` e links; o `prefetch.spec.ts` (b) prova que o laço não volta.
7. **Ordem alfabética com acento (R7, P24):** vale para as telas novas.
8. **Hidratação e tamanho do cliente (R8):** `DayBar` e os cartões do hub são Server Components; só as prévias, os formulários e as ilhas são cliente; avatares pela rota com cache
   (`avatarUrl`), nunca `data:`.
9. **(R9 e R10 do mapa acabaram):** o `admin_event` (privacidade) e a P23 saíram do lote (D1, D2); a P137 carrega o aviso de LGPD.
10. **Novos:** (a) a D5 contraria a F: o desvio é declarado nos pares dela; (b) diálogo sobre diálogo (foco, `aria-modal`, Esc) é a parte mais fina das D6 e D9 e tem E2E; (c) `type="time"` e
    AM/PM mudam com o locale; (d) a D4 muda a regra que alimenta a passagem (teste de servidor RED e E2E); (e) o `initScript` mexe nas ferramentas visuais (teste em `test/visual/`); (f) pouca
    memória: um servidor e um navegador por vez; (g) a P127 item (7) pode derrubar uma rodada paralela.

**Ordem de entrega e dependência:** PR 1 `destinos` (depende só do merge da F; fecha com os pares do §10.4) → PR 2 `setores` (F1 a F12) → PR 3 `turnos` (cria `SectorTabs`, `DayBar`, `--hatch`, F18) → PR 4
`itens` (consome `SectorTabs`; cria `Segmented lg`, o select e o `collapsible`) → PR 5 `equipe` (consome `Segmented lg` e o select; cria `LinkShareBlock`, remove os antigos) → PR 6 `administracao`
(os cartões apontam para telas já refeitas). Cada PR parte da `main` depois do merge do anterior; o `<base>` de cada um é registrado no `progress.md` do lote. O `initScript` entra no PR 5, antes
dos pares de `convite-gerado`.

## 13. Critério de pronto

**De cada PR:**
- A tela como no §6, com os pares do §10.2 dentro do piso do §10.4 (zero item de classe 1 aberto; teto de 0,5% por par ou a região explicada) e a legibilidade sem defeito novo.
- As peças da §4 registradas (`ui-registry.md`, `uiRegistryDoc` verde) e os guardas verdes.
- Testes por camada (§9): domínio e servidor com a profundidade de hoje; componente só de comportamento, **abaixo do teto de 3 a 4 mil linhas por tela** e sem teste de classe, tamanho,
  espaçamento ou texto fixo; E2E da tela (fluxo, permissão negada e um ou dois erros críticos) e a rota da tela no spec parametrizado de foco, contraste, 44 px e rolagem.
- Revisão por tarefa limpa e revisão final em 3 lentes sem Critical nem Important aberto.
- Portão: `check-types`, `lint`, Vitest em partes (a soma bate com o `git ls-files`), `test:e2e`, `build`, `bun run visual:names --range=main...HEAD` limpo, nenhum arquivo do handoff no git.
- Documentos do §11 e o walkthrough didático no chat.

**Do lote:** os seis PRs mergeados; P88 resolvida e P82, P23, P24, P25, P32, P85, P86, P96 e P129 com `Atualização`; P137 a P140 gravadas; `AdminPageHeader`, `AdminListRow`, `AdminListSkeleton`,
`EditDialog`, `SectorSwitcher` e `ChoiceGroup` removidos; as seis rotas do admin sem uma só classe de layout antigo.

## 14. Pontos que a spec assumiu (o que o README não cobre e nenhuma decisão do dono ou do coordenador cobre; o dono confere na aprovação)

1. **Texto do "Descartar o que você digitou?"** (D9, o README não tem): "O que você digitou neste formulário será perdido." Botões "Voltar" e "Descartar" (`danger-solid`). `dirty` = algum campo difere do valor inicial; voltar ao inicial conta como intocado.
2. **Texto do "Descartar o link?"** (D6): convite, "O link aparece só agora. Se descartar, será preciso cancelar o convite e gerar outro."; nova senha, "O link aparece só agora. Se descartar, gere outro link de nova senha (o anterior deixa de valer)."
3. **"Copiado" (D6):** o botão "Copiar link", o ícone do campo, "Compartilhar" ou o evento `copy` do campo, só se derem certo; X, Esc, clique fora e "Gerar outro convite" seguem a mesma regra.
4. **README contra render:** tile 44, nome do setor 32, raio 22, Setores em 3 colunas a 1440, régua visível no celular, botões de 15 px: vale o render (§2.5).
5. **Mapa contra código:** vale o código: `formatDateAtTimeBR` já existe (o mapa pedia um formato "às"); `Card compact` não existe e não é preciso; o `PendingInviteActions` usa `destructive`, não a cópia do README; o `NewRequestDialog` não usa o `ConfirmDialog`; o `unitLabel` é local de `ItemsAdmin.tsx` e vai para `itemOptions.ts`.
6. **Mensagens de campo do README** ("Informe o nome do setor.", "Início e fim precisam ser horários diferentes.") entram no lugar das de hoje: muda texto, não regra (§5.4).
7. **`alert-dialog`:** o clique no véu não decide, o foco inicial é "Voltar"; se a doc do Base UI não garantir o primeiro, a tarefa ignora `outside-press` e fixa por teste. O pai de um diálogo aninhado fica no lugar, sem escala.
8. **↑↓ dos Turnos:** antes de "Editar", na mesma linha das ações (P138); no pixel, o estado `lista-sem-setas` os oculta para medir o resto.
9. **Barra do dia:** 32 (README) a confirmar por `probe` (a referência sugere 36); o fundo e o raio do bloco de prévia dos Turnos (a referência clara mostra `--background`) também.
10. **Hover do "Desativar":** `--danger` (README), não `--danger-hover`. **Segmented do modal:** trilho `--accent` por `className` (medido 52,51,47), não o `--seg`.
11. **`SectorTabs`:** pílulas soltas (o README as desenha assim), sem thumb deslizante; o setor da URL entra na vista ao montar.
12. **Avatares das listas:** máscara `img` por tipo de elemento (como na F), não por região; inclinação de ±4° alternada pela posição (README), não `avatarTilt(id)`; `AvatarStack` ganha a prop `overlap` (10).
13. **Hub:** os seis avatares são as primeiras pessoas ativas por nome; as bolinhas são os setores ativos por nome.
14. **Administração:** o par é contra a cópia sem a atividade (CSS na cópia), página inteira, sem máscara de região.
15. **Seeds:** dez mundos em vez de um seed por estado do rascunho. **Paginação:** parâmetro `inativos`; Destinos e Equipe com lista única (ativos antes de inativos, como no README).
16. **Inativos recolhidos (Itens):** `<h2>` com `<button>` dentro, `min-h-11` a 390, sem animar a altura. **Foco:** se o gatilho desmonta, vai ao `h1` pelo `headingId`.
17. **Sem setor ativo** em Turnos e Itens: `CadastroEmpty` com "Ir para Setores" (o handoff não desenha; sem par).
18. **`EmptyState`** fica para o Dashboard e o Início; a P140 propõe movê-lo. **P82** só ganha `Atualização` (o resto das telas segue); não vira "Resolvida".
19. **Testes:** a regra de camadas do §9 (aprovada pelo dono) e o teto de linhas; os casos de casca de classe de `dialog.test.tsx` e `touchTargets.test.tsx` e as asserções de geometria do Dialog nos E2E da F são apagados, não reescritos.
20. **Nome do ícone de copiar** ("Copiar o link do campo", com tooltip "Copiar link"): para o `getByRole("button", { name: "Copiar link" })` dos E2E seguir único.
