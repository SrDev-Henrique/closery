# Pendências — Closery

> **Índice único de tudo que está devido e não feito** — defeito, débito, decisão bloqueada.
> Organizado por estado, depois por severidade. Uma pendência **nunca é apagada**: ao mudar de
> estado, ela **muda de seção** e ganha uma `Atualização` datada.

---

## Como adicionar

**Estados** (strings exatas):

| Estado | O que manda fazer |
|---|---|
| `Aberto, não triado` | Triar |
| `Triado, plano pronto` | Implementar |
| `Bloqueado no dono` | Perguntar ao dono (ou ao usuário final) |
| `Teto aceito` | Nada, salvo se o custo mudar |
| `Resolvido` | Nada, é histórico |

**Severidade:** 🔴 Crítico · 🟠 Alto · 🟡 Médio · ⚪ Baixo (o emoji do título é só severidade).

**Ids:** `P<N>` em sequência, nunca renumerados. **Próximo id livre: P182.**

```markdown
#### P999 — Título que nomeia o defeito, não a área 🟠
**Estado:** Aberto, não triado
**Arquivos:** `src/x.ts:12`
**Impacto:** o que quebra, e para quem
**Correção:** o plano — `—` enquanto não triado
**Registrado em:** 2026-11-20
```

---

## Índice

| Id | Título | Sev. | Estado |
|---|---|---|---|
| P1 | Banco Neon não provisionado | 🟠 | Resolvido |
| P2 | Uso da marca LATAM sem autorização confirmada | 🟡 | Bloqueado no dono |
| P3 | Tamanhos do Button abaixo do alvo mínimo de toque | 🟡 | Resolvido |
| P4 | Paleta de gráficos em cinza e sem tokens de status | 🟡 | Resolvido |
| P5 | Glossário do domínio ULD é interpretação, não confirmação | 🟡 | Bloqueado no dono |
| P6 | Login com Apple exige conta paga de desenvolvedor e domínio HTTPS | 🟡 | Bloqueado no dono |
| P7 | Login com Facebook exige app da Meta publicado | 🟡 | Bloqueado no dono |
| P8 | Sem provedor de e-mail, "esqueci a senha" não funciona | 🟠 | Bloqueado no dono |
| P9 | Paleta de gráficos do klauve não foi validada contra as superfícies do shadcn | ⚪ | Resolvido |
| P10 | Credenciais OAuth do Google não criadas | 🟡 | Bloqueado no dono |
| P11 | Sessões abertas de usuário desativado continuam aceitas por /api/auth/* | 🟠 | Resolvido |
| P12 | Tamanhos gerados pelo shadcn abaixo do mínimo de toque | 🟡 | Resolvido |
| P13 | chart-5 ("Outros") quase invisível no tema escuro | 🟡 | Resolvido |
| P14 | Destino perdido no login: depois de entrar a pessoa cai em / | 🟡 | Aberto, não triado |
| P15 | Token bruto do convite gravado em verification.value pelo estado do OAuth | 🟠 | Aberto, não triado |
| P16 | Cookie closery_invite não é limpo depois do cadastro | 🟡 | Resolvido |
| P17 | Tema escuro nunca é ativado | 🟡 | Resolvido |
| P18 | user.role e invite.role sem CHECK no banco | 🟡 | Resolvido |
| P19 | Erro e 404 dentro do app derrubam o shell inteiro | 🟡 | Resolvido |
| P20 | Login social: ajustes antes de ligar | 🟡 | Aberto, não triado |
| P21 | Lacunas do E2E de acesso | 🟡 | Aberto, não triado |
| P22 | Limite de tentativas no piloto: confirmar IP e números | 🟡 | Resolvido |
| P23 | Editar o nome de uma pessoa: falta em /admin/equipe e em /conta | 🟡 | Aberto, não triado |
| P24 | Ordem alfabética das listas do admin ignora acento | 🟡 | Aberto, não triado |
| P25 | Corrida entre cadastro por convite e desativação do setor | 🟡 | Aberto, não triado |
| P26 | Visão geral conta turnos e itens de setores inativos; listas da Fase 3 precisam filtrar setor ativo | 🟡 | Resolvido |
| P27 | Guardas de teste aceitam menos do que deveriam | 🟡 | Resolvido |
| P28 | Formulários de criação perdem o texto digitado ao remontar | ⚪ | Aberto, não triado |
| P29 | Acessibilidade da Equipe e da paginação | 🟡 | Resolvido |
| P30 | Regra de convite pendente duplicada em 6 lugares | 🟡 | Aberto, não triado |
| P31 | Higiene de testes e refatorações pequenas da Fase 2 | ⚪ | Aberto, não triado |
| P32 | Mensagens no feminino e select vazio sem setor ativo | ⚪ | Aberto, não triado |
| P33 | Dois runners de Server Action quase iguais (admin e passagem) | ⚪ | Resolvido |
| P34 | "Sem passagem" usa os horários atuais do turno e some com o turno desativado | 🟡 | Aberto, não triado |
| P35 | Cartão "Passagem para confirmar" não tem teto de idade | 🟡 | Aberto, não triado |
| P36 | Dois operadores no mesmo rascunho: o último a salvar vence, sem aviso | 🟡 | Aberto, não triado |
| P37 | Setor inativo: o resumo oferece Confirmar e Corrigir que sempre falham | 🟡 | Resolvido |
| P38 | Rascunho com mais de 31 dias é editável no domínio, mas inalcançável pela interface | ⚪ | Aberto, não triado |
| P39 | Defesa em profundidade no banco da passagem | ⚪ | Aberto, não triado |
| P40 | Higiene de refatoração da Fase 3 | ⚪ | Resolvido |
| P41 | Higiene de testes da Fase 3 | ⚪ | Aberto, não triado |
| P42 | Guardas de Server Action: varredura de exports por lista negra e exceção do convite no arquivo inteiro | 🟡 | Aberto, não triado |
| P43 | Limites conhecidos do rascunho: item inativo e preenchimento de zeros | ⚪ | Aberto, não triado |
| P44 | Detalhe rápido das solicitações depende do cabeçalho next-url | ⚪ | Aberto, não triado |
| P45 | Trocar de setor em /solicitacoes perde os filtros da URL | 🟡 | Resolvido |
| P46 | Cartão movido para uma coluna aberta e truncada some até a revalidação | ⚪ | Resolvido |
| P47 | X só com ícone do EditDialog continua sem tooltip | ⚪ | Resolvido |
| P48 | Refatorações da Fase 4 para o início da Fase 5 | 🟡 | Resolvido |
| P49 | Higiene de testes da Fase 4 | ⚪ | Aberto, não triado |
| P50 | UX das solicitações: intervalo vazio, "Carregar mais" como link e contrato das escolhas | ⚪ | Resolvido |
| P51 | Defesa em profundidade no banco das solicitações | ⚪ | Aberto, não triado |
| P52 | Desempenho: a CTE `last` das abertas na entrega varre todo o histórico do setor | ⚪ | Aberto, não triado |
| P53 | Item que muda de unidade ou de tipo no período não é tratado pelo dashboard | 🟡 | Aberto, não triado |
| P54 | Erro do detalhe rápido aparece fora do Sheet | ⚪ | Resolvido |
| P55 | Helpers do E2E repetidos nos quatro specs antigos e em helpers.ts | ⚪ | Aberto, não triado |
| P56 | Destino além do teto de 200 escolhas cai do filtro de /solicitacoes | ⚪ | Resolvido |
| P57 | Índices do dashboard só sob medição no Neon | ⚪ | Aberto, não triado |
| P58 | A cor das situações do anel não separa em daltonismo | ⚪ | Aberto, não triado |
| P59 | O CSV se monta inteiro em memória | ⚪ | Aberto, não triado |
| P60 | Duplicações da Fase 5 para um commit só de refatoração | ⚪ | Aberto, não triado |
| P61 | Ajustes de UX da Fase 5 | ⚪ | Aberto, não triado |
| P62 | A `main` não tem proteção: push direto vira deploy sem CI | 🟠 | Aberto, não triado |
| P63 | Comportamento na Vercel só se confirma no primeiro deploy | 🟡 | Aberto, não triado |
| P64 | Aprovação da empresa (LGPD) pendente e /privacidade em rascunho | 🟠 | Aberto, não triado |
| P65 | Riscos aceitos do Hobby e do Neon Free no piloto | 🟠 | Aberto, não triado |
| P66 | Passkeys presas ao host *.vercel.app | 🟡 | Aberto, não triado |
| P67 | Fechar a aba com o salvamento automático na fila perde o que não foi salvo | 🟡 | Aberto, não triado |
| P68 | Sentry sem source maps e com +67 KB gzip de JS no cliente | ⚪ | Aberto, não triado |
| P69 | scrubEvent só limpa padrões conhecidos da mensagem de erro | 🟡 | Aberto, não triado |
| P70 | Alvos de toque medidos só no Chromium emulado | ⚪ | Aberto, não triado |
| P71 | Sem instalação como app (manifest e ícones) | ⚪ | Aberto, não triado |
| P72 | Tempo de preenchimento da passagem sem medição automática | ⚪ | Aberto, não triado |
| P73 | Suíte do Vitest lenta e teste de migração com timeout sob carga | ⚪ | Aberto, não triado |
| P74 | admin:invite não mostra quantos administradores ativos existem | ⚪ | Aberto, não triado |
| P75 | Next imprime o erro não tratado inteiro no log da Vercel | 🟡 | Aberto, não triado |
| P76 | Gerar link de nova senha não deixa registro de quem gerou | 🟡 | Aberto, não triado |
| P77 | Redefinição e desativação não apagam passkeys | 🟡 | Aberto, não triado |
| P78 | createPasswordResetLink não é atômico | ⚪ | Aberto, não triado |
| P79 | React Compiler desiste do SignInPanel inteiro | ⚪ | Aberto, não triado |
| P80 | Nenhum guarda impede script de importar logServerError ou Sentry | ⚪ | Aberto, não triado |
| P81 | `next dev` dá 404 nas páginas fora do grupo (app) por causa do slot @detalhe | 🟡 | Resolvido |
| P82 | Telas sem desenho novo ficam no layout antigo sem prazo: Conta, Administração, entrada, privacidade, erro e 404 | 🟡 | Aberto, não triado |
| P83 | Hover e estado aberto com bg-muted somem dentro de card, Dialog e Sheet | 🟡 | Resolvido |
| P84 | Borda dos campos no tema claro tem 1,36:1, abaixo de 3:1 | 🟡 | Aberto, não triado |
| P85 | Segmento marcado do seletor de setor tem pouco contraste no claro (thumb 1,32:1) | 🟡 | Aberto, não triado |
| P86 | Setas do seletor de setor trocam de setor a cada passo, recarregam a tela e perdem o foco | 🟡 | Aberto, não triado |
| P87 | Crossfade de cor do cartão do turno provavelmente não roda, e a transição da troca de tema não foi conferida | ⚪ | Aberto, não triado |
| P88 | Lista de Setores não mostra a cor de cada setor | ⚪ | Resolvido |
| P89 | "Agora não" do cartão de convite não dá retorno durante o envio | ⚪ | Aberto, não triado |
| P90 | Foco fraco fora dos cartões coloridos, sem indicador no alto contraste do Windows, e borda de erro abaixo de 3:1 no escuro | 🟡 | Aberto, não triado |
| P91 | Variantes destructive sem uso ficam fora do guarda de contraste, e o hover do Badge reprova | ⚪ | Aberto, não triado |
| P92 | Avatares em data URI pesam de 12 a 38 KB e saem duas vezes na página | ⚪ | Resolvido |
| P93 | Satoshi não tem os glifos ª e º | ⚪ | Aberto, não triado |
| P94 | Id de quem salvou o rascunho vai ao navegador sem uso | ⚪ | Aberto, não triado |
| P95 | global-error ignora o tema e as fontes | ⚪ | Aberto, não triado |
| P96 | Início do admin roda 6 contagens a cada carga só para decidir o cartão de convite | ⚪ | Aberto, não triado |
| P97 | uiRegistryDoc não varre src/components/app-shell | ⚪ | Aberto, não triado |
| P98 | Guarda de cor crua não varre .ts, prefixos direcionais nem // dentro de string | ⚪ | Aberto, não triado |
| P99 | Avatar de quem confirmou aparece mesmo quando o nome não é achado ("outra pessoa") | ⚪ | Aberto, não triado |
| P100 | No setor verde (Eco) o bloco "Confirmada" se destaca pouco | ⚪ | Aberto, não triado |
| P101 | No next dev o Strict Mode pode tirar a classe do tema do html | ⚪ | Aberto, não triado |
| P102 | Build e redeploy dependem do Fontshare no ar e com o mesmo arquivo | 🟡 | Aberto, não triado |
| P103 | Borda da amostra marcada do SectorColorChoice provada sem passar pelo CSS gerado | ⚪ | Aberto, não triado |
| P104 | suggestColorForNewSector conta as cores em JS, contra a regra de agregação no SQL | ⚪ | Aberto, não triado |
| P105 | Higiene de testes do visual novo | ⚪ | Aberto, não triado |
| P106 | Sobras de código do visual novo: "use client" sem hook, valores repetidos e mensagens | ⚪ | Aberto, não triado |
| P107 | Mapas do roteiro citam o --destructive de antes do ajuste AA | ⚪ | Aberto, não triado |
| P108 | Setor rosa tem a mesma cor do cartão "Convide sua equipe" | ⚪ | Aberto, não triado |
| P109 | Estado accent sobre fundo accent: o trilho do BarList some no hover da linha e o hover do "Agora não" do PasskeyOffer quase não se vê no escuro | 🟡 | Aberto, não triado |
| P110 | visual:pairs semeia uma vez por estado e guarda o número velho do par que falha | 🟡 | Aberto, não triado |
| P111 | Ferramentas visuais com diagnóstico enganoso e recusas que faltam | ⚪ | Aberto, não triado |
| P112 | check-names --range confere só o diff líquido da branch, não cada commit | 🟡 | Aberto, não triado |
| P113 | Um termo da lista de nomes já está na main, em cinco arquivos do PR A | ⚪ | Aberto, não triado |
| P114 | As cópias do protótipo baixam as fontes da rede a cada captura | ⚪ | Aberto, não triado |
| P115 | Os guardas dos documentos não recusam uma cerca de código solta | ⚪ | Aberto, não triado |
| P116 | A memória de 2 s do SectorColorFade se arma em qualquer desmontagem | ⚪ | Aberto, não triado |
| P117 | Testes e sondas do PR B que provam menos do que dizem | ⚪ | Aberto, não triado |
| P118 | A skill handoff-visual, os modelos e o library-docs §23 divergem das regras em pontos de texto | ⚪ | Resolvido |
| P119 | O guarda de hidratação reprova o /dashboard às vezes, com um id do gráfico de estoque gerado no cliente | 🟡 | Resolvido |
| P120 | Passagens (C) mergeada sem fechar: divergências do handoff e testes perdidos | 🟠 | Resolvido |
| P121 | Passagem de turno (D) pela metade: Resumo, Corrigir e Corrigir com motivo do handoff não foram feitos | 🟠 | Resolvido |
| P122 | Solicitações, Solicitação completa e Dashboard (E, F e G) não foram redesenhados | 🟠 | Aberto, não triado |
| P123 | Ambiente de medição visual quebrado: relógio no código de produção, seeds trocados e configurações erradas | 🟡 | Resolvido |
| P124 | A lista de nomes proibidos foi enfraquecida e não cobre os textos dos protótipos #4 a #6 | 🟠 | Resolvido |
| P125 | Abaixo de 860px o shell hidrata com o erro #418 e refaz a árvore no cliente | 🟠 | Resolvido |
| P126 | O avatar de quem está logado vai embutido em toda página do shell | 🟡 | Resolvido |
| P127 | Pontas soltas do fechamento de Passagens | 🟡 | Aberto, não triado |
| P128 | Corrigir com motivo: a saída pelo shell e pelo voltar do navegador descarta a correção sem confirmação | 🟡 | Aberto, não triado |
| P129 | Pontas soltas da Passagem de turno refeita | 🟡 | Aberto, não triado |
| P130 | Observação do recebimento: sair da tela descarta o texto digitado sem confirmação | 🟡 | Aberto, não triado |
| P131 | Pontas soltas da Solicitações refeita | 🟡 | Aberto, não triado |
| P132 | E2E (y) de Solicitações: a coluna do Quadro sai sem `--column` em algumas execuções do CI | 🟠 | Aberto, não triado |
| P133 | No preview, sair por um link com o motivo ou um comentário digitado descarta o texto sem confirmação | 🟡 | Aberto, não triado |
| P134 | O app oferece "Cancelar solicitação" numa solicitação Entregue e o protótipo do handoff não | ⚪ | Aberto, não triado |
| P135 | A F fechou sem o passe de pixel consolidado | 🟡 | Aberto, não triado |
| P136 | Pontas soltas da Solicitação completa refeita | 🟡 | Aberto, não triado |
| P137 | As cores de turno do handoff do Dashboard reprovam o guarda da paleta dos gráficos | 🟡 | Aberto, não triado |
| P138 | O restyle do Dashboard saiu sem o passe de pixel e com pontas soltas do handoff | 🟡 | Aberto, não triado |
| P139 | "Confirmar senha nova" e a checagem de tamanho no cliente não entraram em Redefinir senha | 🟡 | Aberto, não triado |
| P140 | A página do convite não mostra o avatar de quem convidou, e o /bem-vindo e a PasskeyOffer ficaram como estavam | 🟡 | Aberto, não triado |
| P141 | Tile de status duplicado e logos dos provedores com cor crua fora do alcance do guarda | ⚪ | Aberto, não triado |
| P142 | As telas de acesso saíram sem o passe de pixel | 🟡 | Aberto, não triado |
| P143 | Funcionalidades dos handoffs adiadas para depois do MVP | 🟡 | Aberto, não triado |
| P144 | A Conta saiu sem o que o dono cortou (sessões ativas e editor de avatar) e com três desvios do handoff | 🟡 | Aberto, não triado |
| P145 | Pontas soltas da Privacidade, do Erro e da Conta: raios arbitrários, cabeçalho a 320px, import cruzado e ilha de cliente | ⚪ | Aberto, não triado |
| P146 | Privacidade, Erro e Conta saíram sem o passe de pixel | 🟡 | Aberto, não triado |
| P147 | O Recharts ficou sem consumidor nas telas e continua instalado | ⚪ | Aberto, não triado |
| P148 | O `--bar` do handoff fica abaixo de 3:1 de objeto gráfico sobre o cartão | 🟡 | Aberto, não triado |
| P149 | O chip de setor do MetricCard ainda não tem a bolinha de cor do handoff | ⚪ | Aberto, não triado |
| P150 | Os estados `vazio` de Setores, Equipe e Administração dos Tweaks não são literalmente vazios | ⚪ | Aberto, não triado |
| P151 | O painel de Tweaks só tem estados da Ana: faltam o colega, a troca de pessoa, o convite válido e a página "Algo deu errado" | 🟡 | Aberto, não triado |
| P152 | O `resetVariable` apaga passkeys e convites criados à mão a cada estado, e a "Atividade recente" da Administração não tem estado | ⚪ | Aberto, não triado |
| P153 | O `updateUser` do Better Auth ainda aceita `name` sem a validação de 1 a 40 do perfil | ⚪ | Aberto, não triado |
| P154 | O cadastro por convite não limita o nome e o perfil o limita a 40 | ⚪ | Aberto, não triado |
| P155 | A corrida do avatar só é provada em sequência no SQL, não com duas conexões de verdade | 🟡 | Aberto, não triado |
| P156 | A imagem do avatar de outras pessoas fica velha até uma navegação completa depois que elas o trocam | ⚪ | Aberto, não triado |
| P157 | O catálogo de cabelo usa 30 das 63 variantes do DiceBear notionists | ⚪ | Aberto, não triado |
| P158 | A combinação de avatar de quem foi desativado continua reservada | ⚪ | Aberto, não triado |
| P159 | O painel de Tweaks não monta no grupo `(foco)`: com o perfil da Ana por completar, o painel some | 🟡 | Resolvido |
| P160 | Trocar o nome pelo perfil reescreve a autoria histórica sem rastro | 🟡 | Aberto, não triado |
| P161 | A rota do avatar custa duas consultas por imagem a cada navegação | ⚪ | Aberto, não triado |
| P162 | O rascunho do Onboarding não é persistido: a etapa inicial deriva dos dados e quem parou em Convites volta à Revisão | ⚪ | Aberto, não triado |
| P163 | O link do convite só existe no momento da criação: depois de recarregar, a lista do Onboarding só oferece Cancelar | ⚪ | Aberto, não triado |
| P164 | O Onboarding só exclui de verdade antes da conclusão: depois é Desativar no painel | ⚪ | Aberto, não triado |
| P165 | A Web Share API não existe em todo navegador de computador: o convite do Onboarding recua para copiar | ⚪ | Aberto, não triado |
| P166 | A migração `0007` marca a configuração como concluída em qualquer banco que tenha um setor, mesmo incompleto | ⚪ | Aberto, não triado |
| P167 | O portão do administrador custa uma consulta por requisição para ler a configuração inicial, que depois de concluída nunca muda | ⚪ | Aberto, não triado |
| P168 | Os rótulos da Revisão do Onboarding divergem do handoff: "Confirmar e continuar" no lugar de "Confirmar e salvar" | ⚪ | Aberto, não triado |
| P169 | De 860 a 1239 px o Onboarding empilha os formulários por container query e o "Ir para …" da Revisão ficou mais discreto: o protótipo não cobre essa faixa | ⚪ | Aberto, não triado |
| P170 | Os selects do admin (Equipe, Itens e Solicitações) ainda usam o `<select>` nativo, fora do padrão do `Select` do app | 🟡 | Aberto, não triado |
| P171 | Depois do primeiro acesso ninguém muda o nome de uma pessoa | ⚪ | Aberto, não triado |
| P172 | O diálogo do avatar da Conta tem duas diferenças em relação ao handoff: "Remover" e o texto "Avatar em uso" | ⚪ | Aberto, não triado |
| P173 | Demo: as contas criadas por visitantes nunca saem, e o teto de 300 contas é brando | ⚪ | Aberto, não triado |
| P174 | Demo: quem se cadastra vê nome e e-mail dos outros e pode desativar ou mudar o papel de contas que não são do mundo inventado | ⚪ | Aberto, não triado |
| P175 | Demo: a conta de visitante é compartilhada, então um visitante derruba as sessões dos outros | ⚪ | Aberto, não triado |
| P176 | O cron do reset da demo também existe no projeto de produção (um `vercel.json` só) e lá só responde 404 | ⚪ | Aberto, não triado |
| P177 | O guarda de "banco de dev" do `demo:seed` é um prefixo de host fixo no código, e a rota de reset não tem guarda de host | ⚪ | Aberto, não triado |
| P178 | Nas Sessões ativas, o "último acesso" só anda uma vez por dia e a lista corta em 50 sem avisar | ⚪ | Aberto, não triado |
| P179 | Demo: a recusa de encerrar sessões da conta protegida só tem teste de unidade, sem E2E no segundo servidor | ⚪ | Aberto, não triado |
| P180 | O contador de quantidade corta números de 4 dígitos ou mais: "99999" aparece pela metade | 🟡 | Aberto, não triado |
| P181 | No celular de verdade, o teclado pode cobrir o rodapé do modal preso embaixo: só a janela curta foi provada | ⚪ | Aberto, não triado |

---

## 1. Aberto, não triado

#### P14 — Destino perdido no login: depois de entrar a pessoa cai em / 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/proxy.ts` · `src/components/auth/SignInPanel.tsx`
**Impacto:** o proxy manda para `/entrar` sem guardar a rota pedida; depois do login a pessoa cai em `/`, mesmo vindo de um link para outra página.
**Correção:** — (opção: parâmetro de retorno validado (só caminho relativo da mesma origem) lido pelo `SignInPanel` — Fase 3)
**Registrado em:** 2026-11-20

#### P15 — Token bruto do convite gravado em verification.value pelo estado do OAuth 🟠
**Estado:** Aberto, não triado
**Arquivos:** `src/components/auth/InviteSignup.tsx` · `src/lib/auth/createAuth.ts`
**Impacto:** `errorCallbackURL: /convite/<token>` com `storeStateStrategy` "database" grava o token bruto em `verification.value`; fica até 7 dias se o fluxo for abandonado.
**Correção:** — (opção: rota de erro sem token ou `account.storeStateStrategy: "cookie"`)
**Registrado em:** 2026-11-20

#### P20 — Login social: ajustes antes de ligar 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/lib/auth/createAuth.ts` · `src/components/auth/SignInPanel.tsx` · `src/components/auth/InviteSignup.tsx`
**Impacto:** depende de P10 e P7. Erros antes do `state` (`state_not_found`, `invalid_callback_request`) caem na página padrão `/api/auth/error`, em inglês; os botões podem ficar travados ao voltar do provedor pelo bfcache; tokens OAuth ficam em texto puro em `account`.
**Correção:** — (opção: configurar `onAPIError.errorURL = "/entrar"`; handler `pageshow` com `persisted` que zera `pending`; `account.encryptOAuthTokens: true`)
**Registrado em:** 2026-11-20

#### P21 — Lacunas do E2E de acesso 🟡
**Estado:** Aberto, não triado
**Arquivos:** `e2e/auth.spec.ts`
**Impacto:** o cenário "desativado" não afirma a ausência de cookie de sessão; login por passkey depois da desativação não é testado; o caminho do autofill de passkey não tem E2E.
**Correção:** — (opção: acrescentar as três verificações ao E2E)
**Registrado em:** 2026-11-20

#### P23 — Editar o nome de uma pessoa: falta em /admin/equipe e em /conta 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/features/admin/people.ts` · `src/components/admin/team/PersonForm.tsx` · `src/app/(app)/conta/page.tsx`
**Impacto:** o nome vem do cadastro por convite e ninguém o corrige depois: nome digitado errado fica na lista da Equipe, na saudação e nas passagens futuras; nem a pessoa (em `/conta`) nem o administrador (em `/admin/equipe`) têm tela para isso.
**Correção:** — (opção: `renamePerson` no domínio com auditoria quando a Fase 3 passar a citar o nome nas passagens; campo "Nome" no diálogo "Editar pessoa" para o admin e em `/conta` para a própria pessoa)
**Registrado em:** 2026-11-21
**Atualização (2026-12-03):** adiada para depois do MVP (P143): o handoff da Equipe não desenha o campo "Nome" em "Editar pessoa", e a trilha de restyle do MVP não muda funcionalidade.

#### P24 — Ordem alfabética das listas do admin ignora acento 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/features/admin/people.ts` · `src/features/admin/sectors.ts` · `src/features/admin/destinations.ts`
**Impacto:** com collation `C.UTF-8`, `lower(name)` ordena por ponto de código: nomes com inicial acentuada (Á, É, Ó) vão para o fim das listas e da escolha de setor.
**Correção:** — (opção: `ORDER BY name COLLATE "pt-BR-x-icu"` se o Neon tiver ICU, ou coluna normalizada sem acento)
**Registrado em:** 2026-11-21
**Atualização (2026-11-24):** a Fase 4 repete o padrão nas escolhas de /solicitacoes (`listActiveDestinations`, `listFilterDestinations` e `listRequestCreators` em `src/features/requests/choices.ts` ordenam por `lower(name)` na collation C.UTF-8: "Área 1" sai depois de "Doca 3"); a correção, quando vier, vale para as duas.
**Atualização (2026-11-25):** a Fase 5 repete o padrão nas listas do dashboard (Controles e Estoque ordenam por `lower(sector.name)`, o filtro de itens de /passagens e de /solicitacoes e as colunas do CSV também); a correção, quando vier, vale para todas.

#### P25 — Corrida entre cadastro por convite e desativação do setor 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/features/invites/inviteQueries.ts` (`consumeInvite`) · `src/features/admin/sectors.ts` (`setSectorActive`)
**Impacto:** `consumeInvite` roda no hook `user.create.before`, fora do INSERT do usuário: há uma janela de milissegundos em que `setSectorActive(false)` vê 0 pessoas e 0 convites pendentes e o novo operador cai num setor inativo.
**Correção:** — (opção: acrescentar `sector.active` ao WHERE de `consumeInvite` para convites de operador, falhando fechado; ou aceitar e registrar)
**Registrado em:** 2026-11-21

#### P28 — Formulários de criação perdem o texto digitado ao remontar ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/admin/shifts/ShiftsAdmin.tsx:79` · `src/components/admin/items/ItemsAdmin.tsx`
**Impacto:** a `key` de remontagem do formulário de criar muda após ações não relacionadas (em Turnos a chave inclui os padrões, que mudam ao desativar, reativar ou mover; em Itens usa `page.total`) e zera o que a pessoa estava digitando. Baixa frequência.
**Correção:** — (opção: chave só do que realmente exige reiniciar o formulário, ou reiniciar por evento de sucesso da própria criação)
**Registrado em:** 2026-11-21

#### P30 — Regra de convite pendente duplicada em 6 lugares 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/features/invites/inviteQueries.ts` (`consumeInvite`, `cancelInvite`) · `src/features/admin/teamInvites.ts` (`pendingWhere`) · `src/features/admin/sectors.ts:42` · `src/features/admin/overview.ts:45` · `inviteState` (JS)
**Impacto:** a definição de "convite pendente" (não consumido, não cancelado, não expirado) está copiada em seis pontos; mudar uma exige lembrar das outras e o risco é divergirem em silêncio.
**Correção:** — (opção: um helper SQL único de "pendente" usado pelas consultas e pelo `inviteState` em JS, com teste de paridade)
**Registrado em:** 2026-11-21

#### P31 — Higiene de testes e refatorações pequenas da Fase 2 ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/db/schema/migration0002.test.ts` (harness) · `src/db/schema/sectors.test.ts` (`sqlState`) · testes de CHECK de papel · `ConfirmDialog` · `nameTakenFailure` · `PageSkeleton` · limite de toasts · `e2e/cadastros.spec.ts`
**Impacto:** o comentário do harness de migração afirma paridade com `db:migrate`, que na prática roda tudo numa transação; falta o caso de papel desconhecido em `invite`; os testes de CHECK não iteram `ROLES`; os helpers `sqlState` deveriam ser `sqlErrorOf`; `ConfirmDialog` não reaproveita `useAdminAction`; `nameTakenFailure` e `PageSkeleton` estão duplicados; o limite de toasts está duplicado; os helpers do E2E se repetem.
**Correção:** — (opção: um commit de refatoração separado, com testes verdes antes e depois, nunca junto de feature)
**Registrado em:** 2026-11-21

#### P32 — Mensagens no feminino e select vazio sem setor ativo ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/admin/ActiveToggleButton.tsx` · `src/components/admin/team/PersonForm.tsx`
**Impacto:** `ActiveToggleButton` fixa o masculino (`${entity} desativado/reativado`): serve para Setor, Turno, Item e Destino, mas erra a concordância com uma entidade feminina futura (ex.: Pessoa → "Pessoa desativada."), então não pode ser reaproveitado na Equipe; com nenhum setor ativo o select de setor do operador aparece vazio.
**Correção:** — (opção: gênero como parâmetro do botão; com 0 setores ativos, mostrar a explicação e o atalho para Setores como no `InviteForm`)
**Registrado em:** 2026-11-21

#### P34 — "Sem passagem" usa os horários atuais do turno e some com o turno desativado 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/features/handovers/history.ts`
**Impacto:** o par (turno × dia) "sem passagem" é calculado com os horários e o estado atuais do turno e só existe a partir do dia em que o turno foi criado: mudar o horário de um turno reescreve o passado e desativar um turno some com os "sem passagem" dele (nada guarda quando ele esteve ativo). O dashboard da Fase 5 herda a mesma definição.
**Correção:** — (opção: aceitar no MVP; se o piloto ou o dashboard exigirem, guardar o histórico de horários e de atividade do turno)
**Registrado em:** 2026-11-21
**Atualização (2026-11-25):** o dashboard da Fase 5 herdou a definição de propósito: "Esperadas" e "Sem passagem" saem da mesma `historySource` da lista (`/passagens`) e do CSV, então os três concordam, mas todos usam os horários e o estado atuais do turno. Quando a P34 for corrigida, a correção vale para os três de uma vez.
**Atualização (2026-11-28):** o visual de Passagens passou a exibir na linha o horário do turno (`shiftStartsAt`/`shiftEndsAt` em `HistoryRow`), lido das colunas atuais de `shift`. É o horário **de agora**, não o da época da passagem: a pendência continua aberta, e a correção futura vale também para o dashboard e o CSV.
**Atualização (2026-12-01):** o resumo da passagem (T17) mostra o horário atual do turno ao lado do nome do snapshot (`shiftStartsAt` em `src/features/handovers/summary.ts`: "não há snapshot de horário"). A pendência continua aberta, e a correção futura vale também para o resumo.

#### P35 — Cartão "Passagem para confirmar" não tem teto de idade 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/features/handovers/home.ts` (`getHomeHandovers`)
**Impacto:** uma passagem entregue há semanas e nunca confirmada continua no topo do Início até alguém confirmar; o cartão mostra a data e a hora da entrega, e o histórico a marca "não confirmada" quando surge uma mais nova.
**Correção:** — (opção: se o piloto mostrar ruído, um teto de 72 h entra como mudança de uma linha na consulta do cartão)
**Registrado em:** 2026-11-21

#### P36 — Dois operadores no mesmo rascunho: o último a salvar vence, sem aviso 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/features/handovers/draft.ts` · `src/components/passagens/useHandoverAutosave.ts`
**Impacto:** dois operadores digitando o mesmo campo do mesmo rascunho ao mesmo tempo: o último a salvar sobrescreve o outro por campo, sem aviso de conflito (sem tempo real, spec §6.1); "Último salvamento às HH:mm por {nome}" mostra quem mexeu por último.
**Correção:** - (opção: só se o piloto mostrar perda: versão por campo com aviso "{nome} alterou este campo", ou tempo real)
**Registrado em:** 2026-11-21
**Atualização (2026-11-28):** o histórico agora mostra "Rascunho salvo às HH:MM por {nome}" na linha (com o avatar de quem salvou), lendo `updated_at`/`updated_by` só das 20 linhas da página. O conflito entre dois operadores continua sem aviso: a pendência segue aberta, agora com o "quem mexeu por último" visível.
**Atualização (2026-12-01):** a Passagem de turno refeita (D) não muda o caso: o "Último salvamento às HH:MM por {nome}" continua visível no `AutosaveIndicator`, e dois operadores no mesmo campo seguem sem aviso de conflito.

#### P38 — Rascunho com mais de 31 dias é editável no domínio, mas inalcançável pela interface ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/handovers/shiftSuggestion.ts` (`resolveHandoverTarget`) · `src/components/passagens/HistoryRowItem.tsx` · `src/components/passagens/NewHandover.tsx`
**Impacto:** um rascunho antigo continua editável e entregável no domínio (F3-8b), mas nenhuma tela ou URL o abre: o histórico não oferece o link fora da janela, `/passagens/{id}` de um rascunho redireciona para `/passagens/nova` e ali a data antiga é descartada em favor do turno sugerido.
**Correção:** — (opção: abrir rascunhos antigos pelo id em `/passagens/{id}?editar=1`, ou expirá-los de propósito)
**Registrado em:** 2026-11-21

#### P39 — Defesa em profundidade no banco da passagem ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/db/schema/handovers.ts` · `drizzle/0003_*.sql`
**Impacto:** nenhum caminho do domínio mistura setores, mas o banco não impede: passagem, itens e correções não compartilham o setor por chave composta, e `confirmation_note` fora do CHECK permite nota solta em rascunho ou entregue (só a fixture impede).
**Correção:** — (opção: migração aditiva com FKs compostas (setor) e `confirmation_note` no CHECK `state_consistent`)
**Registrado em:** 2026-11-21

#### P41 — Higiene de testes da Fase 3 ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/db/schema/migration0003.test.ts` · `src/features/handovers/schemas.test.ts` · `src/features/handovers/history.test.ts` · `src/components/passagens/HandoverHistory.test.tsx`
**Impacto:** o teste de FK-restrict do setor não isola a FK da passagem; faltam casos-limite de `correctHandoverSchema` e da correção no limite; o desempate de setor não tem teste; o teste de clamp de página é fraco.
**Correção:** — (opção: reforçar cada um num commit só de testes)
**Registrado em:** 2026-11-21

#### P42 — Guardas de Server Action: varredura de exports por lista negra e exceção do convite no arquivo inteiro 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/app/actionsGuards.test.ts` · `test/actionGuards.ts` · `src/app/(auth)/convite/[token]/actions.ts`
**Impacto:** a varredura de exports proíbe um conjunto conhecido (lista negra) em vez de permitir só o esperado; a exceção do convite vale para o arquivo todo, então uma action nova ali escaparia da guarda de sessão.
**Correção:** — (opção: allowlist por export, com a exceção só para a action de convite)
**Registrado em:** 2026-11-21

#### P43 — Limites conhecidos do rascunho: item inativo e preenchimento de zeros ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/handovers/draft.ts` · `src/features/handovers/formState.ts` · `src/components/passagens/HandoverFields.tsx`
**Impacto:** a linha de um item desativado depois de salva no rascunho some do formulário mas é entregue com o valor; o preenchimento com zero na entrega não respeita o teto de 200 itens da lista.
**Correção:** — (opção: aceitar no MVP; ou mostrar a linha inativa no rascunho e limitar itens por setor)
**Registrado em:** 2026-11-21

#### P44 — Detalhe rápido das solicitações depende do cabeçalho next-url ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.tsx` · `src/app/(app)/layout.tsx`
**Impacto:** a rota interceptada só abre o Sheet quando a requisição chega com o cabeçalho `next-url`; um CDN ou proxy que o descarte (ou que cacheie a resposta sem `Vary`) faz o clique abrir a página completa. Sem perda de dados: a página completa tem tudo, só perde o "sem sair da tela".
**Correção:** — (opção: conferir na Vercel, na Fase 6, que o `Vary: next-url` passa; se não passar, aceitar a página completa como fallback)
**Registrado em:** 2026-11-24
**Atualização (2026-11-27):** o PR B trocou o `@detalhe/[...catchAll]` pelo espelho por segmento (P81, `library-docs.md §14`). A interceptação `(.)solicitacoes/[id]` não mudou e continua dependendo do cabeçalho `next-url`: a pendência segue aberta.
**Atualização (2026-12-02):** a F (branch `feat/visual-solicitacao-detalhe-refeita`) refez o preview (painel solto no desktop e bottom sheet no celular, `RequestSheet`, `RequestSheetDetail`, `error.tsx` do slot) e **não** mexeu na interceptação: a rota `@detalhe/(.)solicitacoes/[id]` continua dependendo do cabeçalho `next-url`, e a página completa continua o fallback sem perda de dados. A pendência segue aberta; a conferência do `Vary: next-url` na Vercel continua devida.

#### P49 — Higiene de testes da Fase 4 ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/admin/runAction.test.ts` · `src/features/handovers/awaiting.test.ts` · `test/fixtures.ts` · `src/db/schema/requests.test.ts` · `src/features/requests/move.test.ts` · `src/features/requests/comments.test.ts` · `src/components/solicitacoes/useRequestMove.test.tsx` · `src/components/solicitacoes/RequestDetail.test.tsx` · `e2e/solicitacoes.spec.ts` · `e2e/start-db.ts`
**Impacto:** lacunas que não escondem defeito conhecido, só deixam uma regressão passar: Tarefa 1: o caso do `redirect()` em `runAction.test.ts` usa `revalidate: null` e não confere que `revalidatePath` não foi chamado; usar `"/(app)/admin"` e acrescentar a asserção; Tarefa 2: o caso de outro setor em `awaiting.test.ts` não chama `pendingIdOf`; acrescentar `expect(await pendingIdOf(biaAuthz, uld.id)).toBe(mine.id)`; Tarefa 4: `insertRequest` (`test/fixtures.ts`) escreve até 4 linhas sem transação; `cancelReason` só de espaços e `destinationOther` só de espaços chegam ao banco em vez de lançar o erro do fixture; entradas contraditórias (`cancelReason` com `events: false`, `statusChangedBy` com status `requested`) são ignoradas em silêncio; Tarefa 4: dois casos de FK restrict em `requests.test.ts` (setor, e "não apaga a pessoa que criou, moveu ou comentou") não provam que foram as FKs novas, porque tabelas antigas também referenciam setor e pessoa (a prova é `migration0004.test`); e o caso do padrão do banco só afirma `statusChangedAt >= createdAt`, então o `now()` do título não é provado; Tarefa 7: sem teste de admin cancelando em qualquer setor nem de admin criando solicitação com origem (`move.test.ts`); Tarefa 8: "o admin apaga só o próprio comentário" só confere `{ ok: true }`: conferir `deleted_at`; faltam escritas de admin em setor inativo (`SECTOR_INACTIVE`) em `comments.test.ts`; Tarefa 11: o ramo `NEXT_REDIRECT` do `useRequestMove` nunca é exercitado (o mock de `unstable_rethrow` existe, nenhum caso rejeita com esse erro); Tarefa 12: faltam o teto de 500 (sem "Ver comentários anteriores" com `commentsLimit` 500 e mais de 500 comentários) e o id malformado no Sheet (`RequestDetail.test.tsx`); Tarefa 14: o E2E (a) não confere no banco a quantidade digitada (12); E2E, log do `[app]` (Tarefa 15, investigado em 2026-11-24): na execução completa apareceu de novo, durante o caso (d), um `ERROR [Better Auth]: INTERNAL_SERVER_ERROR` com `portal "" does not exist` (código `34000`, rotina `exec_execute_message`), na consulta `select … from "session" where "session"."token" = $1` (a leitura da sessão do Better Auth), e todos os 28 testes passaram. Não é um caso negativo provocado: é o protocolo estendido do Postgres perdendo o portal sem nome, porque o `pglite-socket` (`e2e/start-db.ts`, `maxConnections` 20) serve vários clientes sobre um único backend PGlite e intercala as mensagens `Bind` e `Execute` de conexões diferentes; as leituras em paralelo (`Promise.all` do detalhe e dos grupos) aumentam a chance. É infraestrutura do E2E, não de produção (Neon é Postgres de verdade).
**Correção:** — (opção para o último item: pool com `max: 1` só no app do E2E; `maxConnections` 1 no `pglite-socket` não serve, porque derruba a segunda conexão (app mais as conexões do próprio teste, ver `e2e/start-db.ts`); não mexer no pool de produção. Os demais: um commit só de testes)
**Registrado em:** 2026-11-24
**Atualização (2026-11-25):** spike F5-13 sobre o `portal "" does not exist` no log do `[app]` (o dashboard faz várias leituras em paralelo). Seis execuções completas de `bun run test:e2e`: com o pool padrão (10), 2, 2 e 2 ocorrências (soma 6); com `DATABASE_POOL_MAX=1` só no `webServer` do app, 0, 0 e 0 (soma 0). Critério de adoção: a linha de base com pelo menos 1 ocorrência, as três execuções com `max: 1` com 0, e nenhum teste estourando o tempo. Decisão: **adotado.** `poolMaxFrom(process.env)` (`src/db/poolSize.ts`, inteiro de 1 a 10 de `DATABASE_POOL_MAX`, senão 10) é lido por `createPool` e só o `webServer` do app no `playwright.config.ts` define `DATABASE_POOL_MAX: "1"`; o processo de teste, o dev e a Vercel seguem com 10. Cuidado: com uma conexão só, um `db` usado dentro do callback de uma transação travaria (nenhuma das chamadas de `.transaction(` de `src` faz isso; o Better Auth mantém `transaction` desligado). Os demais itens de P49 continuam abertos.
**Atualização (2026-11-25):** a revisão final da Fase 5 mandou para cá estas lacunas de teste (todas sem defeito conhecido): as 8 desativações de setor por SQL cru (`update sector set active = false`) que sobraram nos testes de confirm, correction, deliver, draft e formState (usar `deactivateSector`); os títulos dos testes de `RequestGroupSection`; as lacunas de `screenSector.test`; `loaders.test` é o próprio oráculo; o erro de página do P19 dentro do shell não tem E2E; `lists.test` sem parada/item × destino; o nome de status no `RequestsScreen.test`; os escopos de `expected` em `history.test`, o setor sem itens em `HandoverHistory.test` e o comentário `SEVEN`; a paridade do `criterioDePronto` sem afirmar `setor`; os casos de 93 dias, unicode e rascunho de Controles; os casos que faltam em `requests.test`; o teste do ramo do `DashboardScreen`; o nome do arquivo do CSV a partir do escopo de quem chama; o `scopeOf` escrito 3 vezes; o teste do 413 sem conferir os argumentos.

#### P51 — Defesa em profundidade no banco das solicitações ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/db/schema/requests.ts` · `drizzle/0004_*.sql`
**Impacto:** nenhum caminho do domínio liga um comentário a um evento de outra solicitação, mas o banco não impede: `request_comment.status_event_id` referencia só `request_status_event.id`, então o comentário de motivo da solicitação A poderia apontar para um evento da B (no estilo da P39).
**Correção:** — (opção: migração aditiva com FK composta `(request_id, status_event_id)` → `(request_id, id)` e a restrição única correspondente em `request_status_event`)
**Registrado em:** 2026-11-24

#### P52 — Desempenho: a CTE `last` das abertas na entrega varre todo o histórico do setor ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/requests/open.ts:94-117`
**Impacto:** a CTE `last` faz `DISTINCT ON` sobre todos os eventos do setor até o instante T da entrega, então cresce com todo o histórico e roda em cada abertura de um resumo de passagem, inclusive os antigos. Sem defeito de resultado.
**Correção:** — (limite seguro sugerido pela revisão final: acrescentar à CTE `request.created_at <= T and (request.status in ('requested','in_transit') or request.status_changed_at > T)`; vale porque `status_changed_at` sempre é o instante do último evento: uma solicitação hoje fechada com `status_changed_at <= T` estava fechada em T)
**Registrado em:** 2026-11-24

#### P53 — Item que muda de unidade ou de tipo no período não é tratado pelo dashboard 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/features/dashboard/controls.ts` · `src/features/dashboard/stock.ts` · `src/features/dashboard/requests.ts` · `src/features/dashboard/exportCsv.ts`
**Impacto:** o dashboard agrupa por `item_id` e mostra o nome e a unidade do snapshot mais recente do período. Um item cuja unidade mudou no meio do período soma "12 rolos" e "30 peças" no mesmo cartão (o número perde o sentido); um item que passou de controle para estoque entra pelo tipo do snapshot nas linhas e pelo tipo do cadastro na lista de itens ativos. A quantidade pedida das solicitações (`request_item.item_unit_snapshot`) e a coluna do CSV têm a mesma lacuna.
**Correção:** — (opção: agrupar por `(item_id, unidade)` e mostrar uma linha por unidade, ou impedir a troca de unidade e de tipo de um item que já tem histórico)
**Registrado em:** 2026-11-25

#### P55 — Helpers do E2E repetidos nos quatro specs antigos e em helpers.ts ⚪
**Estado:** Aberto, não triado
**Arquivos:** `e2e/helpers.ts` · `e2e/auth.spec.ts` · `e2e/cadastros.spec.ts` · `e2e/passagem.spec.ts` · `e2e/solicitacoes.spec.ts`
**Impacto:** `ipPrefix`/`clientIp`, `text`, `unique`, `uniqueEmail`, `ago`, `signUp*` e `seedSector` existem em cinco arquivos; `e2e/helpers.ts` nasceu só para `dashboard.spec.ts` porque migrar os specs antigos seria refatoração no commit de feature. Uma correção de helper precisa ser feita em cinco lugares.
**Correção:** — (um commit só de refatoração: os quatro specs passam a importar de `e2e/helpers.ts`, sem mudar asserção)
**Registrado em:** 2026-11-25

#### P57 — Índices do dashboard só sob medição no Neon ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/db/schema/handovers.ts` · `src/db/schema/requests.ts` · `drizzle/`
**Impacto:** o dashboard só lê, e nenhum índice entrou na Fase 5 (regra: índice só sob medição). Dois candidatos: `handover(operational_date)` para "Todos os setores" (o índice de hoje é `(sector_id, operational_date)`) e `request_status_event(request_id, changed_at) where to_status = 'delivered'` para a primeira entrega (`deliveredBetweenSql` e `firstDeliveredAtSql`). Também a CTE `latest` de `src/features/dashboard/stock.ts`, que não tem limite (varre a última contagem de cada item). Sem medição não se sabe se importam.
**Correção:** — (medir com `EXPLAIN (ANALYZE)` no Neon com o volume do piloto; criar por migração aditiva só o que medir)
**Registrado em:** 2026-11-25

#### P58 — A cor das situações do anel não separa em daltonismo ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/dashboard/chartColors.ts` · `src/app/chartPalette.test.ts`
**Impacto:** as fatias do anel usam o `-foreground` do token do selo de cada situação (o fundo pastel do selo não passa 3:1 sobre o card): o ΔE mínimo entre elas é 19,5 em visão normal, e em daltonismo as cores se aproximam. A identidade de cada fatia fica no ícone e no texto da legenda (sempre presentes), nunca só na cor.
**Correção:** — (aceitar enquanto ícone e texto estiverem na legenda; opção: padrões de preenchimento nas fatias)
**Registrado em:** 2026-11-25

#### P59 — O CSV se monta inteiro em memória ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/dashboard/exportCsv.ts` · `src/app/api/dashboard/export/route.ts`
**Impacto:** `buildPassagesCsv` lê até 10.000 linhas (`CSV_MAX_ROWS`) e devolve o texto inteiro; acima disso a rota responde 413 e a pessoa precisa escolher um período menor. Sem problema no piloto; um setor com muitas passagens por dia e período de 93 dias pode bater no teto.
**Correção:** — (opção: `ReadableStream` com cursor, ou subir o teto sob medição)
**Registrado em:** 2026-11-25

#### P60 — Duplicações da Fase 5 para um commit só de refatoração ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/handovers/history.ts` · `src/features/dashboard/` · `src/features/requests/` · `src/components/dashboard/` · `test/dashboardWorld.ts` · `src/app/(app)/error.tsx` · `src/app/(app)/not-found.tsx`
**Impacto:** sem defeito conhecido; só custo de manutenção. A revisão final listou: os comentários de `historySource`/`historyPairsSql` sobre `sectorId` nulo = "todos" valer só para o admin; `AppError`/`AppNotFound` copiam os arquivos da raiz; `STATUS_FILTERS` escrito 3 vezes; a projeção duplicada de `historyChoices`; `EMPTY` devolvido por referência; `test/dashboardWorld.ts` grande demais (dividir); `.mapWith(Number)` apaga o `| null` do tipo; a duplicação dos blocos de item em controles e estoque e o `inRange(string)` com `sql.raw` (só recebe literal hoje); `requests.ts` com os próprios predicados de status em vez de `statusFilterSql` (a paridade guarda hoje); `screenFilters` copia a validação da tela (extrair `validateRequestFilters`); os casts `as` da Tarefa 10 fora os do shadcn; `ALL_SECTORS_HINT` escrito 3 vezes; `inPeriod` do `exportCsv` copia o `WHERE` da `historySource`.
**Correção:** — (um commit só de refatoração, com os testes verdes antes e depois, nunca junto de uma feature)
**Registrado em:** 2026-11-25

#### P61 — Ajustes de UX da Fase 5 ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/requests/choices.ts` · `src/components/solicitacoes/RequestsScreen.tsx` · `src/features/handovers/historyFilters.ts` · `src/components/dashboard/StockTrendChart.tsx` · `src/components/kokonutui/spending-ring.tsx`
**Impacto:** sem perda de dados. (1) Em "Todos os setores" o filtro de item de `/solicitacoes` repete opções de mesmo nome de setores diferentes (ui-rules §2.5: mostrar o que a pessoa reconhece). (2) O subtítulo de `/solicitacoes` com Status = Cancelada não explica a janela. (3) Um `?turno=` de outro setor ainda filtra o histórico (os links do dashboard não são afetados: o turno do segmento é sempre do setor do item). (4) O eixo Y do `StockTrendChart` não tem unidade (ela está no cabeçalho do cartão e na dica). (5) A seleção do anel é guardada por posição e não por fatia (só importa numa atualização com a mesma chave). (6) O nome acessível do total do anel não tem singular (`1 passagens: ver a lista`) e o componente genérico fixa o substantivo "passagens".
**Correção:** - (opções: rótulo com o setor nas opções repetidas; unidade no eixo; guardar a chave da fatia; o nome do total por prop, montado com plural pelo `DashboardPassages`)
**Registrado em:** 2026-11-25
**Atualização (2026-11-28):** item 3 — o `?turno=` de outro setor continua filtrando o histórico: a nova barra de filtros mostra o turno escolhido e a consulta aplica `shiftScopeSql` sem validar o setor. Pendência mantida; o item 3 só ficou **visível**, não foi corrigido.
**Atualização (2026-11-30):** item 3 corrigido no hotfix das regressões (`fix/regressoes-telas`): o `HandoverHistory` ignora um `?turno=` que não está entre os turnos do setor, na pílula, no contador de filtros e na consulta, como já fazia com o item. Os itens 1, 2, 4, 5 e 6 continuam abertos.
**Atualização (2026-12-01):** o item 3 está saneado e testado: o hotfix (`?turno=` de outro setor ignorado na pílula, no contador e na consulta) e a Task 20 do fechamento de Passagens cobrem o caso nas duas pontas. Os itens 1, 2, 4, 5 e 6 seguem abertos.
**Atualização (2026-12-02):** na branch `feat/visual-solicitacoes-refeita` (aguarda o merge do dono), o item 1 está resolvido: em "Todos os setores", o item de mesmo nome em setores diferentes ganha " · {setor}" no rótulo da lista e da pílula (`itemOptions` em `filterOptions.ts` e `FilterItem.sectorName` em `choices.ts`). O item 2 está resolvido: com Status = Cancelada fora da Tabela, o subtítulo é o `cancelledSummary` ("{n} canceladas nos últimos 30 dias", ou sem o sufixo quando há período escolhido). Os itens 4, 5 e 6 seguem abertos; a pendência continua aberta.
**Atualização (2026-12-03):** na rodada 2 dos cards e gráficos do Dashboard (`feat/visual-dashboard-graficos`), o item 4 deixou de existir: o `StockTrendChart` virou barras em HTML e CSS, sem eixo Y nem grade (a unidade está no número grande e na legenda). O item 5 também: o `spending-ring.tsx` foi removido e o `SituationDonut` não tem seleção nem giro (DB-D3), só o estado transitório de foco e de passagem do mouse (um índice da legenda). No item 6, o total do donut ganhou o singular (`1 passagem: ver a lista`); o substantivo "passagem(ns)" continua fixo no componente, sem prop. Resta o item 6 (o substantivo por prop); a pendência continua aberta.

#### P62 — A `main` não tem proteção: push direto vira deploy sem CI 🟠
**Estado:** Aberto, não triado
**Arquivos:** `.github/workflows/ci.yml`
**Impacto:** com a integração Git da Vercel, todo push na `main` publica, inclusive sem o CI verde; "PR só entra com o CI verde" não é imposto pelo GitHub.
**Correção:** — (opção: proteção da `main` com os checks `Tipos, lint e testes` e `E2E (Playwright)`, passo B1 do runbook, antes de ligar a Vercel)
**Registrado em:** 2026-11-26
**Atualização (2026-11-28):** o processo das telas (skill `handoff-visual`, Etapa 11) manda o controlador conferir o CI verde do PR antes de pedir o merge, e o `pre-commit` local do `check-names` (PR B) só cuida de nomes. A proteção da `main` continua decisão do dono.

#### P63 — Comportamento na Vercel só se confirma no primeiro deploy 🟡
**Estado:** Aberto, não triado
**Arquivos:** `vercel.json` · `next.config.ts` · `src/lib/auth/createAuth.ts` · `src/lib/sentry/options.ts`
**Impacto:** a Fase 6 não fez deploy, então ficou sem prova: `gru1` e o formato do `x-vercel-id`, o HSTS da Vercel, o `deploymentEnabled` ignorando as branches, o `bunx bun@1.3.3` na imagem de build, o `engines` sobre a configuração do painel, o IP do rate limit sem o aviso do Better Auth, o envio real e o flush do Sentry, a passkey com a `Permissions-Policy` em navegador real e o detalhe rápido com `next-url` (P44).
**Correção:** — (opção: conferir no primeiro deploy, passos B7 e B9 do runbook, e registrar o resultado aqui)
**Registrado em:** 2026-11-26
**Atualização (2026-11-26):** a sobrescrita do `x-forwarded-for` pela Vercel se apoia na documentação dela, não num teste: o B7 só prova que chega um IP válido. O `x-vercel-id` cru anotado no B7 confirma o formato `<borda>::<região>::<id>`.

#### P64 — Aprovação da empresa (LGPD) pendente e /privacidade em rascunho 🟠
**Estado:** Aberto, não triado
**Arquivos:** `src/features/privacy/privacyContent.ts`
**Impacto:** sem a autorização do controlador dos dados (a empresa) ninguém é convidado; a retenção é "enquanto o uso durar", sem prazo; não existe ação de anonimizar uma pessoa desligada (a conta só se desativa).
**Correção:** — (opção: passo B12 do runbook, com o texto aprovado por escrito e o PR curto de `PRIVACY_DRAFT = false`; depois, uma ação de anonimizar que mantenha o id)
**Registrado em:** 2026-11-26
**Atualização (2026-11-26):** o PR de `PRIVACY_DRAFT = false` leva o que só a empresa pode dizer (B12): quem é a controladora, o contato do encarregado (LGPD art. 41), a base legal (art. 7º) e por quanto tempo ficam as cópias diárias do CSV e os relatórios do Sentry.

#### P65 — Riscos aceitos do Hobby e do Neon Free no piloto 🟠
**Estado:** Aberto, não triado
**Arquivos:** —
**Impacto:** o plano Hobby da Vercel é "personal or non-commercial", guarda logs por 1 hora, só faz rollback para o deploy imediatamente anterior e tem uma região; o Neon Free dá 100 CU-h por mês por projeto, suspende o projeto quando acaba e restaura só até 6 horas atrás.
**Correção:** — (opção: rever no go/no-go da semana de piloto e decidir entre Pro e Launch)
**Registrado em:** 2026-11-26

#### P66 — Passkeys presas ao host *.vercel.app 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/lib/auth/createAuth.ts` (`rpID`)
**Impacto:** o `rpID` das passkeys é o host de `BETTER_AUTH_URL`; trocar para um domínio próprio invalida todas as passkeys (a senha e o link do administrador continuam). Sem domínio próprio também não há e-mail (P8) nem Apple (P6).
**Correção:** — (opção: comprar o domínio antes de crescer além do piloto e pedir às pessoas que criem a passkey de novo)
**Registrado em:** 2026-11-26

#### P67 — Fechar a aba com o salvamento automático na fila perde o que não foi salvo 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/passagens/useHandoverAutosave.ts` · `src/components/passagens/HandoverForm.tsx`
**Impacto:** não há guarda `beforeunload`: com sinal fraco no galpão (provável), fechar ou recarregar a aba com salvamentos na fila perde o que ainda não chegou ao servidor.
**Correção:** — (opção: avisar ao sair com salvamento pendente e mostrar o estado "Salvando…" por mais tempo; observar no piloto)
**Registrado em:** 2026-11-26
**Atualização (2026-11-27):** o "não há guarda `beforeunload`" do Impacto está vencido. O aviso ao sair já existe: `useHandoverAutosave.ts:198-207` liga o `beforeunload` enquanto há algo não salvo (`hasUnsaved`). O resto continua valendo: se a pessoa confirma a saída com o sinal fraco, o que ainda não chegou ao servidor se perde, porque nada fica guardado no aparelho. Guardar no aparelho é a decisão T15 do lote 0 do roteiro (`.git/sdd/roadmap/roteiro.md` §4.1, fora do git), que recomenda não prometer isso no texto da tela.
**Atualização (2026-12-01):** a Passagem de turno refeita manteve o `beforeunload` e a mensagem do erro é a real, sem prometer guarda no aparelho (T15). O rascunho aberto da observação entra no aviso de saída (`hasLocalDraft`) e vai ao autosave ao desmontar (correção 11b); um campo aberto e apagado não grava (não exclui a observação). O que ainda não chegou ao servidor, se a pessoa confirma a saída, continua perdido.

#### P68 — Sentry sem source maps e com +67 KB gzip de JS no cliente ⚪
**Estado:** Aberto, não triado
**Arquivos:** `next.config.ts` · `src/instrumentation-client.ts`
**Impacto:** sem `SENTRY_AUTH_TOKEN` não há source maps: a pilha dos erros do navegador chega minificada. O SDK pesa cerca de 67 KB gzip (+11%) no cliente mesmo desligado.
**Correção:** — (opção: token de upload só na Vercel e `sourcemaps` ligado; avaliar o carregamento tardio do SDK)
**Registrado em:** 2026-11-26

#### P69 — scrubEvent só limpa padrões conhecidos da mensagem de erro 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/lib/sentry/scrubEvent.ts`
**Impacto:** um valor de pessoa fora dos sete padrões (SQL do Drizzle, parâmetros, valor de tipo inválido, token de caminho, fragmento `#token=`, query string e e-mail) sairia para o Sentry, fora do país.
**Correção:** — (opção: revisar os eventos do Sentry na rotina diária do primeiro mês e acrescentar o padrão que aparecer)
**Registrado em:** 2026-11-26

#### P70 — Alvos de toque medidos só no Chromium emulado ⚪
**Estado:** Aberto, não triado
**Arquivos:** `e2e/touch-targets.spec.ts`
**Impacto:** o guarda mede em Chromium emulado a 390×844. iOS e Android reais, o tema escuro e a área do link esticado do cartão da Lista não foram medidos.
**Correção:** — (opção: conferir no celular dos operadores no primeiro dia do piloto)
**Registrado em:** 2026-11-26
**Atualização (2026-11-27):** o "tema escuro não medido" do Impacto está vencido. Com o visual novo, o escuro virou o padrão, e o `e2e/touch-targets.spec.ts`, que não escolhe tema, passou a medir no escuro; o que fica sem medida é o claro. O tema não muda o tamanho dos controles, então o risco é baixo. iOS e Android reais e a área do link esticado da Lista continuam sem medida.

#### P71 — Sem instalação como app (manifest e ícones) ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/app/`
**Impacto:** "Adicionar à tela inicial" cria um atalho sem ícone próprio e a barra do navegador não tem `themeColor`.
**Correção:** — (opção: `manifest.ts` com ícones; testar a passkey no app instalado do iOS antes)
**Registrado em:** 2026-11-26

#### P72 — Tempo de preenchimento da passagem sem medição automática ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/handovers/deliver.ts`
**Impacto:** o critério "mais rápida que a planilha" (spec §17) é medido no piloto com cronômetro e observador (C6-6); medir sozinho exigiria gravar o tempo de preenchimento (`fill_ms`), o que pede uma migração.
**Correção:** — (opção: gravar o tempo na entrega, numa fase com migração)
**Registrado em:** 2026-11-26
**Atualização (2026-12-01):** o E2E da passagem padrão (PT-D15, `e2e/passagem-padrao.spec.ts`) conta as ações do fluxo: 11 na `main` (`012e5e8`) e 11 na branch da Passagem de turno refeita, a 1440; o critério é "não maior que na `main`". O tempo oscila nesta máquina (847 ms na `main`, 1223 ms na branch) e não é a medida principal. A medição automática do tempo (`fill_ms`, opção b) continua aberta.

#### P73 — Suíte do Vitest lenta e teste de migração com timeout sob carga ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/db/schema/migration0002.test.ts` · `.github/workflows/ci.yml`
**Impacto:** a suíte leva cerca de 760 s com a máquina carregada; o `migration0002.test.ts` já estourou o limite de 15 s e o job `checks` do CI tem 15 minutos de teto.
**Correção:** — (opção: dividir a suíte em dois jobs ou subir o teste de migração para um limite maior)
**Registrado em:** 2026-11-26

#### P74 — admin:invite não mostra quantos administradores ativos existem ⚪
**Estado:** Aberto, não triado
**Arquivos:** `scripts/adminInvite.ts`
**Impacto:** um convite de administrador a mais passa despercebido; a trava de host (`--confirmar-host`) cobre o banco errado, não a quantidade de administradores.
**Correção:** — (opção: imprimir a contagem de administradores ativos junto do alvo, antes da confirmação)
**Registrado em:** 2026-11-26

#### P75 — Next imprime o erro não tratado inteiro no log da Vercel 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/instrumentation.ts` · os loaders das páginas (`src/features/**/loaders.ts`, `src/app/(app)/**/page.tsx`)
**Impacto:** um erro não tratado de Server Component ou de rota sai no log do próprio Next como `⨯ Error: Failed query: … params: …`, com o SQL e os parâmetros (e-mail, hash ou texto da passagem); o log da Vercel guarda 1 hora no Hobby. `logServerError` só cobre o erro tratado, o que o `logger` do Better Auth emite e o erro inesperado do `/api/auth` (o embrulho do `route.ts`). A parte do roteador do `better-call` (o `# SERVER_ERROR: <erro>`) foi fechada na rodada da revisão final (`onAPIError: { throw: true }` e o embrulho do `route.ts`); sobra só o log do próprio Next.
**Correção:** — (opções: (1) aceitar no piloto e rever o log em B7 e B15 sem copiar linhas; (2) capturar nos loaders das páginas, chamar `logServerError` e relançar um `Error` neutro, sem a mensagem do Drizzle)
**Registrado em:** 2026-11-26

#### P76 — Gerar link de nova senha não deixa registro de quem gerou 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/features/admin/passwordReset.ts`
**Impacto:** um administrador pode gerar o link de outro administrador (e assumir a conta) sem rastro de quem gerou, para quem e quando, contra a regra de rastro do projeto.
**Correção:** — (opção: tabela de auditoria dos links gerados; exige migração, fora da Fase 6)
**Registrado em:** 2026-11-26

#### P77 — Redefinição e desativação não apagam passkeys 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/features/admin/passwordReset.ts` · `src/features/admin/people.ts` · `src/lib/auth/createAuth.ts`
**Impacto:** a redefinição pelo administrador e a desativação não apagam passkeys; o administrador não vê nem remove as passkeys de outra pessoa; `/conta` não encerra as outras sessões. Quem usar um link vazado pode criar uma passkey que sobrevive à troca de senha. Hoje: o procedimento de conta tomada do runbook.
**Correção:** — (opção: apagar as passkeys na redefinição gerada pelo administrador ou na desativação, e oferecer "sair dos outros aparelhos" em `/conta`)
**Registrado em:** 2026-11-26

#### P78 — createPasswordResetLink não é atômico ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/admin/passwordReset.ts`
**Impacto:** dois administradores ao mesmo tempo podem deixar dois links válidos, e uma desativação concorrente pode deixar um link para a pessoa desativada (volta a valer se ela for reativada em 24 h). Precisa de dois administradores agindo no mesmo instante: no piloto há um.
**Correção:** — (opção: depois de criar, apagar as outras linhas da pessoa e reler `deactivatedAt`, falhando fechado)
**Registrado em:** 2026-11-26

#### P79 — React Compiler desiste do SignInPanel inteiro ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/auth/SignInPanel.tsx`
**Impacto:** o React Compiler desiste do componente inteiro (`SignInPanel.tsx:52-62`: optional chaining dentro de `try`); anterior à Fase 6.
**Correção:** — (opção: ler `PublicKeyCredential?.isConditionalMediationAvailable` antes do `try` e conferir com `bun scripts/rc-check.mjs`)
**Registrado em:** 2026-11-26

#### P80 — Nenhum guarda impede script de importar logServerError ou Sentry ⚪
**Estado:** Aberto, não triado
**Arquivos:** `test/logGuard.test.ts` · `scripts/`
**Impacto:** nada impede que um script de `scripts/*.ts` (rodado pelo Bun) passe a importar `logServerError` ou `@sentry/*`, o que quebraria o `admin:invite` só na hora do go-live (o Bun resolve `@sentry/bun`, que não está instalado). Hoje os dois scripts não chegam lá (conferido com `bun build --target bun`).
**Correção:** — (opção: um caso em `test/logGuard.test.ts` que segue os imports estáticos de `scripts/*.ts`)
**Registrado em:** 2026-11-26

#### P82 — Telas sem desenho novo ficam no layout antigo sem prazo: Conta, Administração, entrada, privacidade, erro e 404 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/app/(auth)/` (entrar, convite, redefinir-senha) · `src/app/(app)/bem-vindo` · `src/app/(app)/conta` · `src/app/(app)/admin/` (visão geral e os 5 cadastros) · `src/app/privacidade` · `src/app/error.tsx` · `src/app/not-found.tsx` · `src/app/global-error.tsx` · `src/app/(app)/error.tsx` · `src/app/(app)/not-found.tsx`
**Impacto:** o visual novo trouxe a paleta, as fontes e o tema escuro para todas as telas (D-V1), mas só o Início e o shell mudaram de layout. Estas telas continuam no layout antigo: cartão pequeno centrado, títulos em Geist, sem a tipografia display nem os raios grandes, botões de 36px no desktop. Os selos `outline` dessas telas (os papéis da Equipe, "Atravessa a meia-noite" nos Turnos e o tipo do item) têm a borda `--border`, de 9% de tinta, tênue nos dois temas; o texto deles é legível. Nenhum handoff do designer as cobre, então o piloto conviveria com dois estilos sem prazo para acabar. As telas que têm handoff (Passagens, Passagem de turno, Solicitações e Dashboard) não entram aqui: a fila do roteiro já as planeja (PRs C a G), inclusive o item 5 do pack de correção (`HandoverDetail`), que é a primeira tarefa da branch D.
**Correção:** — (opção: pedir já ao designer os desenhos dessas telas, para entrarem na fila depois do Dashboard; é a decisão T20 do lote 0 do roteiro, `.git/sdd/roadmap/roteiro.md` §4.1)
**Registrado em:** 2026-11-27
**Atualização (2026-12-03):** as telas de acesso (`/entrar`, `/redefinir-senha` e `/convite/[token]`) foram refeitas na trilha de restyle (branch `feat/visual-acesso`): o layout `(auth)` ganhou o casco público (`PublicHeader`, `AuthHero`, `AuthCard`, `AuthColumns`). Saem desta lista; seguem no layout antigo o `/bem-vindo`, a Conta, a Administração, a Privacidade, o erro e o 404. As pontas soltas das telas de acesso estão na P139 a P142.
**Atualização (2026-12-03):** o admin saiu parte do layout antigo na branch `feat/visual-cadastros-destinos` (aguarda o merge do dono): Destinos, Setores, Turnos e Itens estão no visual novo (restyle do MVP). A Administração (o hub) e a Equipe seguem no layout antigo até o PR 2 do lote; Conta, entrada, privacidade, erro e 404 seguem sem desenho aplicado.
**Atualização (2026-12-03):** a Privacidade (`/privacidade`), as cinco páginas de erro e 404 (`error.tsx`, `global-error.tsx` e `not-found.tsx` da raiz e de `(app)`) e a Conta (`/conta`) foram refeitas na trilha de restyle (branch `feat/visual-publicas-conta`, empilhada sobre a das telas de acesso): o `PublicHeader` ganhou a prop `action`, e entraram o `ErrorState`, o `ErrorRetryButton`, o `PrivacyIndex`, o `PrivacySectionBlock`, o `ProfileCard` e o `SessionCard`. Saem desta lista; seguem no layout antigo o `/bem-vindo` e a Administração (a visão geral e os 5 cadastros). As pontas soltas estão na P144 a P146.
**Atualização (2026-12-03):** a Equipe e o hub da Administração (`/admin/equipe` e `/admin`, sem a "Atividade recente") foram refeitos na trilha de restyle do MVP (branch `feat/visual-cadastros-equipe-admin`, aguarda o merge do dono), junto com os quatro cadastros do PR anterior: o admin inteiro sai desta lista. Fica o `/bem-vindo` (com a `PasskeyOffer`), que o PR das telas de acesso manteve como estava (P140); por isso a P82 segue aberta.

#### P84 — Borda dos campos no tema claro tem 1,36:1, abaixo de 3:1 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/app/globals.css` (`--input`) · `src/components/ui/input.tsx` · `src/components/ui/textarea.tsx` · `src/components/ui/native-select.tsx`
**Impacto:** no claro, a borda `--input` (15% de tinta) mede 1,36:1 sobre o branco. O campo é visível, mas fica abaixo dos 3:1 do WCAG 1.4.11 para o contorno de um controle. Os campos do shadcn de antes eram iguais. O valor veio da spec, para as telas que ainda não têm handoff.
**Correção:** — (opção: no handoff de cada tela com formulário, a variante `surface` de `Input` e `Textarea` (decisão PT-D12 do roteiro) ou um `--input` mais forte, medido no guarda de contraste)
**Registrado em:** 2026-11-27

#### P85 — Segmento marcado do seletor de setor tem pouco contraste no claro (thumb 1,32:1) 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/passagens/SectorPicker.tsx` · `src/app/globals.css` (`--seg`, `--thumb`)
**Impacto:** no tema claro, o thumb branco contra o trilho (`--seg`) mede 1,32:1, e o trilho contra a página, 1,17:1. O segmento marcado se apoia no peso da fonte (700 contra 500) e na sombra, abaixo dos 3:1 do WCAG 1.4.11 para indicador de estado. É o desenho do protótipo. No escuro, o anel de foco do segmento marcado (`ring-ring` por dentro, sobre o thumb creme) mede 2,16:1.
**Correção:** — (decisão do dono. Opções: um `--seg` claro mais escuro, ou `ring-1 ring-foreground/10` no thumb do claro; no anel, `ring-thumb-foreground/60` quando `aria-checked`)
**Registrado em:** 2026-11-27

#### P86 — Setas do seletor de setor trocam de setor a cada passo, recarregam a tela e perdem o foco 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/passagens/SectorPicker.tsx` · `src/app/(app)/actions.ts` (`chooseSectorAction`)
**Impacto:** no Base UI 1.9, a seleção do grupo de rádio segue o foco. Cada seta chama o `chooseSectorAction`, e o grupo fica desabilitado até o redirecionamento: ir do 1º ao 4º setor custa 3 idas ao servidor. A cada troca, a árvore do `HomeHandovers` remonta e o foco volta ao `body` (com os botões antigos já era assim). Quem usa teclado perde o lugar a cada passo.
**Correção:** — (decisão do dono. Opções: trocar de setor só com Espaço ou Enter, ou só depois de uns 400 ms sem tecla)
**Registrado em:** 2026-11-27

#### P87 — Crossfade de cor do cartão do turno provavelmente não roda, e a transição da troca de tema não foi conferida ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/passagens/MyShiftCard.tsx` (`transition-colors duration-[450ms]`) · `src/lib/theme.ts`
**Impacto:** a spec §7 promete que o cartão "Passagem do meu turno" faz crossfade da cor quando o admin troca de setor. Como a troca remonta o cartão (P86), ele já nasce com a cor nova e a transição não tem de onde animar. A verificação visual não conferiu o crossfade nem a transição de cor na troca de tema (sem `disableTransitionOnChange`, as cores com transição mudam devagar). Sem efeito na operação.
**Correção:** — (opção: conferir as duas no navegador; se o crossfade não roda, tirar a promessa da spec e do registro, ou manter o nó do cartão entre as trocas)
**Registrado em:** 2026-11-27
**Atualização (2026-11-27):** a troca de cor do cartão passou ao Motion na emenda do PR B (`SectorColorFade`): uma camada com a cor de antes some em 0,4 s, também quando o cartão remonta (a cor do último cartão vale por até 2 s), e troca na hora com movimento reduzido. Provada em `SectorColorFade.test.tsx` (troca no mesmo cartão e remontagem) e no Chromium (`e2e/motion.spec.ts`). Continua aberta: a transição de cor na troca de tema não foi conferida.

#### P89 — "Agora não" do cartão de convite não dá retorno durante o envio ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/app-shell/InviteTeamCard.tsx` · `src/components/app-shell/DismissInviteCardForm.tsx`
**Impacto:** o `<form action>` de Server Component não desabilita o botão durante o envio. Até o `revalidatePath` redesenhar, nada muda na tela, e dá para clicar de novo (é inofensivo: só grava o cookie outra vez). Falta o retorno de ação de `ui-rules.md §3`.
**Correção:** — (opção: um filho client pequeno com `useFormStatus`, que desabilita o botão e mostra "Dispensando…")
**Registrado em:** 2026-11-27
**Atualização (2026-11-27):** a prova do PR B (C1, falha de rede) achou o caso de erro: com a requisição da ação abortada, o erro subia até o `error.tsx` de (app) e o Início virava "Algo deu errado". O `<form>` passou ao filho client `src/components/app-shell/DismissInviteCardForm.tsx`, que pega a falha (toast genérico e o cartão fica), com teste no `InviteTeamCard.test.tsx`. Continua aberta: o botão ainda não dá retorno durante o envio; o `useFormStatus` da opção entra nesse filho.

#### P90 — Foco fraco fora dos cartões coloridos, sem indicador no alto contraste do Windows, e borda de erro abaixo de 3:1 no escuro 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/ui/button.tsx` (base com `outline-none` e `ring-ring/50`; `destructive` com `ring-destructive/20`) · `src/components/ui/input.tsx` (o mesmo padrão e `dark:aria-invalid:border-destructive/50`) · os outros primitivos com `outline-none`
**Impacto:** o anel `ring-ring/50` mede de 2,05:1 a 2,73:1 contra o vizinho, e o do `destructive`, 1,46:1 no claro (2,37:1 no escuro). No Tailwind 4, o `outline-none` não tem a reserva de `forced-colors`: com o alto contraste do Windows ligado, o `box-shadow` é zerado e esses controles ficam sem indicador de foco. A borda de erro do campo no escuro mede 2,98:1 contra a página (2,85:1 contra o fundo do campo), abaixo dos 3:1 do WCAG 1.4.11; o erro também chega pelo texto do `FieldError`. Nada disso reprova o WCAG 2.4.7, que não tem limiar, e não é regressão desta branch: os botões dos cartões coloridos já usam contorno sólido (G1).
**Correção:** — (opção: `outline-hidden` na base, ou contorno sólido também no `destructive` e nos campos, provado por estilo calculado; a borda de erro mais forte medida no guarda)
**Registrado em:** 2026-11-27

#### P91 — Variantes destructive sem uso ficam fora do guarda de contraste, e o hover do Badge reprova ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/ui/badge.tsx` (`destructive`) · `src/components/ui/dropdown-menu.tsx` (item `destructive`) · `src/components/ui/alert.tsx` (`text-destructive/90`) · `src/app/themeContrast.test.ts`
**Impacto:** o guarda mede o `--destructive` no texto e no `Button`, nos dois temas, em repouso e no hover. Duas variantes sem uso hoje ficam de fora: o hover `[a]:hover:bg-destructive/20` do `Badge` mede 4,20:1 sobre a página no claro (reprova), e o item `destructive` do `DropdownMenu` passa (5,72:1 e 4,72:1 sobre o `popover`). O primeiro `<Badge variant="destructive">` num link entraria abaixo do AA sem o guarda acusar. A descrição do `Alert` (`text-destructive/90`, usada no `DashboardBlockBoundary`) passa (6,22:1 no claro, 5,95:1 no escuro), mas também não é medida.
**Correção:** — (opção: medir as duas variantes e o `/90` no `themeContrast.test.ts`, ou um `it.todo` até o primeiro uso; o `--danger` da decisão T9 do roteiro entra na branch D)
**Registrado em:** 2026-11-27

#### P93 — Satoshi não tem os glifos ª e º ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/app/layout.tsx` (`localFont`) · `.context/library-docs.md §17`
**Impacto:** num texto em Satoshi (`font-heading`), `ª` e `º` caem na fonte seguinte da pilha (Geist) e destoam. Nenhum texto de display usa os dois hoje.
**Correção:** — (opção: evitar `ª` e `º` em texto display; a licença proíbe editar ou converter a fonte)
**Registrado em:** 2026-11-27

#### P94 — Id de quem salvou o rascunho vai ao navegador sem uso ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/handovers/types.ts` (`SavedMark.byId`) · `src/features/handovers/draft.ts` (`savedById`) · `src/features/handovers/formState.ts` · `src/components/passagens/useHandoverAutosave.ts`
**Impacto:** só o `HomeCards` (servidor) usa o id de quem salvou, como semente do avatar do estado `continue`. Mesmo assim, o `SavedMark` compartilhado leva o id, e por isso o estado do `HandoverForm` (client) e a resposta da Server Action do salvamento automático mandam o id ao navegador. Fere a minimização de dados (LGPD, princípio da necessidade), mas o id não é segredo. Os ids de quem entregou e de quem confirmou ficam no servidor (`MyShiftCard` e `PendingHandoverCard` são Server Components).
**Correção:** — (opção: o `SavedMark` volta a `{ at, byName }` e o id fica só no `MyShiftState` `continue`)
**Registrado em:** 2026-11-27

#### P95 — global-error ignora o tema e as fontes ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/app/global-error.tsx`
**Impacto:** quando o próprio layout raiz quebra, o `<html>` do `global-error` substitui o do layout e sai sem a classe `dark` e sem as variáveis de fonte. Com o escuro como padrão, quem nunca escolheu o tema vê a tela de erro clara, na fonte do sistema. É raro e só visual.
**Correção:** — (opção: `className="dark"` no `<html>` e um `useLayoutEffect` com a regra do `THEME_INIT_SCRIPT` (só `"light"` guardado tira a classe); as variáveis de fonte, se valer a pena)
**Registrado em:** 2026-11-27

#### P96 — Início do admin roda 6 contagens a cada carga só para decidir o cartão de convite ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/passagens/HomeHandovers.tsx` (`getAdminOverviewCounts`) · `src/features/admin/overview.ts`
**Impacto:** o `getAdminOverviewCounts` (6 subconsultas de contagem, 2 com `EXISTS`) roda em toda carga do Início do admin, só para decidir um cartão que aparece com 1 pessoa ativa e nenhum convite pendente. Com os dados do piloto é barato.
**Correção:** — (opção: contar primeiro as pessoas ativas e só buscar o resto com 1 pessoa; ou deixar como está)
**Registrado em:** 2026-11-27

#### P97 — uiRegistryDoc não varre src/components/app-shell ⚪
**Estado:** Aberto, não triado
**Arquivos:** `test/uiRegistryDoc.test.ts`
**Impacto:** `ThemeSwitch`, `UserAvatar`, `AvatarStack`, `InviteTeamCard`, `AppHeader` e os outros componentes do shell entraram no `ui-registry.md` à mão. Nada impede que o próximo componente do shell fique fora do registro, e os nomes deles não estão na lista de cabeçalho próprio. Hoje todos têm `###`.
**Correção:** — (opção: pôr `app-shell` no `sourceFiles` e os nomes na lista de cabeçalhos)
**Registrado em:** 2026-11-27

#### P98 — Guarda de cor crua não varre .ts, prefixos direcionais nem // dentro de string ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/app/rawColors.test.ts`
**Impacto:** o guarda só lê `.tsx`. `statusStyle.ts`, `chartColors.ts` e `features/sectors/colors.ts` guardam strings de classe e são `.ts`. `border-t-*`, `border-x-*`, `inset-ring-*` e `drop-shadow-*` não estão no `CLASS_PREFIX`. O `stripComments` pode esconder um hex que venha depois de `//` dentro de uma string. Hoje não há violação (conferido com `grep` em `src`).
**Correção:** — (opção: varrer também os `.ts`, com `avatar.ts` como exceção, e acrescentar os prefixos)
**Registrado em:** 2026-11-27

#### P99 — Avatar de quem confirmou aparece mesmo quando o nome não é achado ("outra pessoa") ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/passagens/HomeCards.tsx` · `src/components/passagens/MyShiftCard.tsx` · `src/components/passagens/HomeCards.test.tsx`
**Impacto:** na passagem confirmada, sem o nome de quem confirmou, a frase diz "Confirmada por outra pessoa às …" e a pilha mostra o avatar gerado do id. O avatar é decorativo (`alt=""`), mas põe um rosto ao lado de "outra pessoa". O `HomeCards.test.tsx` documenta o comportamento de hoje.
**Correção:** — (decisão do dono: esconder o avatar quando o nome não é achado; o teste muda junto)
**Registrado em:** 2026-11-27

#### P100 — No setor verde (Eco) o bloco "Confirmada" se destaca pouco ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/passagens/MyShiftCard.tsx` (`STATUS_TONE`) · `src/app/globals.css` (`--on-pastel-success`, `--on-pastel-success-soft`)
**Impacto:** o bloco verde "Confirmada" segue a regra geral (o mesmo bloco em todo setor) e passa no contraste (6,01:1 no verde). Sobre o setor verde, porém, verde sobre verde chama menos atenção que nos outros setores.
**Correção:** — (decisão do dono na conferência visual. A alternativa do pack de correção, fundo `#1f5131` com texto `#d3eedd` só no setor verde, não foi implementada; spec §6.4.1 e PK-D4 do roteiro)
**Registrado em:** 2026-11-27

#### P101 — No next dev o Strict Mode pode tirar a classe do tema do html ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/lib/theme.ts` · `src/lib/useTheme.ts` · `src/app/layout.tsx`
**Impacto:** só em desenvolvimento: depois de uma remontagem do Strict Mode, o React pode limpar a classe `dark` do `<html>`, e o switch passa a mostrar o claro até recarregar. Em produção não acontece (`library-docs.md §18`).
**Correção:** — (opção: reaplicar a classe num efeito do `useTheme`; ou aceitar, por ser só do dev)
**Registrado em:** 2026-11-27

#### P102 — Build e redeploy dependem do Fontshare no ar e com o mesmo arquivo 🟡
**Estado:** Aberto, não triado
**Arquivos:** `scripts/fetchFonts.mjs` · `scripts/fontsCheck.mjs` · `package.json` (`prebuild`) · `.context/runbook-producao.md` (B5, B17 e "Se algo der errado no meio")
**Impacto:** na Vercel a pasta `src/fonts/satoshi` não sobrevive entre builds: todo deploy baixa a Satoshi de `api.fontshare.com` e `cdn.fontshare.com` e exige o mesmo SHA-256. Com o Fontshare fora, ou com o arquivo trocado, o build para com código 1. Isso vale também para o redeploy da rotação urgente de segredo (B17), e o rollback não serve depois de mudar uma variável (B16). O mesmo acontece no CI quando o cache da fonte falha.
**Correção:** — (opção: um espelho privado, por exemplo um `SATOSHI_MIRROR_URL` não público com o mesmo SHA-256, porque a licença só proíbe repositório público; até lá, o procedimento de "Se algo der errado no meio" do runbook)
**Registrado em:** 2026-11-27

#### P103 — Borda da amostra marcada do SectorColorChoice provada sem passar pelo CSS gerado ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/admin/sectors/SectorColorChoice.test.tsx` · `src/app/themeContrast.test.ts`
**Impacto:** os testes provam as classes (`group/color` na pílula e `group-data-checked/color:border-primary-foreground` na amostra), o `data-checked` só na marcada e o contraste do par `primary-foreground` sobre `primary`. Nenhum teste prova que a variante compila e se aplica: isso só foi medido num script avulso e na revisão. É a mesma lacuna que deixou a primeira correção do foco (F1) passar com o defeito. O risco é baixo.
**Correção:** — (opção: um caso no E2E de cadastros que lê o estilo calculado da borda da amostra marcada)
**Registrado em:** 2026-11-27

#### P104 — suggestColorForNewSector conta as cores em JS, contra a regra de agregação no SQL ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/admin/sectors.ts` (`suggestColorForNewSector`)
**Impacto:** a função lê a cor de todos os setores ativos, sem limite, e a função pura conta as cores em JS. São poucos setores, mas a regra do projeto manda agregar no SQL. Veio do plano.
**Correção:** — (opção: `group by color` no SQL; o desempate pela ordem da paleta continua na função pura)
**Registrado em:** 2026-11-27

#### P105 — Higiene de testes do visual novo ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/app/themeContrast.test.ts` e `src/app/chartPalette.test.ts` · `test/fontsConfig.test.ts` · `src/components/app-shell/ThemeSwitch.test.tsx` · `src/components/ui/button.test.ts` e `src/components/ui/button.variants.test.ts` · `src/components/admin/sectors/SectorsAdmin.test.tsx` · `src/lib/avatar.test.ts` · `src/components/passagens/SectorPicker.test.tsx` · `src/components/solicitacoes/OpenRequestItem.test.tsx` e `RequestsHomeCard.test.tsx` · `src/components/admin/sectors/SectorColorChoice.test.tsx`
**Impacto:** sem defeito conhecido: são testes que provam menos do que o nome diz, ou que vazam estado depois de uma falha. A revisão final listou: a matemática de cor duplicada entre os dois guardas; a ordem do cache do CI conferida por `indexOf`; o `afterEach` do `ThemeSwitch` que afirma antes de restaurar o espião, e a hidratação sem `finally`; `SIZES` e `VARIANTS` escritos em dois testes do `Button`; um teste duplicado e um token conferido por substring no `SectorsAdmin`; o cache do avatar não afirmado; o teste do redirecionamento do seletor que não afirma o thumb; os testes de destino longo e de zero abertas, fracos; o `SectorColorChoice` sem teste das setas do teclado; e testes por classe em px onde o jsdom não mede layout.
**Correção:** — (um commit só de testes; extrair a matemática de cor para `test/colorMath.ts` num commit de refatoração próprio)
**Registrado em:** 2026-11-27

#### P106 — Sobras de código do visual novo: "use client" sem hook, valores repetidos e mensagens ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/app-shell/AppHeader.tsx` · `src/components/app-shell/SidebarSkeleton.tsx` · `src/components/app-shell/InviteTeamCard.tsx` · `src/components/app-shell/MenuToggle.tsx` · `src/components/passagens/SectorPicker.tsx` · `src/components/passagens/MyShiftCard.tsx` · `src/components/admin/sectors/SectorColorChoice.tsx` · `src/components/admin/NameForm.tsx` · `scripts/fetchFonts.mjs`
**Impacto:** sem perda de dados; cada item é pequeno. O `AppHeader` tem `"use client"` sem hook (veio do plano). O `SidebarSkeleton` reserva 264px fixos, e no admin, que tem dois grupos, a sidebar salta ao carregar. O `mt-auto` do `InviteTeamCard` não tem efeito. O `MenuToggle` repete "Alternar menu" num `sr-only` que o `aria-label` já dá. O `6.5rem` do `SectorPicker` está escrito 3 vezes nas classes (e uma no comentário). No estado `delivered` do `MyShiftCard`, o leitor de tela ouve "Aguardando recebimento" duas vezes (no bloco e na frase). O `SectorColorChoice` tem a prop `disabled` sem uso e nomeia o grupo duas vezes: a `legend` do `fieldset` e o `aria-labelledby` do `radiogroup` apontam para o mesmo "Cor", e o leitor de tela pode ler "Cor" duas vezes. No `NameForm`, um erro de `color` vindo do servidor cairia no campo nome (não se alcança pela tela). A mensagem de erro do `fetchFonts` pode sair com "..", e o script rodado por um caminho com link simbólico sai com código 0 sem baixar nada (o caminho documentado é `bun run fonts`).
**Correção:** — (opção: um commit de limpeza para cada arquivo, com os testes verdes antes e depois)
**Registrado em:** 2026-11-27

#### P107 — Mapas do roteiro citam o --destructive de antes do ajuste AA ⚪
**Estado:** Aberto, não triado
**Arquivos:** `.git/sdd/roadmap/map-passagem-de-turno.md` · `.git/sdd/roadmap/map-solicitacao-completa.md` · `.git/sdd/roadmap/map-solicitacoes.md` (fora do git)
**Impacto:** os três mapas dos handoffs das branches D, E e F dizem que o `--destructive` é `#d60000` no claro e `#ff8a8a` no escuro. O valor do ajuste AA (`architecture.md §10`, 2026-11-27, desvio f) é `#b80000` e `#ff9393`, com o fundo do botão em `/10` e hover `/15` no claro e em `/15` e hover `/20` no escuro; no PR B o hover escuro passou a `/18` (ver a Atualização). Quem planejar essas branches pelos mapas compara os tons de erro dos handoffs (`--err`, `--dang`) com um valor que não existe mais. A revisão do delta apontou; o `memory.md` também avisa.
**Correção:** — (opção: trocar os valores nos três mapas antes de planejar a branch D)
**Registrado em:** 2026-11-27
**Atualização (2026-11-27):** no PR B (P83) o hover escuro do `destructive` passou de `/20` para `/18` (`dark:hover:bg-destructive/18`): sobre o rodapé `accent/50` o `/20` media 4,38:1. O valor atual a gravar nos mapas é `#b80000` / `#ff9393`, fundo `/10` e hover `/15` no claro, `/15` e hover `/18` no escuro.

#### P108 — Setor rosa tem a mesma cor do cartão "Convide sua equipe" ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/app/globals.css` (`--invite` e `--sector-pink`, os dois `#f2a7c6`) · `src/components/passagens/HomeCards.tsx` · `src/components/app-shell/InviteTeamCard.tsx`
**Impacto:** a spec deu o mesmo valor aos dois tokens. No primeiro acesso do admin, com o setor escolhido em rosa, o "Convide sua equipe" fica logo acima do "Passagem do meu turno", e os dois têm o mesmo rosa. Sem borda nem sombra, os cartões coloridos se separam pela cor (`ui-rules.md §6`), e a regra "rosa só para o convite" não vale nesse caso. O rosa é a última cor da sugestão: só aparece a partir do 5º setor ativo ou por escolha do admin.
**Correção:** — (decisão do dono. Opções: outro tom para o `--invite`, outro rosa na paleta do setor, ou aceitar)
**Registrado em:** 2026-11-27

#### P109 — Estado accent sobre fundo accent: o trilho do BarList some no hover da linha e o hover do "Agora não" do PasskeyOffer quase não se vê no escuro 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/dashboard/BarList.tsx` (a linha com `hover:bg-accent`, o trilho com `bg-accent`) · `src/components/auth/PasskeyOffer.tsx` ("Agora não", `ghost` dentro do `CardFooter`) · `src/components/ui/card.tsx` (`CardFooter` com `bg-accent/50`) · `src/components/ui/button.tsx` (`ghost`, `dark:hover:bg-accent/50`) · `src/app/themeContrast.test.ts` (`STATE_CASES` e o caso do rodapé do `destructive`)
**Impacto:** é o caso que a spec do PR B (§14) previa, o `accent` que some onde o fundo já é `accent`, em três pontos que a revisão final achou. (1) No `BarList` com barras (o `DashboardRequests` usa), a parte vazia da barra é `bg-accent` opaco, e no hover a linha vira o mesmo `bg-accent`, nos dois temas: o trilho some, e a referência do 100% desaparece justo quando a pessoa aponta. Antes do PR B o hover não mudava nada (P83) e o trilho continuava visível. (2) O "Agora não" do `PasskeyOffer` é `ghost` dentro do rodapé `accent/50`: no escuro o hover põe outro `accent/50` por cima e vai de `rgb(46,45,41)` a `rgb(49,48,44)`, 1,04:1 (no claro, 1,11:1). Não é regressão (antes era 0), e a tela aparece uma vez. (3) O guarda dos fundos de estado aceita qualquer diferença de 1 nível de 8 bits: os `/50` no escuro dentro de cartão (`ghost`, `Badge` `ghost`, linha de tabela, `FieldLabel`) passam com 1,08:1, que mal se vê, e nenhuma prova por estilo calculado cobre o escuro (as sondas do C1 rodaram o `ghost` no claro de propósito). Os alfas dos `STATE_CASES` e do rodapé do `destructive` estão escritos à mão (não saem das classes, como os do `destructiveButtonAlphas()`), e o título do caso do rodapé cita "rodape", um token que não existe.
**Correção:** — (opção: o trilho com outro fundo no hover da linha, por exemplo `group-hover:bg-background`, medido nos dois temas; um hover local no "Agora não" (`dark:hover:bg-accent` opaco, 1,12:1 sobre o rodapé), registrado no `ui-registry.md`; no guarda, os alfas lidos das classes, os casos "ghost sobre o rodapé" e "trilho no hover da linha" e um piso de perceptibilidade para fundo de estado (por exemplo 1,1:1 contra o repouso, o critério que escolheu o opaco da `AdminOverview`). O piso é escolha de desenho)
**Registrado em:** 2026-11-28
**Atualização (2026-11-28):** resolvidos os itens (1) e (2) e a parte do guarda do item (3); fica aberta pelo que o piso achou nos casos que já existiam. (1) O trilho do `BarList` troca para `bg-card` no hover da linha (`group/bar-row` na linha, `group-hover/bar-row:bg-card` no trilho): as duas cores trocam de lugar, 1,23:1 no claro e 1,18:1 no escuro, em repouso e no hover. (2) O "Agora não" do `PasskeyOffer` ganhou o hover local `dark:hover:bg-input/50` (o do `outline` no escuro): 1,26:1 sobre o rodapé no escuro (era 1,04:1); no claro fica o `hover:bg-accent` do `ghost`, 1,11:1. O `accent` opaco sugerido aqui dava 1,09:1 no escuro, não 1,12:1, e ficaria abaixo do piso. (3) O `themeContrast.test.ts` ganhou o piso `STATE_MIN` = 1,1:1 (documentado no teste, no `ui-rules.md §6` e com a tabela medida no `ui-tokens.md`) e lê o token e o alfa de cada fundo das classes que o componente renderiza (`renderToStaticMarkup` do `CardFooter`, `DialogFooter`, `TableRow`, `FieldLabel`, `BarList`, `StatLink`, `PasskeyOffer` e do `Card` da `AdminOverview`, com o `className` tirado do código-fonte) ou da variante (`buttonVariants`, `badgeVariants`); nenhum alfa à mão, o rodapé do `destructive` inclusive, e o título não cita mais o "rodape". Entraram os casos "trilho no hover da linha" e "ghost sobre o rodapé", e também o `outline` sobre o rodapé do `DialogFooter` (o "Cancelar" do `ConfirmDialog` e do `CancelRequestDialog`) e o `outline` aberto. Prova por estilo calculado (`probe.mjs` no `next start` da 3202, estados `hover-barlist-*` e `hover-agora-nao-*` do `screens/provas.mjs`, nos dois temas): trilho contra a linha no hover 1,234:1 e 1,181:1, "Agora não" contra o rodapé 1,113:1 e 1,268:1, iguais ao guarda. Commits `55f3d6f`, `3acfbe6`, `c4c7b49`, `eec2fd8` e `7a5f263`. **O que ficou:** quinze combinações de caso e tema que já existiam (sete no claro, oito no escuro) ficam abaixo do piso e estão listados no guarda (`belowFloor`, que confere os dois lados: o listado continua abaixo e um caso novo abaixo falha). No claro: `outline` no hover e aberto dentro de cartão e sobre o rodapé do `DialogFooter` (1,09:1), `ghost` e `Badge` `ghost` sobre a página (1,09:1), linha de tabela e rótulo com campo sobre a página (1,05:1). No escuro: o `outline` aberto dentro de cartão (1,00:1, achado novo: o `dark:bg-input/30` do repouso vence o `aria-expanded:bg-accent` na cascata, e o fundo não muda; o guarda calcula 1,03:1, P117), `ghost` e `Badge` `ghost` dentro de cartão, linha de tabela e rótulo com campo dentro de cartão, e o rodapé do `CardFooter` e do `DialogFooter` contra o corpo (1,08:1), além do `ghost` puro sobre o rodapé (1,04:1; o único consumidor, o "Agora não", tem hover local). Trocar esses fundos nos primitivos é decisão de desenho do dono (o piso pede, por exemplo, `accent` opaco no lugar dos `/50` no escuro e outro fundo para o hover sobre a página no claro), e esses casos não têm prova por estilo calculado: o guarda mede tokens e classes.

#### P110 — visual:pairs semeia uma vez por estado e guarda o número velho do par que falha 🟡
**Estado:** Aberto, não triado
**Arquivos:** `scripts/visual/pairs.mjs` (o laço dos estados, `seeded`, e o `results[tag]` no `catch`)
**Impacto:** o `pairs.mjs` semeia o estado uma vez e mede todas as larguras em seguida, e pula a semente quando dois estados seguidos têm a mesma; a spec do PR B (§5.3) diz que ele semeia cada estado. No Início só há leitura, e os 19 pares do C1 foram reprodutíveis. Com passos que gravam (o salvamento automático da branch D, mover cartão na E), a segunda largura captura o banco já mudado, e o par deixa de ser reprodutível. Um par que falha deixa no `results.json` o número da rodada anterior, que parece atual. O código veio do plano (Task 7).
**Correção:** — (opção: semear por largura quando o estado tem passo que não é só leitura, ou sempre; gravar `{ error, at }` no par que falha. Antes dos pares da branch D)
**Registrado em:** 2026-11-28

#### P111 — Ferramentas visuais com diagnóstico enganoso e recusas que faltam ⚪
**Estado:** Aberto, não triado
**Arquivos:** `scripts/visual/config.mjs` (`assertVisualDbUrl`) · `scripts/visual/interact.mjs` · `scripts/visual/install-hooks.mjs` · `scripts/visual/paths.mjs` · `scripts/visual/capture.mjs` · `scripts/visual/pairs.mjs` · `scripts/visual/probe.mjs` · `scripts/visual/env.sh` · `scripts/visual/db.ts` · `scripts/visual/seed/` · `test/visual/envScript.test.ts`
**Impacto:** nenhum dado se perde e o C1 rodou tudo sem corrigir ferramenta; são lacunas que custam tempo a quem diagnostica, ou recusas que os chamadores de hoje não precisam. A revisão final listou: o `assertVisualDbUrl` aceita query string, e o `pg` deixa o `?host=` trocar o host (`postgres://…@127.0.0.1:54332/postgres?host=ep-exemplo.neon.tech` passa, e o `pg-connection-string` lê o host `ep-exemplo.neon.tech`; os quatro chamadores de hoje usam a constante `VISUAL_DB_URL`); a prova de falha de rede do `interact.mjs` conta qualquer `requestfailed` (um `ERR_ABORTED` de prefetch passaria o `expect.failedRequests`), e não só os que o `failRequests` abortou; o `install-hooks.mjs` sai com 1 no uso errado, e o contrato diz 2; o `readJsonInsideSdd` chama todo erro de "arquivo ausente", e o `git()` diz "não é repositório" quando o git não está instalado; o `capture.mjs` aceita um caminho com `//host` e não pega o erro do `evaluate`; o `pairs.mjs` não recusa uma caixa de região com tamanho zero, máscaras sem formato nem `--sizes` fora da faixa; o `probe.mjs` recusa o `--out` só depois de semear, aceita `--width` com lista e fora da faixa e `--only` vazio, e a lógica pura dele não tem teste pelo CLI; o `env.sh` não confere o `node -e` que gera o segredo nem usa `umask 077`; o `db.ts` derruba pelo PID (frágil no Windows) e aceita qualquer Postgres na 54332; o `envScript.test.ts` roda um comando na coleta; o caminho feliz do `inicio:entregue`, a atomicidade do `seedState` e o `reopen-invites` não têm teste.
**Correção:** — (opção: o `?host=` primeiro (recusar `search` não vazio, com um caso de teste) e a contagem do `interact.mjs` pelas requisições abortadas; o resto num commit por ferramenta, com o teste puro de cada recusa)
**Registrado em:** 2026-11-28

#### P112 — check-names --range confere só o diff líquido da branch, não cada commit 🟡
**Estado:** Aberto, não triado
**Arquivos:** `scripts/visual/check-names.mjs` (`collect()`, modo `range`)
**Impacto:** o portão (`--range=main...HEAD`) lê o `git diff main...HEAD` e as mensagens do `git log main..HEAD`. Um termo que entra num commit intermediário e sai depois não aparece no diff líquido, passa no portão e fica no histórico da branch publicada (a aba de commits do PR guarda os commits mesmo com squash). Acontece com um commit feito com `--no-verify` ou antes de o termo entrar na lista, que cresce a cada branch. No PR B não houve vazamento: a revisão final rodou o `--range=<c>^...<c>` em cada um dos 24 commits, todos com código 0.
**Correção:** — (opção: o `--range` conferir commit a commit, com o `git rev-list` e o diff de cada commit contra o pai, ou um `--per-commit` usado pelo portão da skill)
**Registrado em:** 2026-11-28

#### P113 — Um termo da lista de nomes já está na main, em cinco arquivos do PR A ⚪
**Estado:** Aberto, não triado
**Arquivos:** `.context/pendencias.md` (o título da P100, no índice e na seção) · `memory.md` · `src/components/passagens/SectorPicker.test.tsx` · `docs/superpowers/specs/2026-11-27-visual-inicio-design.md` · `docs/superpowers/plans/2026-11-27-visual-inicio.md`
**Impacto:** a abertura do PR B (C0) achou o termo da linha 23 da lista (fora do git; vem dos protótipos) nesses cinco arquivos, todos do PR A e já na `main`, fora do diff desta branch. O hook e o `--range` só olham o que muda, então ele fica onde está, e quem editar uma dessas linhas é recusado pelo hook (por exemplo, o título da P100).
**Correção:** — (decisão do dono: trocar o texto nos cinco arquivos por um inventado do `scripts/visual/vocabulary.mjs`, sabendo que a história do git continua com ele; ou, se for palavra genérica do domínio, uma linha `!` na lista, pela regra da spec do PR B §5.4)
**Registrado em:** 2026-11-28
**Atualização (2026-11-30):** continua aberta, com um caso a mais. A auditoria dos PRs #10 a #14 achou outro termo da lista (um primeiro nome de pessoa do protótipo) na mensagem do commit `16a4212`, já na `main` pública. Decisão do dono: aceitar e registrar, sem reescrever a história; um force-push não o tiraria do GitHub, porque o `refs/pull/10/head` aponta para esse commit. Daqui em diante, o portão `visual:names --range=main...HEAD` confere também as mensagens antes de todo PR (P124).

#### P114 — As cópias do protótipo baixam as fontes da rede a cada captura ⚪
**Estado:** Aberto, não triado
**Arquivos:** `scripts/visual/capture.mjs` (`openProto`) · as cópias do protótipo em `.git/sdd/` (fora do git)
**Impacto:** a cópia do protótipo carrega a Geist do Google Fonts e a Satoshi do Fontshare a cada captura. Na primeira rodada completa do C1, o par sem-turnos-390 deu 0,129% (fora da faixa): o lado do app saiu idêntico (0 px de diferença entre as rodadas) e o do protótipo diferiu em 140 px, só nas três linhas de solicitação; seis repetições deram 0,101%. A causa provável, não provada, é a fonte vinda da rede. Cada oscilação custa uma investigação, e sem rede as capturas do protótipo não saem. É a mesma dependência do build na P102, do lado do protótipo.
**Correção:** — (opção: servir as fontes do protótipo localmente, com uma rota no `openProto` que entrega as do `src/fonts/` e do `node_modules`, para tirar a rede das capturas)
**Registrado em:** 2026-11-28

#### P115 — Os guardas dos documentos não recusam uma cerca de código solta ⚪
**Estado:** Aberto, não triado
**Arquivos:** `test/uiRegistryDoc.test.ts` · `test/pendenciasDoc.test.ts`
**Impacto:** os dois guardas alternam o estado "dentro de código" a cada linha que começa com três crases. Com uma cerca solta (número ímpar), o resto do documento vira código e os cabeçalhos dali em diante somem da leitura. Foi o defeito do `4d5f3bf` no `ui-registry.md`, achado pelo `registry-diff` e pela revisão, depois do commit.
**Correção:** — (opção: um caso em cada guarda que conta as linhas de cerca e exige número par)
**Registrado em:** 2026-11-28

#### P116 — A memória de 2 s do SectorColorFade se arma em qualquer desmontagem ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/passagens/SectorColorFade.tsx` (a cor guardada na limpeza do efeito)
**Impacto:** plausível, não medido. A cor do último cartão fica guardada por 2 s em toda limpeza do efeito: desmontar ou esconder na `Activity`, não só trocar de setor. No Início com um setor, a pessoa abre Passagens e, em menos de 2 s, volta ao Início por um link que abre outro setor: o cartão novo monta e faz o fade de uma cor para a outra depois de uma navegação, contra a regra "nada anima na carga" do `ui-rules.md §9`. A volta para a mesma instância escondida na `Activity` está certa (nada anima).
**Correção:** — (opção: armar a memória só pela troca no `SectorPicker`, com um sinal explícito, ou guardar o caminho junto da cor; ou aceitar e escrever o caso no comentário e no registro)
**Registrado em:** 2026-11-28

#### P117 — Testes e sondas do PR B que provam menos do que dizem ⚪
**Estado:** Aberto, não triado
**Arquivos:** `scripts/visual/screens/provas.mjs` (`hover-statlink`) · `src/components/auth/PasskeyManager.test.tsx` · `src/components/ui/sheet.test.tsx` · `src/components/ui/tooltip.test.tsx` · `src/components/ui/button.test.tsx` · `test/visual/settle.test.ts` · `test/visual/contrast.test.ts` · `src/app/motionUsage.test.ts` · `e2e/solicitacoes.spec.ts` (cenário i) · `test/visual/installHooks.test.ts` · `test/visual/steps.test.ts` · `test/visual/paths.test.ts`
**Impacto:** sem defeito conhecido no app. A revisão final listou: a sonda `hover-statlink` compara o fundo do hover com o do pai opaco (a página), e não com o repouso do próprio `StatLink` (`bg-card`), então daria "diferente" também com o `hover:bg-muted` antigo (só as sondas do `outline` e do `ghost`, no claro, distinguem o antes do depois); o `PasskeyManager.test.tsx` trocou `toBeVisible()` por `toBeInTheDocument()` na M2, sem dizer no commit; os testes do Motion do `Sheet`, do `Tooltip` e do `Button` olham o primeiro quadro e o fim, sem o valor no meio que o `ui-rules.md §9` pede (uma duração 0 passaria); o `settle.test.ts` usa o relógio real e roda no CI (uma pausa de 60 ms no laço de eventos daria "quiet" em vez de "timeout"); dois testes do `contrast.test.ts` conferem string (`toContain("skipped")` passa sem a contagem), e o matiz do `oklch` não tem vetor; o `motionUsage.test.ts` só reconhece `motion/react` e `motion/react-m` (`import { animate } from "motion"`, `motion/react-mini`, `framer-motion/…` e `import * as X from "motion/react"` escapam); o E2E do 404 só confere URL desconhecida no primeiro nível (`/admin/nao-existe` e `/passagens/a/b` deram 404 numa medida do build, sem teste); o `installHooks.test.ts` prova o "regrava" só com conteúdo idêntico, o `sample` do `steps.test.ts` usa uma caixa constante, e o `paths.test.ts` prova o `repoRoot` só como "diferente" e "dentro".
**Correção:** — (um commit só de testes, com o vermelho conferido em cada caso: a sonda lê o fundo do mesmo elemento antes e depois do `hover`; a `MotionTree` com `waitFor(… toBeVisible())`; o `recordStyle` com um valor no meio; o relógio falso; o `auditScript()` com `lab(50 0 0)` esperando 1 pulado e o vetor `oklch(0.627955 0.257683 29.2339)` perto de `[255, 0, 0]`; o guarda do Motion recusando os outros pontos de entrada; `/admin/nao-existe` e `/passagens/a/b` no cenário i)
**Registrado em:** 2026-11-28
**Atualização (2026-11-28):** continua aberta. A revisão adversarial do fechamento do PR B (`064908c..57c2f0a`) achou mais seis casos da mesma família, todos sem defeito novo no app. (1) O `fillIn` do `src/app/themeContrast.test.ts` modela errado a cascata do escuro: supõe que uma classe de estado sem `dark:` vence o fundo de repouso, mas o `.dark\:bg-input\/30:is(.dark *)` tem a mesma especificidade (0,2,0) que o `.aria-expanded\:bg-accent[aria-expanded=true]` e vem depois no CSS. No `outline` aberto no escuro, o repouso vence: o botão aberto pinta exatamente o fundo de repouso, 1,00:1 no Chromium, e não o 1,03:1 que o guarda calcula (o `ui-tokens.md` e a Atualização da P109 passaram a dizer 1,00). O teste "o estado muda a cor de repouso" passa nesse caso, e a tela não muda. O risco: um conserto só no `aria-expanded:bg-*`, sem o `dark:aria-expanded:`, passaria no guarda e tiraria o caso do `belowFloor` sem mudar nada no escuro. Correção: no escuro e sem `dark:<estado>`, o `dark:` de repouso vence o estado do claro. (2) O passo 3 do caso (b) do `e2e/prefetch.spec.ts` ("link novo depois da carga") não detecta nada sozinho. No controle com o catch-all, os 937 e 987 pedidos atribuídos ao link novo eram da URL atual (o laço da troca de setor, que continuava), e a URL nova teve 0; na rodada vermelha, os 343 e 334 também eram da URL atual. O `library-docs.md §10` ("nos três usos que entravam no laço") e o comentário do spec ("um link novo depois da carga (cerca de 950)") dizem mais do que o passo prova. Correção: reescrever os dois textos, ou rodar o passo numa carga nova, antes da troca, medindo também o controle. (3) O `expectNoLoop` do `trackPrefetches` confere só os pedidos de segmento, não o mapa `trees`: um laço de pedidos `/_tree` passaria. Todos os laços medidos eram de segmento ou `pf=3`, então o resultado não muda. (4) O `fillWith` ignora sem avisar o modificador de importância (`hover:bg-accent!`) e a ordem invertida de variantes (`hover:dark:bg-…`). Nenhum dos dois existe hoje; com um deles, o guarda deixaria o fundo passar sem medir. Correção: lançar nos dois, como já lança no fundo arbitrário. (5) A linha e o trilho do `BarList` usam `transition-colors` de 150 ms e trocam de cor ao mesmo tempo. Perto de 50 ms, a razão entre o trilho e a linha cai a 1,018 no claro e 1,027 no escuro, abaixo do piso por uns dois quadros (de 33 a 65 ms), e volta a 1,234 e 1,181. Mal se vê; o guarda mede só o estado final. (6) Os textos de fixture do `src/app/themeContrast.test.ts` vazam para o CSS de produção: o Tailwind 4 varre o arquivo de teste e gera classes como `.group-hover\/x\:bg-input\/30` e `.hover\:bg-\[color-mix\(in_oklch\,red\,blue\)\]:hover`, esta com uma cor crua (`#b600bd`) no bundle. É CSS morto, mas fura a regra "só tokens" no artefato. Correção: tirar os testes da varredura com o `@source not` do Tailwind 4 no `src/app/globals.css` (por exemplo `@source not "../**/*.test.*";`, conferindo o caminho relativo ao CSS e que nenhuma classe de produção some do bundle), ou montar esses textos por concatenação no teste. Os itens (1) e (4) mudam o guarda; com o (1), ele passa a calcular o 1,00 que a tabela do `ui-tokens.md` já mostra, e a nota sob a tabela sai.

#### P122 — Solicitações, Solicitação completa e Dashboard (E, F e G) não foram redesenhados 🟠
**Estado:** Aberto, não triado
**Arquivos:** `src/components/solicitacoes/` · `src/components/dashboard/` · `src/components/app-shell/PageHero.tsx`
**Impacto:** os PRs #12 a #14, com o título "Visual novo", trouxeram só o `h1` pelo `PageHero`, seeds e configurações de medição. As três telas seguem no visual antigo; o preview do #4 §8 ficou sem dono; o diálogo "Nova solicitação" (T19) não existe; o Dashboard segue com o Recharts e os componentes da Fase 5. A única regressão de uso (o colapso dos filtros de Solicitações) saiu no hotfix de 2026-11-30.
**Correção:** — (passos 5 a 7: refazer pela skill, uma tela por vez, cada uma a partir da `main` depois do merge da anterior; o detalhe está em `.git/sdd/auditoria/restantes.md`, fora do git)
**Registrado em:** 2026-11-30
**Atualização (2026-12-01):** continua aberta. A Etapa 0 de cada tela refaz as configurações de cópia do protótipo e as de tela (para a E: `?setor`, `visao` e os estados além do Quadro, R-17); o `visual:proto` recusa as cópias antigas com a lista de nomes nova (P124). Na G, medir de novo o par "vazio", porque o seed do vazio mudou (P123).
**Atualização (2026-12-01):** o fechamento de Passagens deixou prontas, para a E: `OPERATION_PAGE_SIZE` na Tabela (Solicitações segue com 50 por página até lá, PF-E7), o `SwitchRow`, o modo link do `Segmented` e `filters/`; para a E e a G: trocar as cópias do campo de data pelo `DateRangeField` (as cópias do Dashboard e de Solicitações migram nelas).
**Atualização (2026-12-02):** a parte da E (Solicitações) foi refeita pela skill `handoff-visual` na branch `feat/visual-solicitacoes-refeita` (aguarda o merge do dono): busca sempre visível e filtros num sheet que aplica na hora, com pílulas removíveis (`RequestsScope` otimista); seletor de visão em `Segmented` por links; Quadro com trilho e arrastar e soltar (só um atalho, com "Desfazer"); Lista em grupos; Tabela numerada de 20 em 20; vazios e esqueleto no layout novo. Entraram as peças compartilhadas `StatusCircle`, `SwitchRow`, `SheetSection`, o modo link do `Segmented`, a pele `wide` do `FilterSheet`, `ChipGroup size`, `UserAvatar` 26 e os tokens `--column` e `--shadow-card`. As pontas soltas estão na P131. **Correção da Atualização de 2026-12-01 acima:** o `SwitchRow` e o modo link do `Segmented` **não** existiam depois do fechamento de Passagens; nasceram nesta branch (Tasks 5 e 6). A linha antiga fica, por ser histórico; vale esta. A F (Solicitação completa) e a G (Dashboard) seguem.
**Atualização (2026-12-02):** a parte da F (Solicitação completa, o preview e o Dialog global) foi refeita pela skill `handoff-visual` na branch `feat/visual-solicitacao-detalhe-refeita` (aguarda o merge do dono): a página `/solicitacoes/[id]` em duas colunas com cartões `panel`, cabeçalho próprio (`RequestPageHeader`), Dados e Itens, "Mudar status", linha do tempo e comentários nas duas peles por `layout`; o preview em painel solto e bottom sheet, com a barra fixa e os selos por portal (`RequestSheetStatus`); o `CancelReasonForm` (`dialog` e `inline`); o Dialog global com a casca nova, `dialogMotion` e o X com tooltip (P47); o `error.tsx` do slot (P54); o "Nova solicitação" com só a casca (SF-D1; o desenho do diálogo não chegou). Entraram `Card panel`, `Badge 2xl`, `Button` `danger-solid`/`accent`/`pill-sm`/`pill-dialog`, `UserAvatar` 30, os tokens `--shadow-dialog` e `--shadow-preview` e o tom `on-danger` do campo `surface`. Ficou de fora, por decisão do dono (SF-D4), o passe de pixel consolidado (P135); as pontas soltas estão na P136 e as decisões de regra na P133 e na P134. Resta a G (Dashboard).

#### P127 — Pontas soltas do fechamento de Passagens 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/passagens/HandoverHistory.tsx` · `src/components/passagens/SectorPicker.tsx` · `src/components/ui/select.tsx` · `src/components/admin/PaginationControls.tsx` · `.git/sdd/visual/proto` (fora do git)
**Impacto:** sem perda de dados nem regressão visível; o que a revisão final e a triagem de menores deixaram de fora do PR. (1) B-2: o `query` que o `SectorPicker` recebe vem dos filtros do servidor, não dos otimistas; quem toca num filtro e, antes de a transição acabar, troca de setor tem o filtro novo descartado (a action redireciona com a query antiga e disputa com o `router.replace` em voo; janela de centenas de ms, só o admin). (2) `src/app/(app)/passagens/page.test.tsx`: o caso "não desenha o seletor" procura um `data-slot="skeleton-picker"` que o código nunca usa (só o filtro por `h-12` prova algo), e o resumo do esqueleto não tem o `flex-wrap` da tela. (3) `e2e/passagens.spec.ts`: o `hasRing` só prova que há `box-shadow` ou contorno no foco, não a espessura nem o contraste do anel. (4) `e2e/passagens.spec.ts` (peso dos avatares): os data URIs são contados no HTML inteiro, sem separar o payload do RSC da marcação da lista. (5) `src/hooks/useDebouncedCommit.ts`: o `flush` só é usado pelo teste do hook (o `HandoverHeader` chama `commitDate()` direto e o `DateRangeField` usa `cancel()` e o próprio `settle`); manter ou tirar. (6) `scripts/visual/seed/states/passagens.ts`: o ramo `many` de `seedRows` ficou sem uso e o `if (confirmerIndex === delivererIndex)` de `protoRows` é redundante com o `while` seguinte. (7) `src/components/ui/select.test.tsx`: dois casos falham sob carga de uma rodada paralela grande e passam sozinhos. (8) O hover `bg-primary/90` da ação primária da linha e o estado `aria-disabled` (.35) das setas da paginação não estão no `themeContrast.test.ts`. (9) `src/components/filters/DateRangeField.tsx`: um `cn` de um argumento, as classes do rótulo repetidas nas duas peles, e o `sent` que não reenvia a mesma digitação se o servidor a recusar com a URL igual. (10) As cópias do protótipo do Início em `.git/sdd/visual/proto` (fora do git) são de outra época e dois estados não têm cópia: regenerar antes do próximo par do Início. (11) O menu do `Select` abre com a opção marcada destacada (o foco do teclado do Base UI); o protótipo não destaca: fica assim, registrado como resíduo de 0,2% no `pixel.md`.
**Correção:** — (B-2: o `SectorPicker` dentro do escopo lê `useHistoryScope().filters` para montar o query, ou o setor fica desabilitado enquanto `isPending`; os demais, triar um a um: a maioria cabe num commit de limpeza)
**Registrado em:** 2026-12-01
**Atualização (2026-12-01):** o item (7) saiu no portão do fechamento: o caso do chevron em `select.test.tsx` espera a mola assentar (`waitFor`) em vez de cronometrar 700 ms; a suíte de componentes inteira passou (2010 de 2010). Os outros itens seguem abertos.
**Atualização (2026-12-01):** a Passagem de turno refeita (D) fechou o item (10): as cópias do protótipo do Início foram regeneradas com `processo/proto.config.mjs` e as regressões de Início e Passagens saíram limpas no pixel. O item (11) vale também para o menu do turno do Preenchendo (a opção marcada vem destacada; resíduo de 0,06% a 1440 e 0,36% a 390 no `pixel.md`). Os itens (5) e (9) seguem como estavam: a D não mudou o `useDebouncedCommit` nem o `DateRangeField` (o `HandoverHeader` continua chamando `commitDate()` direto). Os demais seguem abertos.
**Atualização (2026-12-02):** o item (7) voltou com o outro caso: no portão da Solicitação completa refeita (F), "a opção levada pelo teclado leva o anel de foco (focus-visible, inset), sem anel no hover do mouse" falhou uma vez na rodada de `src/components` (3216 de 3217) e passou sozinho três vezes e na rodada inteira seguinte (3217 de 3217). A F não toca no `Select`; o caso ainda cronometra a espera em vez de esperar o estado.

#### P128 — Corrigir com motivo: a saída pelo shell e pelo voltar do navegador descarta a correção sem confirmação 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/passagens/CorrectionForm.tsx`
**Impacto:** a correção com motivo não tem autosave. Com alteração ou motivo digitados, a navegação pelos links do shell e o voltar do navegador descartam a alteração e o motivo sem confirmação. O `beforeunload` cobre recarregar e fechar a aba, e o voltar "Resumo" e o "Cancelar" pedem confirmação (PD-E14). O Next não tem bloqueio de navegação do cliente para o shell inteiro; é a exceção à regra "texto digitado nunca se perde" no `ui-rules.md`.
**Correção:** —
**Registrado em:** 2026-12-01

#### P129 — Pontas soltas da Passagem de turno refeita 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/ui/input.tsx` · `src/components/ui/textarea.tsx` · `src/components/ui/toast-undo.tsx` · `src/components/passagens/HandoverForm.tsx` · `src/components/passagens/HandoverHeader.tsx` · `src/components/passagens/NewHandover.tsx` · `src/components/passagens/HandoverDetail.tsx` · `src/components/passagens/QuantityCounter.tsx` · `src/components/ui/select.tsx` · `src/components/passagens/CorrectionsTimeline.tsx` · `src/components/passagens/CorrectionChangesCard.tsx` · `src/components/app-shell/RailLayout.tsx` · `src/components/passagens/HandoverDetailSkeleton.tsx` · `src/app/themeContrast.test.ts`
**Impacto:** sem defeito de dados nem de regra de negócio; o que a revisão final deixou de fora do PR. (1) O par do placeholder e do anel no tom `on-pastel` do `surface` (`Input` e `Textarea`) só foi medido sobre o amarelo; falta no `themeContrast.test.ts`. (2) O `surface` não tem estilo de `aria-invalid`: nenhum formulário da D mostra erro no campo, mas a E, a F e a G vão precisar. (3) O foco depois do "Desfazer" (`showUndoToast`, `onUndo` do `HandoverForm`): por teclado, o foco vai ao `body`, e falta o E2E que prova no navegador que o reemit do toast com o mesmo `id` mantém o foco no botão por mais de 7 s (WCAG 2.2.1). (4) A marca de módulo do foco do turno (`focusShiftOnMount` em `HandoverHeader.tsx`): se o cabeçalho desmonta enquanto salva, o foco é puxado ao turno numa passagem que não trocou. (5) Os pares de hover por filtro (`brightness`) da pílula (`NewHandover.tsx`), do link (`HandoverDetail.tsx`) e do "+" (`hover:bg-primary/80` em `QuantityCounter.tsx`) não estão no `themeContrast.test.ts`; a folga é grande, falta a medida. (6) O `SelectItem` de 42px (`min-h-[42px]` em `ui/select.tsx`) fica abaixo de 44px abaixo de 860px nos filtros de Passagens. (7) A troca antigo → novo das correções sem texto (`<del>` e `<ins>` em `CorrectionsTimeline.tsx`) não tem texto para o leitor de tela (a troca fica só nas marcas visuais); falta o texto só-leitor ("de" e "para"). (8) O rail (`RailLayout.tsx`) e o `CorrectionChangesCard.tsx` não têm Motion: a lista de alterações cresce e encolhe sem transição (decisão do dono). (9) O esqueleto do resumo (`HandoverDetailSkeleton.tsx`, usado em `[id]/page.tsx`) também cobre `?editar=1`, onde a tela é outra. (10) O campo numérico do contador (`QuantityCounter.tsx`) usa o anel do `Input` base (`ring-ring/50`), sem o contorno de 2px do restante da peça.
**Correção:** — (triar item a item; (1), (5) e (6) cabem num commit de testes e de ajuste de classe, (3) pede um E2E, (8) pede a decisão do dono)
**Registrado em:** 2026-12-01

#### P130 — Observação do recebimento: sair da tela descarta o texto digitado sem confirmação 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/passagens/ConfirmReceiptForm.tsx`
**Impacto:** a observação do recebimento (opcional, até 500 caracteres) é texto livre de uma tela nova, sem autosave nem rascunho local (PD-E14). Quem digita e sai da tela sem confirmar o recebimento (link do shell, voltar, recarregar ou fechar a aba) perde o texto sem aviso. É a outra exceção à regra "texto digitado nunca se perde" do `ui-rules.md` §2.7, além da P128.
**Correção:** — (opções: `beforeunload` com texto digitado e confirmação na saída, como no "Corrigir com motivo"; ou um rascunho local)
**Registrado em:** 2026-12-01

#### P131 — Pontas soltas da Solicitações refeita 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/solicitacoes/RequestListRow.tsx` · `src/components/solicitacoes/RequestTable.tsx` · `src/components/filters/FiltersButton.tsx` · `src/app/themeContrast.test.ts` · `src/features/requests/activeFilters.ts` · `src/features/requests/requestFilters.ts` · `src/components/solicitacoes/NewRequestDialog.tsx` · `src/components/solicitacoes/RequestListGroup.tsx` · `scripts/visual/seed/states/solicitacoes.ts` · `e2e/solicitacoes.spec.ts` · `src/components/solicitacoes/useBoardDrag.ts` · `src/components/solicitacoes/RequestColumn.tsx` · `src/components/solicitacoes/RequestCard.tsx` · `src/components/solicitacoes/statusStyle.ts` · `src/components/solicitacoes/useRequestMove.ts` · `src/components/ui/segmented.tsx` · `src/components/filters/SheetSection.tsx`
**Impacto:** sem defeito de dados nem de regra de negócio; o que a revisão final (lentes A, B e C, com a triagem da C) e as re-revisões deixaram de fora do PR. (1) Foco e contraste por estado das peças novas: o anel `ring-3 ring-ring/50` na linha da Lista (`RequestListRow`), na linha da Tabela (`RequestTable`) e na pílula "Filtros" (`FiltersButton`) mede cerca de 2,1:1 no claro e 2,6:1 no escuro contra o cartão, abaixo de 3:1 (a mesma dívida do anel `ring-ring/50`; o cartão do Quadro já usa 2px em `--ring`); o E2E prova que o anel existe, não o contraste dele; o foco do `SwitchRow`, do "Mover para…", da busca, do X do chip e dos itens do `Segmented` em link não tem prova por estilo computado; no `themeContrast.test.ts` faltam os pares do texto da pílula ativa, do rótulo das pílulas em hover, do "Mover para…" em hover (`brightness` 1,08), do chip `sm` marcado, do botão `disabled` do "Ver N" e do X do chip (hover e disabled das peças novas, e o `muted-foreground` sobre `card` e `accent` das pílulas); o bloco "pares do Quadro" só confere que a lista contém o par, não mede. (2) A regra "diferente do padrão" está repetida em `activeRequestFilters` (`activeFilters.ts`) e em `filtersActive` (`requestFilters.ts`) e pode divergir; juntar quando houver o próximo filtro, num commit de refatoração. (3) O tooltip `md:hidden` do gatilho `hero` do `NewRequestDialog` pode reabrir por foco quando o diálogo fecha no celular e o foco volta ao círculo (só em touch com teclado; some no Esc ou no toque; falta um E2E mobile). (4) A nota do grupo da Lista (`RequestListGroup`, `whitespace-nowrap`) pode estourar a 360 de largura; o E2E mediu 390. Medir a 360 e, se estourar, `whitespace-normal` abaixo de 400. (5) A paridade de dias no status do seed visual (`scripts/visual/seed/states/solicitacoes.ts`) só está provada com o relógio das 18:00; uma segunda hora (por exemplo 23:30 em UTC-3) protegeria a virada do dia. (6) `waitForTimeout` fixos em `e2e/solicitacoes.spec.ts` (o helper e três cenários, de 100 a 700 ms): fonte provável de flake no CI; trocar por `expect.poll` quando virar problema. (7) O `dragleave` do `useBoardDrag` lê `relatedTarget`, que o Safari e o Firefox entregam nulo: o realce "over" pode apagar por um quadro ao passar de um filho para outro dentro da coluna (cosmético; testar na passagem do piloto). (8) O selo da Solicitada e da Cancelada (`bg-accent`, `statusStyle.ts`) some sob o hover `bg-accent` da linha da Tabela (`RequestTable`): o texto e o ícone seguem legíveis, só a pílula some. (9) O contorno da coluna válida do arrasto (`RequestColumn`: `--border` sobre `--column`) fica perto de 1,1:1, abaixo dos 3:1 do 1.4.11; o README desenha assim, a coluna "over" (cor do status) é visível e o arrasto é só um atalho; o dono decide se sobe para `--muted-foreground`. (10) O texto do cartão arrastável (`RequestCard`, `draggable` no `<li>`, SE-E12) não se seleciona com o arrasto do mouse em ponteiro fino, só por duplo clique: limite conhecido; a alternativa é restringir a alça a uma área. (11) O `useRequestMove` só dispensa, na desmontagem, o último toast "Desfazer": um anterior ainda aberto (um mover seguido de outro em menos de 7 s) sobrevive e, se tocado, roda o mover sem o movimento otimista (o servidor ainda confere o `from`). (12) O `Segmented` em modo link com `disabled` ainda abre pelo botão do meio (`auxclick`) e tem `aria-disabled` só no `nav`; nenhuma tela usa `disabled` em modo link hoje. (13) O título da seção do sheet (`SheetSection`) é um `<span>` dentro de `<section>` sem nome: leitor de tela não navega por título nem por região (os controles têm `aria-label` próprio; já era assim em Passagens). (14) O "Desfazer" de uma entrega grava um evento novo (`requestStatusEvent`) e a solicitação continua casando com o filtro "Entregue em", que olha a primeira entrega: coerente com a D13 e a SO-D15, mas não documentado (`src/components/solicitacoes/useRequestMove.ts`, `src/features/requests/lists.ts`). (15) O " · {setor}" do rótulo do item em "Todos os setores" vem do setor atual do item (`item.sectorId`, `listFilterItems` em `src/features/requests/choices.ts`), não do snapshot da solicitação; hoje coincidem, e um item que mudar de setor mostraria o setor novo.
**Correção:** — (triar item a item; (1) e (6) cabem num commit só de testes, (2) num de refatoração, (4) pede a medida a 360, (9) pede a decisão do dono)
**Registrado em:** 2026-12-02

#### P132 — E2E (y) de Solicitações: a coluna do Quadro sai sem `--column` em algumas execuções do CI 🟠
**Estado:** Aberto, não triado
**Arquivos:** `e2e/solicitacoes.spec.ts` (caso (y), linha 1947) · `.github/workflows/ci.yml` (cache do build do Next) · `src/app/globals.css` (`--column`)
**Impacto:**
- **A falha:** no CI do PR #20, que só mudou `.md`, o caso (y) falhou nas duas tentativas da primeira execução. A coluna "Solicitada" saiu com fundo `rgba(0, 0, 0, 0)`. A sonda `color: var(--column)` voltou com a cor do texto do tema escuro, ou seja, a página não tinha `--column` (nem o do `:root`, que vale nos dois temas).
- **O que não explica:** na segunda execução, com o mesmo `.next/cache` restaurado por `restore-keys` (de outra versão do `src`), o caso passou. Nas execuções sem cache restaurado (o PR #19 e o push da `main` depois dele), também passou. A causa não está confirmada.
- **Por que importa:** uma falha dessas deixa a `main` vermelha e trava todo PR (`library-docs.md §11`).
**Correção:** — (pista: na próxima falha, abrir o `trace.zip` do relatório do Playwright e ver qual arquivo CSS a página carregou e se ele tem `--column`; o PR #21 tirou o `restore-keys` do cache do Next como precaução, sem prova de que resolve; ver também o item (6) da P131, os `waitForTimeout` fixos do mesmo spec)
**Registrado em:** 2026-12-02

#### P133 — No preview, sair por um link com o motivo ou um comentário digitado descarta o texto sem confirmação 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/solicitacoes/RequestSheetDetail.tsx` · `src/components/solicitacoes/RequestComments.tsx` · `src/components/solicitacoes/CommentComposer.tsx` · `src/components/solicitacoes/CancelReasonForm.tsx` · `src/components/solicitacoes/RequestStatusActions.tsx`
**Impacto:** SF-E24. No preview da solicitação, a pessoa que digitou o motivo do cancelamento (bloco inline) ou um comentário e sai pelo "Abrir página completa" (navegação de documento) perde o texto sem aviso; o mesmo vale para o "Ver comentários anteriores" na página (recarrega). Fechar o painel (Esc, véu, "Fechar") também descarta, de propósito, como o X da D (`ui-rules.md §2.7`); só o primeiro Esc com o bloco de cancelamento ou o "Apagar comentário?" aberto preserva o texto. Mesma família da P128 e da P130. Sem perda de dado já gravado.
**Correção:** — (opção: `beforeunload` enquanto houver texto no compositor ou no motivo, ou rascunho em memória por solicitação, que é escopo novo)
**Registrado em:** 2026-12-02

#### P134 — O app oferece "Cancelar solicitação" numa solicitação Entregue e o protótipo do handoff não ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/requests/access.ts` (`canCancel`) · `src/components/solicitacoes/RequestStatusActions.tsx`
**Impacto:** Regra de negócio da Fase 4: `canCancel` é `canMove` e o status diferente de Cancelada, então a solicitação Entregue também mostra "Cancelar solicitação". O protótipo do handoff #5 não oferece o botão nesse status. A F não mudou a regra e o app segue mostrando; a decisão é do dono.
**Correção:** — (opção: manter, ou `canCancel` só até Em trânsito, com teste de `access.ts` e do `RequestStatusActions`; decisão do dono)
**Registrado em:** 2026-12-02

#### P135 — A F fechou sem o passe de pixel consolidado 🟡
**Estado:** Aberto, não triado
**Arquivos:** `.git/sdd/visual-solicitacao-detalhe/pixel-cabecalho.md` · `pixel-corpo.md` · `pixel-comentarios.md` · `pixel-dialogos.md` (fora do git) · `src/components/solicitacoes/RequestSheet.tsx` · `src/components/solicitacoes/RequestSheetDetail.tsx`
**Impacto:** SF-D4: por decisão do dono, depois do diagnóstico de ritmo, o pixel parou na área do preview. Cinco commits de pixel entraram (`be13ae5`, `9b82053`, `3baf524`, `8c75e99`, `f2f778f`; o último sem revisão de área). Não rodaram a área do preview inteira nem a rodada final dos pares (protótipo × app, as três larguras e o estado a 1100), e não há `pixel.md` consolidado com as regiões explicadas; os relatórios por área ficam em `.git/sdd/visual-solicitacao-detalhe/pixel-*.md`. A conferência visual da F é a da legibilidade (C5, 126 capturas), da revisão por tarefa e do E2E.
**Correção:** — (opção: rodar `visual:pairs` do preview e da página na próxima sessão visual e corrigir só a classe 1 da trilha enxuta; ou aceitar o resíduo)
**Registrado em:** 2026-12-02

#### P136 — Pontas soltas da Solicitação completa refeita 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/ui/dialog.tsx` · `src/components/solicitacoes/RequestSheet.tsx` · `src/components/solicitacoes/RequestDetailBody.tsx` · `src/components/solicitacoes/RequestSheetDetail.tsx` · `src/components/solicitacoes/MoveStatusButton.tsx` · `src/app/(app)/@detalhe/(.)solicitacoes/[id]/error.tsx` · `src/components/admin/team/PasswordResetLinkButton.tsx` · `src/components/ui/card.tsx` · `src/components/ui/badge.tsx` · `src/components/ui/button.tsx`
**Impacto:** Sem defeito de dados nem de regra; o que as revisões por tarefa deixaram de fora do PR. (1) O X absoluto do Dialog rola junto com o conteúdo quando o painel tem `overflow`, não conferido no navegador. (2) O `KeyedSheetBody` do `RequestSheet` (a `key` por id dentro do `Suspense`, `498f535`) não tem teste de unidade; só o E2E o cobre. (3) Provas só por classe, sem efeito medido: `Card panel`, `Badge 2xl`, as variantes e tamanhos novos do `Button`, o `py-0` do `MoveStatusButton`, a geometria da linha do `TimelineStep`, o 44 e o título do `error.tsx`, a página e o preview do `MoveStatusButton`. (4) A lateral sticky com `overflow` pode cortar o anel de foco e a sombra dos cartões (pixel e E2E não conferiram). (5) Falta um E2E do link longo do `PasswordResetLinkButton` dentro do Dialog novo. (6) Salto de cerca de 8px na troca do esqueleto para o conteúdo real do preview, e o `h2` do título do preview, sem medida (o pixel foi pulado, P135).
**Correção:** — (triar item a item; (2) e (3) cabem num commit só de testes; (1), (4) e (6) pedem a medida no navegador, junto com a P135)
**Registrado em:** 2026-12-02

#### P137 — As cores de turno do handoff do Dashboard reprovam o guarda da paleta dos gráficos 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/app/globals.css` (`--chart-1..3`) · `src/app/chartPalette.test.ts` (piso `DELTA_E_MIN = 15`) · `.context/ui-tokens.md §4`
**Impacto:** o handoff do Dashboard pede cores de turno novas: azul `#74b1e7` (escuro) e `#2f6aa3` (claro), âmbar `#d6ae5a` (escuro, já escurecido de `#e4bb67` para entrar na banda de luminosidade) e `#9a6a1c` (claro), lilás `#b3a6e6` (escuro) e `#6a55c0` (claro). Medidas contra o guarda, reprovam: o azul × lilás colapsa nas simulações de deuteranopia, protanopia e tritanopia nos dois temas (ΔE2000 de 1,2 a 10,4 contra o piso de 15) e o lilás × `chart-4` em tritanopia no escuro. Por isso o restyle manteve as cores atuais (`--chart-1..3`: laranja, azul e roxo) e o `MetricCard`, o `SpendingRing` e o gráfico de estoque não mudaram de cor. Sem defeito de dado nem de regra; falta decidir o desvio do handoff.
**Correção:** — (decisão do dono: outro lilás, outro conjunto de cores de turno ou afrouxar o piso; a regra do projeto é nunca afrouxar o piso, e sim ajustar o token)
**Registrado em:** 2026-12-02
**Atualização (2026-12-03):** continua aberta. A rodada 2 dos cards e gráficos do Dashboard (`feat/visual-dashboard-graficos`) refez o `MetricCard` e o gráfico de Controles no desenho do handoff, mas manteve as cores de turno atuais (`--chart-1..3`): a linha, a área (`fill-chart-N` a `.08`, `SHIFT_FILLS` e `segmentFill` em `chartColors.ts`) e os pontos do cartão usam a cor do turno em foco, sempre por classe literal, e o guarda da paleta (`chartPalette.test.ts`) acha o `MetricCard` e o `SituationDonut` pelo nome. A troca para o azul, o âmbar e o lilás do handoff segue dependendo da decisão do dono. O `SpendingRing`, que a pendência cita, foi substituído pelo `SituationDonut` (cores de situação, não de turno) e o gráfico de estoque virou barras com o token `bar`: as cores de turno só chegam ao `MetricCard`.

#### P138 — O restyle do Dashboard saiu sem o passe de pixel e com pontas soltas do handoff 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/dashboard/DashboardPeriodPicker.tsx` · `src/components/kokonutui/metric-card.tsx` · `src/components/kokonutui/spending-ring.tsx` · `src/components/dashboard/StockTrendChart.tsx` · `src/components/dashboard/DashboardBlockBoundary.tsx` · `src/features/dashboard/*`
**Impacto:** o restyle do `/dashboard` (trilha de restyle do MVP, sem mudar dado nem regra) saiu sem os pares de pixel (protótipo × app). A conferir quando houver tempo: (1) a largura de 360px do segmentado do período, a quebra do formulário do intervalo ao lado do trilho e a largura do campo de data (136px); (2) o chip de setor do `MetricCard` em "Todos os setores" sem a bolinha de cor (a cor do setor não chega ao cartão; `src/features/dashboard/*` ficou de fora); (3) o centro do anel com só o número no repouso (o handoff pede "Passagens / no período"); (4) o gráfico de estoque ainda é a linha do Recharts (o handoff pede barras com a linha de média); (5) o anel ainda gira por arraste (o handoff tira o giro); (6) o `--bar` e a "Média N" (DB-D5, do SQL) não existem; (7) o auditor de legibilidade só achou o falso positivo da P109 e a bolinha `bg-info` do ícone de "Abertas agora" no escuro (círculo `info` sobre `card`; o sinal vem do ícone); (8) o fallback do `DashboardBlockBoundary` (bloco que quebrou) ainda mostra o `h2` antigo (`text-lg font-semibold`), não o `SectionTitle`. Da revisão única do PR, ficaram para depois: (9) a mensagem de erro do intervalo ("A data inicial precisa ser igual ou anterior à final.") pode alargar a pílula do campo com erro e empurrar o "Até" e o botão (não renderizado: conferir); (10) o esqueleto `stats` não reserva a altura real de Solicitações (tiles de 96px em uma coluna no celular) nem os seis tiles de Passagens, e dá um salto de layout na hidratação; (11) o rank "01" da lista numerada entra no nome acessível ("01 ... em 2 solicitações 6 unidades"): talvez `aria-hidden` no rank, decisão de produto; (12) `font-mono` no `ChartContainer` do `StockTrendChart` pode valer também para o tooltip do Recharts (não conferido); (13) o comentário de `src/app/themeContrast.test.ts` (~linha 1904, "As linhas do BarList ficam direto na página, sem Card") e os nomes dos casos de 1751 e 1757 ("sobre a página") envelheceram: o `BarList` agora é ele mesmo um `Card panel` e a linha mora no `--card` (só texto; arquivo compartilhado, ficou de fora por regra de convivência).
**Correção:** — (opção: rodar `visual:pairs` do Dashboard numa sessão visual e corrigir só a classe 1 da trilha enxuta, com o (8) junto; (2), (4), (5) e (6) mexem em dado, gráfico ou interação e pedem decisão do dono; ou aceitar o resíduo)
**Registrado em:** 2026-12-02
**Atualização (2026-12-03):** continua aberta, com menos itens. A rodada 2 dos cards e gráficos (`feat/visual-dashboard-graficos`) resolveu: (3) o centro do donut, em repouso, mostra "Passagens / no período" (o `SituationDonut`); (4) o gráfico de estoque são barras com a linha de média, sem Recharts (`StockTrendChart`); (5) o donut não gira mais (DB-D3, sem `slider` nem ponteiro); (6) o token `--bar` e a "Média N" existem (DB-D5: `StockItemMetric.average`, calculada no SQL). O item (12) deixou de existir: o estoque não usa mais o `ChartContainer` nem o tooltip do Recharts. O item (2), o chip de setor sem a bolinha de cor, virou a P149. Seguem abertos (1), (7), (8), (9), (10), (11) e (13). Os cards refeitos saíram só com a verificação por tarefa e a auditoria de legibilidade: o alinhamento da unidade no número do `MetricCard` (linha de base do `inline-flex` do `RollingNumber`) e a conferência de pixel (itens 03, 04, 21 e 26 do handoff) ficam para o `visual:pairs`. O `spending-ring.tsx` citado em Arquivos foi removido.

#### P139 — "Confirmar senha nova" e a checagem de tamanho no cliente não entraram em Redefinir senha 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/auth/ResetPasswordForm.tsx` · `src/lib/auth/errors.ts` · `src/components/auth/authFormError.ts`
**Impacto:** o handoff de Redefinir senha traz um segundo campo, "Confirmar senha nova", e o código `PASSWORD_MISMATCH` (só do cliente: a API do Better Auth não o conhece; ele moraria no `ResetPasswordForm` e em `src/lib/auth/errors.ts`), mais a checagem do tamanho da senha no cliente antes de chamar a API. Nada disso entrou: é lógica nova, e as telas de acesso saíram na trilha de restyle, sem mudar regra de autenticação. Hoje há um campo só (o olho de "Mostrar senha" ajuda a conferir), o tamanho se confere pelo `minLength` e `maxLength` nativos e pelo erro do servidor (`PASSWORD_TOO_SHORT` e `PASSWORD_TOO_LONG`, que já aparece sob o campo). Sem perda de dado nem falha de segurança; quem digita a senha nova errada só descobre ao entrar.
**Correção:** — (opção: um segundo `AuthField`, com o olho único por `visible` e `onVisibleChange` do `PasswordField`, e o `PASSWORD_MISMATCH` no cliente, com teste de comportamento e o caso no `e2e/redefinir-senha.spec.ts`; o dono decide se vale o campo a mais, que contraria a regra de ouro do atrito)
**Registrado em:** 2026-12-03

#### P140 — A página do convite não mostra o avatar de quem convidou, e o /bem-vindo e a PasskeyOffer ficaram como estavam 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/app/(auth)/convite/[token]/page.tsx` · `src/components/auth/InviteSignup.tsx` · `src/components/auth/PasskeyOffer.tsx` · `src/app/(app)/bem-vindo/page.tsx` · `src/app/(app)/@detalhe/bem-vindo/page.tsx` · `src/app/api/avatar/`
**Impacto:** dois pontos do handoff do Convite ficaram de fora do restyle. (1) O avatar de quem convidou: a rota `/api/avatar` exige sessão e quem abre o convite ainda não tem; a coluna de texto fica só com o título e a frase (nome, setor, num chip, e papel, em texto). (2) O handoff manda tirar a rota `/bem-vindo` (`src/app/(app)/bem-vindo/` e o espelho no `@detalhe`) e absorver a `PasskeyOffer` no próprio convite. Ficaram como estão: o cadastro por e-mail vai a `/bem-vindo` (o social, pelo `newUserCallbackURL`) e a oferta de passkey continua lá. Sem defeito de dado nem de regra; o fluxo tem um passo a mais do que o desenho.
**Correção:** — (decisão do dono sobre onde consumir o convite sem `/bem-vindo` e para onde vai o "Agora não": hoje seria o Início, até o "Configurar perfil" existir; para o avatar, a opção é o `avatarDataUri` no servidor, se o id de quem convidou entrar no `findInviteByToken`, ou aceitar a página sem ele)
**Registrado em:** 2026-12-03
**Atualização (2026-12-03):** o fluxo do convite agora é convite, `/bem-vindo` (a oferta de passkey) e **Configurar perfil** (`/perfil/configurar`, o primeiro acesso, no grupo `(foco)`, sem o shell): o `requireUser` leva quem tem o perfil por completar a essa tela, e o `/bem-vindo` aceita o perfil incompleto (`allowIncompleteProfile`) para a oferta de passkey acontecer antes. A rota do avatar passou a `/api/avatar/v2/<id>` (`avatarDataUri` deixou de existir; o que a pendência chama de opção do `avatarDataUri` hoje seria uma resposta pública da rota, que segue exigindo sessão). Ficam abertos os dois pontos do texto: o avatar de quem convidou (o convidado ainda não tem sessão) e a decisão de tirar o `/bem-vindo` e absorver a passkey no convite; o "Agora não" e o fim da passkey seguem para o Início (`/`), e o portão do Início leva a Configurar perfil enquanto o perfil estiver por completar.

#### P141 — Tile de status duplicado e logos dos provedores com cor crua fora do alcance do guarda ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/auth/ResetPasswordForm.tsx` (`ResetStatus`) · `src/components/auth/InviteUnavailable.tsx` · `src/components/auth/providerLogos.ts` · `src/app/rawColors.test.ts`
**Impacto:** sem defeito de comportamento. (1) O tile de 64x64 inclinado (−4°, raio 22) existe duas vezes: no `ResetStatus` (`warning` com `Unlink`, `success` com `Check`) e no `InviteUnavailable` (`bg-card` com o ícone do motivo). (2) O `providerLogos.ts` guarda os hex oficiais do Google e do Facebook num `.ts` porque o `rawColors.test.ts` só varre `.tsx` (a mesma lacuna da P98): as cores são da marca de terceiros, sem tema, mas ficam fora de qualquer guarda.
**Correção:** — (extrair o `AuthStatusTile` num commit só de refatoração, com os testes verdes antes e depois; para os logos, avaliar uma exceção declarada no guarda, com lista fechada como a do `mutedBackground`, ou um componente de logo `.tsx`; decidir junto da P98)
**Registrado em:** 2026-12-03

#### P142 — As telas de acesso saíram sem o passe de pixel 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/app/(auth)/` · `src/components/auth/` · `src/components/app-shell/PublicHeader.tsx` · `.git/sdd/` (fora do git: o protótipo e os pares)
**Impacto:** Entrar, Redefinir senha e Convite foram feitas na trilha de restyle, sem pares de pixel (protótipo × app) nem rodada de `visual:pairs`: a prova foi a revisão por tarefa, a auditoria de legibilidade (`visual:audit`) e o E2E. As medidas vieram do README do handoff e da compilação do Tailwind, não do navegador. A conferir contra o protótipo quando houver tempo: os cortes de 760 e 960px (o app usa `max-[760px]` no lugar do `max-[759px]` do README, porque o Tailwind gera `max-[N]` como `width < N` e o 759 deixaria esse viewport sem lado), o `h1` de 84, 64 e 44px, o cartão de raio 34, o padding e o gap das duas disposições, o tile e a frase do convite com o chip do setor. Sem perda de dado nem de regra.
**Correção:** — (rodar o `visual:pairs` das três telas nas três larguras e corrigir só a classe 1 da trilha enxuta; ou aceitar o resíduo, como na P135)

#### P143 — Funcionalidades dos handoffs adiadas para depois do MVP 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/admin/` · `src/features/admin/` · `src/app/(app)/admin/` · `src/app/(app)/conta/` · `src/app/(app)/bem-vindo/` · `src/components/dashboard/` · `docs/superpowers/specs/2026-12-02-visual-cadastros-design.md`
**Impacto:** o MVP fecha com o restyle dos handoffs (trilha de restyle do MVP, `architecture.md §10`) sem as funcionalidades novas que eles desenham; nada disso é defeito, é o que ficou para depois. (1) Onboarding (o rascunho no servidor ou gravar direto, e o backfill de `setupCompletedAt` dos administradores que já existem). (2) Configurar perfil e o editor de avatar por partes (o modelo de avatar único, a migração e o backfill de quem já tem conta). (3) As sessões ativas e o IP na tela da Conta. (4) O `admin_event` da "Atividade recente" da Administração (19 Server Actions e o aceite do convite gravando evento; sem `orgId`; atenção à LGPD, porque a tabela guarda nome de pessoa e o nome de referência do convite). (5) A P23, editar o nome da pessoa. (6) A Arc no dashboard (e a remoção do Recharts). (7) O avatar de quem convidou na página do convite. (8) Nos cadastros do admin, o que o handoff desenha além do restyle: a barra do dia e a prévia ao vivo dos Turnos, a prévia ao vivo de Setores, o aviso de "Desativar bloqueado" pré-checado, confirmar antes de desativar (`alertdialog`), a seção "Inativos" recolhida de Itens, o ↑↓ trocando só entre os ativos, "Descartar o que você digitou?" nos modais, o contador nas abas de setor e o setor no cabeçalho do modal. (9) Na Equipe e no hub: o resumo "N ativas · M inativas", o "Descartar o link?" (hoje, com o link do convite ou da nova senha na tela, clicar fora e Esc não fecham o modal: só o X e os botões), o avatar à esquerda do título em "Editar pessoa" e o círculo de check em "Convite gerado", a pilha de avatares com a inclinação alternada de ±4° do desenho (hoje vem de `avatarTilt`), e a "Atividade recente" da Administração (item 4).
**Correção:** — (cada item volta numa rodada própria depois do MVP, pelos handoffs e specs que já existem; para os cadastros, a spec `docs/superpowers/specs/2026-12-02-visual-cadastros-design.md` §6 e as decisões D4 a D12 dela)
**Registrado em:** 2026-12-03
**Atualização (2026-12-03):** o item (2), Configurar perfil e o editor de avatar por partes, foi entregue na branch `feat/perfil-avatar` (PR A, aguarda o merge do dono): a combinação única por pessoa (rosto + fundo, índice único), a migração `0006` com o backfill de quem já tinha conta (perfil concluído, sem avatar), a tela `/perfil/configurar` no grupo `(foco)` e a rota `/api/avatar/v2` (`architecture.md §10`, PA-D1 a PA-D7). Os demais itens seguem abertos (o Onboarding, que é o PR B, e o restante da lista).
**Atualização (2026-12-03):** o item (1), o Onboarding, foi entregue na branch `feat/onboarding` (PR B, aguarda o merge do dono): a tela `/configuracao` (seis etapas, cada uma gravando direto, sem rascunho), a tabela `operation_settings` de linha única com a migração `0007` (que marca os bancos que já têm setor como concluídos, o backfill que o item pedia) e o redirecionamento do administrador antes do perfil (`architecture.md §10`, PB-D1 a PB-D8). Ficam abertos o restante da lista e as pontas soltas do Onboarding (P162 a P169).
**Atualização (2026-12-08):** o item (3) do `/conta`, as sessões ativas e o IP na tela, foi entregue na branch `feat/conta-sessoes` (cartão `ActiveSessions`, com o IP e o navegador de cada sessão; detalhes na P144). Fica aberto o resto da lista.

#### P144 — A Conta saiu sem o que o dono cortou (sessões ativas e editor de avatar) e com três desvios do handoff 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/app/(app)/conta/page.tsx` · `src/components/account/ProfileCard.tsx` · `src/components/account/SessionCard.tsx` · `src/components/app-shell/UserAvatar.tsx` · `src/app/globals.css`
**Impacto:** o handoff da Conta traz mais do que o restyle entregou. (1) Cortado pelo dono: "Sessões ativas" (`listSessions`, `revokeSession` e `revokeOtherSessions` do Better Auth, o contador e o diálogo de confirmação), o editor de avatar (`AvatarEditor`, o botão "Editar avatar"/"Criar avatar" e o aviso "sem avatar") e o bloco do aparelho atual do cartão "Sessão" (hoje só "Você entrou como {e-mail}.", o "Sair" e o link de privacidade). (2) Desvios do desenho: o avatar é o `UserAvatar` de 84 ampliado por `className` a 188px (160 no celular), porque o componente não tem esse tamanho, e a sombra é o `shadow-toast` no lugar de um `--shadow-avatar` (token novo em `globals.css`, que a sombra do protótipo pediria). (3) O limite de 1040px do conteúdo da Conta, do README, não foi aplicado: vale o container do layout de `(app)` (1240px), para o `h1` alinhar com o das outras telas. Sem perda de dado nem de regra.
**Correção:** — (decisão do dono se as sessões ativas e o editor de avatar voltam; se sim, um handoff próprio, com testes de comportamento e o E2E; para o avatar, um tamanho 188/160 no `UserAvatar` e o `--shadow-avatar` em `globals.css`, com os dois temas medidos no guarda de contraste)
**Registrado em:** 2026-12-03
**Atualização (2026-12-03):** o editor de avatar voltou à Conta no PR A (branch `feat/perfil-avatar`, aguarda o merge do dono), como o cartão "Editar perfil" entre o topo e as passkeys: o mesmo formulário da tela de primeiro acesso (`ProfileSetup` em `mode="edit"`, com o `AvatarEditor` e o nome), e o `ProfileCard` segue decorativo. O avatar do `ProfileCard` leva o `avatarVersion` no `?v=`, então a imagem troca na hora ao salvar. Seguem abertos: as sessões ativas, o bloco do aparelho atual do cartão Sessão, o tamanho 188/160 do `UserAvatar` e o `--shadow-avatar` (itens 1 e 2 do texto, menos o editor).
**Atualização (2026-12-03):** o editor de avatar da Conta saiu do cartão "Editar perfil" e virou um diálogo aberto pelo `ProfileCard` (o avatar com o selo de lápis e o botão "Editar avatar" ou "Criar avatar"), como no handoff da Conta; o aviso "sem avatar" (`NoAvatarNotice`) também entrou. O tamanho 188/160 do avatar é feito por `className` sobre o `UserAvatar` de 84, e a sombra é o `--shadow-toast`. Seguem abertos: as sessões ativas, o bloco do aparelho atual do cartão Sessão e o `--shadow-avatar`.
**Atualização (2026-12-08):** as sessões ativas voltaram à Conta (branch `feat/conta-sessoes`): o cartão `ActiveSessions` entra depois das passkeys, com a lista das sessões da própria pessoa (aparelho e navegador tirados do user agent por `describeUserAgent`, ícone de computador ou celular, IP, último acesso e a marca "Este aparelho"), o "Encerrar" de cada sessão e o "Encerrar as outras sessões", os dois com confirmação, toast e a contagem. A lista é lida direto da tabela `session` (o `listSessions` do Better Auth recusa sessão com mais de 1 dia); revogar usa `revokeSession` e `revokeOtherSessions`, e a sessão atual não se encerra pela lista (para ela há o "Sair"). As actions `revokeSessionAction` e `revokeOtherSessionsAction` recusam o id de outra pessoa (`NOT_FOUND`), o da sessão atual e, na demonstração, as contas protegidas; a tela esconde os botões nesse caso. A frase de IP e navegador da `/privacidade` ganhou o motivo "mostrar a você, na Conta, os aparelhos". Seguem abertos: o bloco do aparelho atual do cartão Sessão e o `--shadow-avatar`; a P178 e a P179 saem daqui.

#### P145 — Pontas soltas da Privacidade, do Erro e da Conta: raios arbitrários, cabeçalho a 320px, import cruzado e ilha de cliente ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/auth/AuthCard.tsx` · `src/components/privacy/PrivacySectionBlock.tsx` · `src/components/privacy/PrivacyIndex.tsx` · `src/components/account/ProfileCard.tsx` · `src/components/account/SessionCard.tsx` · `src/app/privacidade/page.tsx` · `src/components/app-shell/PublicHeader.tsx` · `src/components/app-shell/ErrorState.tsx` · `src/components/app-shell/ErrorRetryButton.tsx` · `src/components/auth/authButton.ts` · `src/app/global-error.tsx`
**Impacto:** sem defeito de comportamento. (1) Raios arbitrários: `rounded-[34px]` vive no `AuthCard`, no cartão da última seção da Privacidade e no `ProfileCard` e no `SessionCard` da Conta (a escala `rounded-*` não tem esse passo); `rounded-[28px]` (o índice da Privacidade, o mesmo do grupo da nav) e `rounded-[22px]` (o aviso de rascunho, as linhas de passkey) também são valores soltos. (2) O cabeçalho público a 320px (marca, "Voltar" em pílula e o switch) soma cerca de 318px: folga mínima, não conferida no navegador. (3) O `app-shell` passou a importar de `components/auth` (o `AuthButton` no `ErrorRetryButton` e o `authButtonClass` no `ErrorState`). (4) O `global-error.tsx` não tem o switch de tema: fora do layout raiz faltam o script do tema e os providers (a P95 segue aberta). (5) O `PrivacyIndex` é uma ilha de cliente só para a rolagem não entrar no histórico (com a âncora pura, o "Voltar" da página desfaria rolagens em vez de levar de volta ao convite): JS num índice que seria estático. Da revisão única do PR: (6) as listas da Privacidade perdem a semântica de lista no Safari/VoiceOver (o preflight põe `list-style: none` e o `li` virou flex com bolinha própria; o Biome recusa `role="list"` no `ul` por redundante: avaliar o `biome-ignore` ou outro marcador); (7) o cabeçalho público a 320px com o "Voltar" em pílula pode estourar (estimativa de 282 a 318px contra 288 úteis; a Satoshi usa `display: swap`): conferir num print e, se estourar, esconder o rótulo do pílula abaixo de ~360px com `sr-only`; (8) o avatar da Conta vai como data URI no HTML e no payload RSC, repetido com o da sidebar (cerca de 70 KB a mais por visita; o Início faz igual): avaliar `/api/avatar/v1/<userId>`; (9) `(app)/conta/page.test.tsx` só prova o título antes da sessão e os exports: falta provar que papel, nome, e-mail e a semente chegam aos cartões (uma asserção num E2E existente, por exemplo "COLEGA" para o operador).
**Correção:** — (avaliar tokens de raio na escala do `ui-tokens.md` §5 e trocar os valores soltos num commit só de refatoração; medir o cabeçalho a 320px no `visual:audit`; avaliar mover o `AuthButton` e o `authButtonClass` para uma pasta comum, como `components/ui`; o item 4 é a P95; o item 5 aceitar, salvo se o índice ganhar outro jeito de não empilhar histórico)
**Registrado em:** 2026-12-03

#### P146 — Privacidade, Erro e Conta saíram sem o passe de pixel 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/app/privacidade/` · `src/components/privacy/` · `src/app/error.tsx` · `src/app/global-error.tsx` · `src/app/not-found.tsx` · `src/app/(app)/error.tsx` · `src/app/(app)/not-found.tsx` · `src/components/app-shell/ErrorState.tsx` · `src/app/(app)/conta/` · `src/components/account/` · `src/components/auth/PasskeyManager.tsx` · `.git/sdd/` (fora do git: o protótipo e os pares)
**Impacto:** a Privacidade, as cinco páginas de erro e a Conta foram feitas na trilha de restyle, sem pares de pixel (protótipo × app) nem rodada de `visual:pairs`: a prova foi a revisão por tarefa, a auditoria de legibilidade (`visual:audit`) e o E2E. As medidas vieram do README do handoff e da compilação do Tailwind, não do navegador. A conferir contra o protótipo quando houver tempo: a lateral `sticky` e o índice da Privacidade a 1000px e os cortes de 760 e 1000px; o código decorativo de 200px e o `h1` de 64px do erro (fora do app o celular corta em 760, e o README fala em 860 para o erro); o cartão de perfil da Conta (avatar de 188px, sombra, raios 40 e 34) e a grade de duas colunas a 900px de área útil. Sem perda de dado nem de regra.
**Correção:** — (rodar o `visual:pairs` das três telas nas três larguras e corrigir só a classe 1 da trilha enxuta; ou aceitar o resíduo, como na P135 e na P142)
**Registrado em:** 2026-12-03

#### P147 — O Recharts ficou sem consumidor nas telas e continua instalado ⚪
**Estado:** Aberto, não triado
**Arquivos:** `package.json` (`recharts` 3.8.0 e o `react-is` 19.3.0 fixado com ele) · `bun.lock` · `src/components/ui/chart.tsx` · `src/components/ui/chart.test.tsx` · `src/app/rawColors.test.ts` · `test/uiRegistryDoc.test.ts` · `.context/ui-registry.md` (entrada `Chart`) · `.context/library-docs.md` · `.context/architecture.md`
**Impacto:** sem defeito; peso morto e documentação que descreve uma dependência que nenhuma tela usa. Desde 2026-12-03 o `StockTrendChart` é de barras em HTML e CSS (DB-D5) e o `ChartContainer` do `ui/chart.tsx` não tem consumidor: só o teste dele e o `rawColors.test.ts` o citam. A decisão do dono de tirar o Recharts é de 2026-11-27 (DB-D2) e falta só executá-la.
**Correção:** — (um commit só de remoção: conferir que nada mais usa o `react-is`, `bun remove recharts react-is`, apagar `ui/chart.tsx` e `chart.test.tsx`, tirar a menção do `rawColors.test.ts` e o `Chart` das listas de `test/uiRegistryDoc.test.ts`, e retirar das docs a entrada `Chart` do registro e os parágrafos do recharts do `library-docs.md` (§2, §6, §9, §10 e §15) e da tabela de stack do `architecture.md`; um cabeçalho `###` que some do registro é de propósito, como o `SpendingRing`; `check-types`, `lint` e Vitest verdes antes e depois)
**Registrado em:** 2026-12-03

#### P148 — O `--bar` do handoff fica abaixo de 3:1 de objeto gráfico sobre o cartão 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/app/globals.css` (`--bar`) · `src/components/dashboard/StockTrendChart.tsx` · `.context/ui-tokens.md` (a linha `bar`) · `src/app/themeContrast.test.ts` (só mede texto)
**Impacto:** as barras do estoque em repouso (`bg-bar`: `#d6d1c6` no claro e `#4a4843` no escuro, o valor do handoff) dão 1,52:1 (claro) e 1,64:1 (escuro) sobre `card`, abaixo dos 3:1 que a WCAG 1.4.11 pede de um objeto gráfico; a barra do último dia e a do dia lido (`foreground`) se destacam delas em 11,31:1 e 7,95:1. O dado não depende da cor (o número grande, a tabela `sr-only` e o `aria-valuetext` trazem o valor de cada dia), mas nenhum guarda mede o token: hoje ele passa sem prova.
**Correção:** — (decisão do dono: manter o valor do handoff, com o desvio registrado no `ui-tokens.md`, ou escurecer (claro) e clarear (escuro) o `--bar` até 3:1 sobre `card`, medindo os dois temas num guarda de objeto gráfico) **Atualização (2026-12-03):** na revisão do PR o `--bar` foi levado a 3:1 (claro `#8f8a7e`, 3,44:1; escuro `#77746b`, 3,20:1, medidos com a conta do `themeContrast.test.ts`), então o valor do handoff deixa de valer; o que sobra aberto é um guarda no `themeContrast.test.ts` que meça o token.
**Registrado em:** 2026-12-03

#### P149 — O chip de setor do MetricCard ainda não tem a bolinha de cor do handoff ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/dashboard/controls.ts` · `src/features/dashboard/types.ts` (`ControlItemMetric`) · `src/components/dashboard/DashboardControls.tsx` · `src/components/kokonutui/metric-card.tsx` · `src/components/app-shell/SectorChip.tsx`
**Impacto:** sem defeito de dado nem de regra. (1) Em "Todos os setores" (admin) o chip do setor no cabeçalho do `MetricCard` mostra só o nome; o handoff põe a bolinha de 7px com a cor do setor. Falta o dado: `ControlItemMetric` não traz `sector.color`, então o cartão não tem a cor. Com o dado, basta trocar o chip pelo `SectorChip` (o desenho de 22px que já existe). (2) A conferir contra o protótipo: o que os gráficos de Controles e de Estoque mostram no dia sem passagem no período.
**Correção:** — (acrescentar `sector.color` em `controls.ts` e `types.ts`, passar ao cartão e usar o `SectorChip`; o (2) pede o par de pixel do `visual:pairs` do Dashboard, junto da P138)
**Registrado em:** 2026-12-03

#### P150 — Os estados `vazio` de Setores, Equipe e Administração dos Tweaks não são literalmente vazios ⚪
**Estado:** Aberto, não triado
**Arquivos:** `scripts/visual/seed/states/cadastros.ts` (`setores:vazio`, `equipe:vazio`, `administracao:vazio`) · `scripts/visual/seed/states/index.ts` (`seedState`, que busca setores e pessoas antes da transação) · `scripts/visual/seed/world.ts` (`resetVariable`) · `scripts/visual/tweaks.mjs` (os rótulos "Vazio (todos desativados)", "Vazio (sem convites pendentes)" e "Vazio (primeiro acesso)") · `test/visual/cadastrosStates.test.ts`
**Impacto:** só de ferramenta, sem defeito no app. Das sete telas com `vazio`, quatro (Destinos, Turnos, Itens e Conta) ficam com 0 linhas; as outras três não: `setores:vazio` desativa os 4 setores (a tela mostra "Nenhum setor ainda." e os 4 em "Inativos"), porque as pessoas moram nos setores (`user.sector_id`), os convites os citam e o `seedState` procura setores e pessoas antes de zerar; `equipe:vazio` mantém as 4 pessoas do mundo (a Ana olha e as outras têm sessão) e só zera os convites pendentes; `administracao:vazio` é o primeiro acesso (setores, destinos e as 3 outras pessoas desativados, nada apagado), então o hub (que só conta o que está ativo) mostra tudo em 0. Quem quiser ver o estado vazio de verdade dessas três telas não o encontra no painel.
**Correção:** — (follow-up de uns 60 linhas, se o dono quiser: rebaixar os 3 operadores a administradores sem setor, apagar os convites de operador (se algum ainda não foi usado, o `visual:people` quebra) e mover as buscas do `seedState` para depois do `resetVariable`; o `resetVariable` já recria por nome o que um `vazio` apagou, e o teste de ordem dos 14 estados cobre o resto)
**Registrado em:** 2026-12-03
**Atualização (2026-12-03):** a técnica do follow-up entrou no PR B (`feat/onboarding`) para um estado novo, o `onboarding:vazio`: os três operadores viram administradores desativados e sem setor, os convites que citam setor saem, setores, turnos, itens e destinos são apagados de verdade, e o `seedState` recria os setores que faltam (`restoreBaseSectors`) **antes** de procurá-los, com o arquivo de estado devolvendo os ids de depois. Continua aberta para os `vazio` de Setores, Equipe e Administração (que seguem desativando em vez de apagar); o caminho agora existe e o `onboarding:vazio` é o exemplo, com o preço aceito de perder os três convites de operador do mundo (`library-docs.md §22`, `test/visual/onboardingStates.test.ts`).

#### P151 — O painel de Tweaks só tem estados da Ana: faltam o colega, a troca de pessoa, o convite válido e a página "Algo deu errado" 🟡
**Estado:** Aberto, não triado
**Arquivos:** `scripts/visual/tweaks.mjs` (o REGISTRO e os `links` da pasta "Públicas") · `scripts/visual/seed/states/` (estados novos) · `src/components/visual/VisualTweaks.tsx` · `src/lib/visualTweaks.ts` (o portão só deixa a Ana ver o painel)
**Impacto:** só de ferramenta. (1) O painel oferece só estados com `person: "ana"`: os de colega (Bruno, Carla e Diego: os `*-operador-*`, `dashboard:dados-colega-escuro` e `passagem-de-turno:resumo-voce-entregou`) ficam de fora, e para vê-los é preciso entrar como a pessoa e rodar o `visual:seed state` à mão, porque o painel não aparece para ninguém além da Ana. (2) As telas sem sessão (Entrar, Redefinir senha com e sem token, Convite indisponível, Privacidade e Página não encontrada) entram só como links para abrir numa janela anônima, sem estado. (3) Faltam: o convite VÁLIDO (precisa de um estado que crie o convite com um token conhecido; hoje só há o `/convite/visual-token-invalido`), a página "Algo deu errado" (`error.tsx`: precisa de um erro provocado só no app visual) e a troca de pessoa no painel (sair e entrar como outra sem digitar a senha de teste).
**Correção:** — (decidir o que vale a pena: um estado `convite:valido` com token fixo e o link na pasta "Públicas"; um gatilho de erro só no app visual, atrás do mesmo portão do `VisualTweaksGate`; e uma ação "Entrar como" no painel, que hoje o portão (só a Ana) não permite, então exige abrir o portão para as pessoas de teste do banco visual)
**Registrado em:** 2026-12-03

#### P152 — O `resetVariable` apaga passkeys e convites criados à mão a cada estado, e a "Atividade recente" da Administração não tem estado ⚪
**Estado:** Aberto, não triado
**Arquivos:** `scripts/visual/seed/world.ts` (`resetVariable`, `removeExtras`, `restoreBaseCatalog`) · `scripts/visual/seed/states/cadastros.ts` (`administracao:cheio`) · `test/visual/resetWorld.test.ts`
**Impacto:** só de ferramenta. (1) Para os estados `vazio` e `cheio` não deixarem nada para o próximo (regra central: aplicar `cheio`, `vazio`, `cheio` e um estado antigo dá o mesmo banco que o antigo sozinho), o `resetVariable` apaga, a cada estado aplicado, todas as passkeys, os convites criados por alguém na tela e o que não é do mundo base (pessoas, turnos, itens, destinos e setores de fora de `VISUAL_*`), e recria por nome o que um `vazio` apagou (turno, item e destino recriados ganham id novo). Efeito: a passkey ou o convite que a Ana criar à mão no app visual some quando ela escolher outro estado no painel; os convites pendentes já eram cancelados antes. (2) A "Atividade recente" da Administração não tem estado, porque a tabela `admin_event` não existe nesta branch (é uma das funcionalidades adiadas da P143); o `administracao:cheio` mostra o hub sem ela.
**Correção:** — (o (1) é o preço da regra e só se trata se alguém precisar manter o que criou: nesse caso, um estado "sem reset" ou uma lista do que preservar; o (2) entra no estado `administracao:cheio` quando a P143 trouxer a `admin_event`, com eventos de vários tipos e dias)
**Registrado em:** 2026-12-03

#### P153 — O `updateUser` do Better Auth ainda aceita `name` sem a validação de 1 a 40 do perfil ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/lib/auth/createAuth.ts` (sem hook em `databaseHooks.user.update`) · `src/features/profile/schemas.ts` (`profileNameSchema`, a regra de 1 a 40) · `src/lib/auth/createAuth.test.ts` (o bloco "campos protegidos: input false vale também no updateUser" cobre papel, setor, desativação, perfil concluído e avatar, mas não o `name`)
**Impacto:** a tela e a Server Action `saveProfileAction` normalizam o nome (NFC, espaços colapsados, de 1 a 40 caracteres, contando pontos de código), mas o `POST /api/auth/update-user` do Better Auth, que qualquer sessão válida alcança direto, grava o `name` que vier, sem a normalização e sem o teto. A interface nunca chama esse endpoint: só quem monta a requisição à mão (ou um cliente futuro) escreveria um nome de 300 caracteres, vazio ou só com espaços, e a pessoa só alteraria o próprio nome (papel, setor, desativação, perfil e avatar estão fora do `updateUser`, com `input: false`). Sem escalonamento de privilégio.
**Correção:** — (opção: um `databaseHooks.user.update.before` que passa o `name` pelo mesmo `profileNameSchema` e recusa o que não vale, com o caso no bloco do `createAuth.test.ts`)
**Registrado em:** 2026-12-03

#### P154 — O cadastro por convite não limita o nome e o perfil o limita a 40 ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/auth/InviteSignup.tsx` (o campo de nome, sem `maxLength`) · `src/lib/auth/createAuth.ts` (`databaseHooks.user.create.before`, que só cuida de papel e setor) · `src/features/profile/schemas.ts` (`PROFILE_NAME_MAX_LENGTH = 40`; o comentário do arquivo fala em 60 para o cadastro, mas nada no código impõe esse limite) · `src/features/admin/names.ts` (`NAME_MAX_LENGTH = 60`, dos cadastros do admin) · `src/components/profile/ProfileSetup.tsx` (o `profileNameSchema` do primeiro acesso)
**Impacto:** quem se cadastra pelo convite com um nome de mais de 40 caracteres chega à tela "Configurar perfil" com o campo já fora do limite e precisa encurtá-lo para entrar (a tela mostra "O nome pode ter no máximo 40 caracteres." e mantém o resto do formulário). Um atrito pequeno no primeiro acesso (a regra de ouro), e dois limites diferentes para o mesmo campo (60 nos cadastros do admin, 40 no perfil, nenhum no convite). Quem é convidado já vem com o nome do convite quando o administrador o preenche. (A Conta deixou de ter esse atrito: ela edita só o avatar, sem o nome. Ver a Atualização de 2026-12-03 mais abaixo.)
**Correção:** — (opção: pôr o mesmo limite e a mesma normalização no `InviteSignup` e no `databaseHooks.user.create.before` (de preferência com o `profileNameSchema`), ou subir o limite do perfil para 60 e unir os dois números)
**Registrado em:** 2026-12-03
**Atualização (2026-12-03):** na revisão do PR A (`feat/perfil-avatar`) entrou o efeito no "Editar perfil" da Conta: o nome de 41 a 60 caracteres também trava o salvar do avatar por lá, não só o primeiro acesso. Continua aberta; subir o limite do perfil para 60 resolveria os dois lados de uma vez.
**Atualização (2026-12-03):** o cartão "Editar perfil" saiu da Conta (o avatar passou a se editar num diálogo, `AvatarEditorDialog`, e só o avatar: `saveAvatarAction`, sem o nome), então o atrito de 41 a 60 caracteres na Conta acabou. Continua aberta só para o primeiro acesso (o `ProfileSetup`, que segue com `profileNameSchema` de 40).

#### P155 — A corrida do avatar só é provada em sequência no SQL, não com duas conexões de verdade 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/features/profile/saveProfile.ts` (`AVATAR_RACE`, o 23505 do índice `user_avatar_combo_unique`) · `src/features/profile/saveProfile.test.ts` · `drizzle/0006_perfil_avatar.sql` · `src/db/schema/migration0006.test.ts`
**Impacto:** o PGlite dos testes tem uma conexão só, então a corrida (duas pessoas salvando a mesma combinação ao mesmo tempo) é provada em sequência: o teste força a violação do índice depois da pré-checagem. Isso prova o tratamento (o 23505 vira `AVATAR_RACE`, sem erro 500 e sem gravar nada) e o índice, mas não que duas transações concorrentes no Postgres de verdade (Neon, `READ COMMITTED`) terminem com um vencedor e um erro tratado, nem que a pré-checagem e o índice se comportem igual sob concorrência. É a invariante central do avatar ("único na equipe"): vale uma prova com concorrência real antes de a equipe crescer.
**Correção:** — (um teste contra um branch efêmero do Neon, ou contra um Postgres de verdade no CI, com duas conexões e dois `saveProfile` em `Promise.all` para a mesma combinação, esperando um `ok` e um `AVATAR_RACE`)
**Registrado em:** 2026-12-03

#### P156 — A imagem do avatar de outras pessoas fica velha até uma navegação completa depois que elas o trocam ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/app/api/avatar/v2/[seed]/route.ts` (`Cache-Control: private, no-cache` e `ETag`) · `src/lib/avatarUrl.ts` (o `?v=` só existe para quem está logado: `Authz.avatarVersion`) · os componentes que chamam `avatarUrl(id)` sem versão (as listas de Passagens e de Solicitações, a Equipe, os cartões do Início)
**Impacto:** a rota revalida a cada pedido (`no-cache` mais `ETag`, com 304), mas o navegador reaproveita a imagem que já está carregada no documento: quando o Bruno troca o avatar, a Carla segue vendo o antigo nas páginas que já tem abertas e nas navegações dentro do app (o shell fica montado e as rotas ficam preservadas pelo `<Activity>`) até recarregar a página. A própria pessoa vê a troca na hora (a sidebar e o "Seu perfil" levam `?v=` da combinação). Só estética, e a troca de avatar é rara.
**Correção:** — (opção: levar a versão de cada pessoa (`avatarVersionOf`, a combinação) nas consultas das listas e passá-la ao `avatarUrl`; ou aceitar o atraso até o próximo carregamento)
**Registrado em:** 2026-12-03

#### P157 — O catálogo de cabelo usa 30 das 63 variantes do DiceBear notionists ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/lib/avatarParts.ts` (`AVATAR_PARTS`, `hair: { count: 30 }`) · `src/lib/avatarRender.ts` · `drizzle/0006_perfil_avatar.sql` (o sorteio do cabelo dos usuários que já existiam, de 1 a 30)
**Impacto:** o estilo `notionists` tem 63 variantes de cabelo; o catálogo do Configurar perfil usa as 30 que o handoff escolheu (`variant01` a `variant30`), então 33 penteados nunca aparecem no editor. Sem defeito: é a escolha do desenho, e o editor tem de caber numa grade que se escolhe sem rolar muito. O que limita o catálogo é a chave canônica do rosto (`07-05-06-02-22-00-00-23`, dois dígitos por parte), que comporta até 99 variantes por parte.
**Correção:** — (opção, se o dono quiser mais penteados: subir `hair.count` num PR próprio; os rostos já gravados seguem válidos e únicos, e a migração `0006` não se refaz)
**Registrado em:** 2026-12-03

#### P158 — A combinação de avatar de quem foi desativado continua reservada ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/db/schema/auth.ts` (o índice `user_avatar_combo_unique`, sem `where`) · `src/features/profile/takenCombos.ts` (`listTakenCombos` inclui os desativados, de propósito: o índice também os conta) · `src/features/admin/people.ts` (a desativação não mexe no avatar)
**Impacto:** a pessoa que deixa a equipe (conta desativada, não apagada) segue dona do rosto + fundo dela para sempre: ninguém mais pode montar essa combinação e o editor mostra "EM USO" por alguém que a equipe já não vê (só aparece nas passagens antigas). Com 16 fundos por rosto e milhões de rostos isso não aperta, mas a combinação de quem saiu também não volta ao catálogo; e quem é reativado já a encontra reservada. Sem defeito de dado.
**Correção:** — (decisão do dono: soltar a combinação ao desativar (anular `avatar_face` e `avatar_bg`, e a equipe passa a ver as iniciais dele nas passagens antigas); ou trocar o índice por um parcial `where deactivated_at is null` e filtrar o `listTakenCombos`, com o cuidado de a reativação recusar se a combinação já foi tomada)
**Registrado em:** 2026-12-03

#### P160 — Trocar o nome pelo perfil reescreve a autoria histórica sem rastro 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/features/handovers/home.ts` · `src/features/handovers/summary.ts` · `src/features/requests/comments.ts` · `src/features/requests/lists.ts` (os nomes de autor, entregador, confirmador e comentarista vêm de um `JOIN` vivo com `user.name`) · `src/features/profile/saveProfile.ts` (grava o nome novo sem registro do antigo)
**Impacto:** quem troca o nome no perfil (no primeiro acesso ou no "Editar perfil" da Conta) muda o `user.name`, e toda tela que mostra o nome de uma pessoa o lê por `JOIN` vivo: o entregador, o confirmador e o autor de uma correção nas passagens, quem abriu a solicitação e quem comentou. Uma passagem já confirmada passa a mostrar o nome novo, sem registro do nome antigo, do novo, de quem trocou nem de quando. Isso fere o princípio de que nada é sobrescrito em silêncio (`architecture.md` §3, D13): a passagem confirmada é registro operacional, e quem a ler daqui a meses vê a autoria com um nome que a pessoa só passou a usar depois. Os itens já guardam o nome na hora (`itemNameSnapshot`); a pessoa não. A troca é rara e é só da própria pessoa; não há escalonamento de privilégio.
**Correção:** — (decisão do dono entre: aceitar, registrando o trade-off nas decisões do PA (`architecture.md` §10); registrar a troca (nome antigo, novo, quem, quando) como se faz na correção da passagem; ou travar o nome depois da primeira passagem confirmada, com a mudança só pelo administrador)
**Registrado em:** 2026-12-03
**Atualização (2026-12-03):** o cartão "Editar perfil" saiu da Conta: depois do primeiro acesso a própria pessoa não troca mais o nome (só o avatar), então a reescrita sem rastro fica restrita ao primeiro acesso. Continua aberta para o caso em que o nome voltar a poder ser trocado (P171).

#### P161 — A rota do avatar custa duas consultas por imagem a cada navegação ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/app/api/avatar/v2/[seed]/route.ts` (`getAuthz` e `findUserAvatar`; `Cache-Control: private, no-cache`) · `src/lib/avatarUrl.ts`
**Impacto:** com `private, no-cache` o navegador pergunta à rota a cada uso da imagem, e cada pergunta custa duas consultas ao banco (a sessão, em `getAuthz`, e a linha da pessoa, em `findUserAvatar`), mesmo quando a resposta é 304: uma lista com N pessoas gera 2N consultas por navegação. O `immutable` da rota antiga zerava isso (o navegador nem perguntava). Sem defeito hoje, com a equipe pequena e a lista paginada; vira custo se o Neon (CU-h) ou o tempo das listas pesarem.
**Correção:** — (opção, se pesar: `max-age` curto com `stale-while-revalidate`, ciente da P156: o atraso para ver o avatar novo de outra pessoa sobe de "até a próxima navegação completa" para o `max-age`; quem troca o próprio avatar segue vendo na hora pelo `?v=`)
**Registrado em:** 2026-12-03

#### P162 — O rascunho do Onboarding não é persistido: a etapa inicial deriva dos dados e quem parou em Convites volta à Revisão ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/onboarding/validation.ts` (`initialStep`, `resolveStep`) · `src/features/onboarding/snapshot.ts` · a tela `/configuracao` (`src/components/onboarding/`)
**Impacto:** não há tabela de rascunho nem etapa guardada (PB-D2): setor, turno, item e destino gravam no momento em que a pessoa os confirma, e a tela abre na primeira etapa que tem pendência, ou na Revisão se não tem nenhuma. Quem sai depois de revisar e volta cai de novo na Revisão, não na etapa em que estava; quem parou em Convites (a última, que não tem pendência) também volta à Revisão e precisa avançar mais um passo. Os convites já criados seguem pendentes e aparecem na etapa. Nada se perde: só o lugar. O que não vira dado (a aba de setor selecionada em Turnos ou Itens, o formulário aberto pela metade) também não volta.
**Correção:** — (opção, se atrapalhar: guardar a última etapa vista num cookie da própria tela, sem tabela, só para a pessoa continuar de onde saiu; as pendências continuam mandando sobre ele, e o `resolveStep` já nunca deixa pular uma)
**Registrado em:** 2026-12-03

#### P163 — O link do convite só existe no momento da criação: depois de recarregar, a lista do Onboarding só oferece Cancelar ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/onboarding/actions.ts` (`createInviteAction`, que devolve o link uma vez) · `src/features/onboarding/snapshot.ts` (`SetupInvite`, sem o link) · `src/features/admin/teamInvites.ts` (`createTeamInvite`: só o hash SHA-256 do token vai para o banco) · a etapa Convites de `/configuracao`
**Impacto:** o banco guarda só o hash do token (D4), então o link existe uma vez só, na resposta da criação. Na etapa Convites, quem cria o convite vê o link e o botão de copiar ou compartilhar naquele momento; se recarregar a página ou voltar depois, o convite continua na lista (nome, papel, setor, validade), mas só dá para **cancelá-lo**: o link não volta, e é preciso cancelar e criar outro. Igual ao que `/admin/equipe` já faz hoje (o link do convite que aparece uma vez), mas no Onboarding a pessoa tem mais chance de sair no meio e voltar.
**Correção:** — (aceitar, que é a decisão de segurança; ou, se incomodar, "Gerar novo link" no cartão do convite, que cancela o antigo e cria o novo com o mesmo setor, papel e nome de referência, numa transação)
**Registrado em:** 2026-12-03

#### P164 — O Onboarding só exclui de verdade antes da conclusão: depois é Desativar no painel ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/onboarding/structure.ts` (`deleteSector`, `deleteShift`, `deleteItem`, `deleteDestination`, `copyShifts`, `copyItems`, todos com `lockSetupState` e `SETUP_COMPLETED`) · `src/features/onboarding/messages.ts` (`SETUP_COMPLETED_MESSAGE`) · `src/features/onboarding/completeSetup.ts`
**Impacto:** enquanto a configuração não foi concluída, o Onboarding exclui setor, turno, item e destino de verdade e copia turnos e itens entre setores (PB-D5); depois do `Concluir`, essas ações recusam com `SETUP_COMPLETED` ("A configuração inicial já foi concluída. Para mexer no que já está salvo, use Administração."), e o administrador só **desativa** pelo painel, como sempre. Quem erra um cadastro minutos depois de concluir não consegue excluí-lo (só desativar, e o nome continua ocupado: o nome único vale também para os inativos); a cópia de turnos e de itens entre setores também deixa de existir no painel. Sem perda de dado.
**Correção:** — (opção: levar "Copiar de outro setor" para as telas de Turnos e Itens do painel, que são o lugar certo depois da conclusão; para excluir, só se aparecer um caso real e se a regra "Nada se apaga" de `architecture.md §6` for reaberta com o dono)
**Registrado em:** 2026-12-03

#### P165 — A Web Share API não existe em todo navegador de computador: o convite do Onboarding recua para copiar ⚪
**Estado:** Aberto, não triado
**Arquivos:** a etapa Convites de `/configuracao` (`src/components/onboarding/`) · `src/components/admin/team/useShareLink.ts` e `LinkShareBlock.tsx` (o mesmo padrão, da Equipe)
**Impacto:** o convite é entregue em mãos ou por WhatsApp (runbook B14): onde o navegador tem `navigator.share` (celular, e alguns de computador), o botão "Compartilhar" abre a folha do sistema; onde não tem (a maioria dos navegadores de computador), só aparece **Copiar**, e a pessoa cola o link onde quiser. Não é defeito: é o recuo previsto, o mesmo da Equipe (`canShare` só vale depois de montar; um erro que não seja fechar a folha também cai em copiar). Quem monta o convite num computador e quer mandá-lo por WhatsApp Web cola o link à mão.
**Correção:** — (nenhuma por enquanto; se a equipe só tiver computador, tirar o botão "Compartilhar" do Onboarding e deixar só o copiar)
**Registrado em:** 2026-12-03

#### P166 — A migração `0007` marca a configuração como concluída em qualquer banco que tenha um setor, mesmo incompleto ⚪
**Estado:** Aberto, não triado
**Arquivos:** `drizzle/0007_onboarding.sql` (`CASE WHEN EXISTS (SELECT 1 FROM "sector")`) · `src/db/schema/migration0007.test.ts`
**Impacto:** a regra da migração é "se o banco já tem algum setor, a operação já foi montada à mão e `setup_completed_at` vale agora" (PB-D1): foi escolhida para nenhum administrador atual ser levado à configuração. Ela não olha turnos, itens nem destinos: um banco com **um setor** e mais nada (um banco de dev com sobra de teste, ou uma produção em que alguém só criou o setor ULD antes do deploy) entra como concluído, e o administrador nunca vê o Onboarding; vai ao painel, como antes. A produção real nasce vazia (nenhum setor) e não é afetada; um banco de dev que já tenha setores (o Neon de dev, por exemplo) nasce concluído e só mostra o Onboarding depois de reaberto à mão. Sem perda de dado nem de acesso.
**Correção:** — (nada, se a produção continuar nascendo vazia; senão, reabrir a configuração à mão: `update operation_settings set setup_completed_at = null` num banco que se queira ver na tela)
**Registrado em:** 2026-12-03

#### P167 — O portão do administrador custa uma consulta por requisição para ler a configuração inicial, que depois de concluída nunca muda ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/lib/auth/session.ts` (`requireUser`, que chama `isSetupComplete()` para todo administrador) · `src/features/onboarding/setup.ts` (`getSetupCompletedAt`, `cache()` por requisição) · `src/features/onboarding/setupState.ts` (`readSetupCompletedAt`)
**Impacto:** o redirecionamento do perfil lê a sessão (de graça, `profileCompletedAt` vem nela); o da configuração lê `operation_settings` no banco, uma consulta de uma linha por requisição de administrador (o `cache()` evita repetir dentro da mesma requisição, não entre elas). Sem defeito e barato com a equipe pequena; é consulta a mais no Neon (CU-h) e latência em toda página de administrador. O valor só vai de nulo a uma data, uma vez: depois de concluída nunca volta a nulo (PB-D1).
**Correção:** — (opção, se pesar: pôr `setupCompletedAt` na sessão, como `profileCompletedAt`, e ler do banco só enquanto for nulo; ou memoizar o "concluída" por processo, já que o valor é monotônico, com a leitura do banco só enquanto for nulo)
**Registrado em:** 2026-12-03

#### P168 — Os rótulos da Revisão do Onboarding divergem do handoff: "Confirmar e continuar" no lugar de "Confirmar e salvar" ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/onboarding/stepCopy.ts` (`REVIEW_CONFIRM_LABEL`, `REVIEW_CONFIRM_BUSY_LABEL`, `REVIEW_PENDING_TITLE`, `STEP_DESCRIPTIONS.revisao`, `STEP_SUBTITLES.revisao`) · `src/components/onboarding/OnboardingScreen.tsx` (o rótulo do botão do rodapé; o toast "Configuração salva." saiu) · `e2e/onboarding.spec.ts`
**Impacto:** o handoff do Onboarding chama o botão da Revisão de "Confirmar e salvar" (ocupado, "Salvando…"), o bloco de pendências de "Falta pouco para salvar" e o subtítulo manda "salvar" antes de seguir. A tela entregue não tem esse "salvar": cada etapa grava direto no servidor (PB-D2, sem rascunho), e o botão da Revisão só revalida e leva a Convites; quem libera o app é o "Concluir". O texto do handoff prometia um salvamento que não existe, e a revisão do PR achou isso: o rótulo passou a "Confirmar e continuar" (ocupado, "Continuando…"), o bloco a "Falta pouco para continuar", o subtítulo a "Confira tudo antes de seguir para os convites." e o toast "Configuração salva." foi removido (o botão não grava nada, e a lista já mostra o que está feito). Os textos saem todos de `stepCopy.ts` (os testes leem as constantes), então trocar de volta é mexer num arquivo.
**Correção:** — (decisão do dono: manter os rótulos verdadeiros de hoje, ou voltar ao "Confirmar e salvar" do handoff, o que só faz sentido se a Revisão passar a gravar de verdade, por exemplo com um rascunho que só vira dado ali, o que reabre a P162)
**Registrado em:** 2026-12-03

#### P169 — De 860 a 1239 px o Onboarding empilha os formulários por container query e o "Ir para …" da Revisão ficou mais discreto: o protótipo não cobre essa faixa ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/onboarding/OnboardingScreen.tsx` (`@container/setup` na área útil) · `src/components/onboarding/StepShifts.tsx` e `StepItems.tsx` e `StepInvites.tsx` (`@min-[700px]/setup`, `@min-[780px]/setup`, `@min-[790px]/setup` nas grades dos formulários) · `src/components/onboarding/StepReview.tsx` (o botão "Ir para {etapa}": `bg-foreground/10`, 32px no desktop e 44px no celular)
**Impacto:** o protótipo não cobre a faixa de 860 a 1239 px. Nela a tela tem a barra lateral de 340px e a área útil fica estreita (de uns 440 a uns 820 px de conteúdo), então os formulários de turno, item e convite escolhem grade ou coluna pela largura **da área útil** (container query), e não pela da tela: a faixa intermediária ganha formulários empilhados que o protótipo nunca desenhou. No mesmo bloco, o botão "Ir para {etapa}" da Revisão (translúcido sobre o fundo de perigo, `bg-foreground/10`) ficou mais discreto que o resto da tela, e não há original contra o qual conferir. Nenhum defeito de uso conhecido: é desenho que ninguém comparou com um original.
**Correção:** — (olhar do desenhista: ver a faixa de 860 a 1239 px nos dois temas e dizer se o empilhado serve ou se ele quer outra grade; e se o "Ir para …" pede mais peso)
**Registrado em:** 2026-12-03

#### P170 — Os selects do admin (Equipe, Itens e Solicitações) ainda usam o `<select>` nativo, fora do padrão do `Select` do app 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/admin/SelectField.tsx` (`picker="native"`, o padrão) · `src/components/admin/team/InviteForm.tsx` e `PersonForm.tsx` (o "Setor", pelo `RoleSectorFields`, sem `sectorPicker`) · `src/components/admin/items/ItemForm.tsx` (a "Unidade") · `src/components/solicitacoes/RequestForm.tsx` (o destino e o setor, e o `NativeSelect` solto das quantidades por item)
**Impacto:** o dono apontou, no Onboarding, que a Unidade e o Setor do convite abriam a lista azul do sistema e destoavam do resto do app. A Configuração passou ao `Select` do app (`SelectField picker="popup"`: gatilho de campo, popover arredondado com o check na opção marcada, a mesma lista dos filtros de Passagens), mas só ela: no painel (Equipe, Itens) e em Solicitações o mesmo campo segue o `<select>` nativo, então a mesma Unidade e o mesmo Setor têm duas caras conforme a tela. Não tira funcionalidade nem acessibilidade (o nativo abre o seletor do aparelho, que no celular é bom); é consistência visual.
**Correção:** — (opção: trocar o padrão do `SelectField` para `"popup"` e passar `sectorPicker="popup"` no `InviteForm` e no `PersonForm`, e levar o `NativeSelect` do `RequestForm` ao `Select`; a lista de Solicitações tem opções longas e conta de itens, então ver no celular antes. Os testes do admin que usam `selectOptions` passam a usar `test/pickOption.ts`)
**Registrado em:** 2026-12-03
**Atualização (2026-12-23):** a parte de Solicitações está resolvida pelo modal "Nova solicitação" no desenho novo (`feat/solicitacoes-modal-nova`): o Destino do `RequestForm` usa o `SelectField picker="popup"`, o Setor virou chips (`ChipGroup`) e o `NativeSelect` por linha de item saiu (a lista de escolha do `RequestItemPicker`). Continuam abertos a "Unidade" de Itens (`ItemForm`) e o "Setor" da Equipe (`InviteForm` e `PersonForm`); a pendência segue aberta.

#### P171 — Depois do primeiro acesso ninguém muda o nome de uma pessoa ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/account/ProfileCard.tsx` (só o avatar tem controle) · `src/features/profile/actions.ts` (`saveAvatarAction` grava só o avatar; `saveProfileAction` é do primeiro acesso) · `src/features/admin/schemas.ts` (`updatePersonSchema`: papel e setor, sem nome) · `src/components/profile/ProfileSetup.tsx` (a única tela com o campo "Nome")
**Impacto:** o handoff da Conta não desenha o campo de nome, e o cartão "Editar perfil" (que o tinha) saiu da Conta. Resultado: quem escolhe o nome errado no primeiro acesso (um apelido, um erro de digitação) fica com ele, e nem o administrador o troca (a edição de pessoa só mexe em papel e setor). Não há perda de dado, e o primeiro acesso mostra o nome vindo do convite já preenchido; é falta de um caminho de correção. Tem o lado bom de fechar a P160 para o que a pessoa faz sozinha: o nome deixa de poder ser reescrito sem rastro por ela.
**Correção:** — (decisão do dono: aceitar o nome fixo, ou dar ao administrador o campo "Nome" na edição de pessoa, com o registro de quem trocou e quando, o que fecha também a P160; ou voltar o campo à Conta, com o limite da P154)
**Registrado em:** 2026-12-03

#### P172 — O diálogo do avatar da Conta tem duas diferenças em relação ao handoff: "Remover" e o texto "Avatar em uso" ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/account/AvatarEditorContent.tsx` (o botão "Remover" e o convite de criar dentro do diálogo) · `src/components/profile/AvatarStatusChip.tsx` (o texto único "Rosto em uso: troque o fundo")
**Impacto:** (1) o handoff da Conta não tem "Remover" no diálogo: quem quer voltar às iniciais não tem como pelo desenho. O diálogo o traz porque o editor que a Conta tinha antes o tinha e tirá-lo perderia uma função; ele só aparece para quem já tem avatar e leva ao convite "Criar avatar" dentro do diálogo, com o toast "Avatar removido." (que o handoff também não lista: "Avatar criado." e "Avatar atualizado."). (2) o handoff prevê o status "Rosto em uso: troque o fundo" ou "Avatar em uso: troque o fundo", sem dizer quando é um e quando é o outro; o app usa o primeiro nos dois lugares (o Configurar perfil e o diálogo). Nenhum dos dois quebra o uso.
**Correção:** — (decisão do dono: manter o "Remover" ou tirá-lo do diálogo, e dizer quando vale "Avatar em uso")
**Registrado em:** 2026-12-03

#### P173 — Demo: as contas criadas por visitantes nunca saem, e o teto de 300 contas é brando ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/demo/world/restore.ts` (o reset mantém todos os usuários, sessões, contas de login e passkeys) · `src/features/demo/signup.ts` (o teto `DEMO_MAX_ACCOUNTS`, conta as desativadas também; a checagem e a criação não são uma transação só)
**Impacto:** só na instalação da demo. O reset diário devolve a operação ao mundo inventado, mas mantém as contas de quem se cadastrou (pedido do dono), então elas se acumulam até o teto de 300, e dali em diante ninguém mais cria conta: o botão "Criar conta" passa a recusar com "O limite de contas da demonstração foi atingido". Como a checagem não é atômica, dois cadastros simultâneos no 300º lugar podem passar os dois. O cadastro tem o rate limit de 10 por minuto por IP, o que torna o enchimento deliberado lento mas não impossível. Nada disso existe sem `CLOSERY_DEMO=1`.
**Correção:** — (opção: o reset apaga, com o resto da operação, as contas fora do domínio reservado sem sessão válida e criadas há mais de N dias, junto de passkeys e contas de login delas; o teto passa a ser a rede de segurança)
**Registrado em:** 2026-12-03

#### P174 — Demo: quem se cadastra vê nome e e-mail dos outros e pode desativar ou mudar o papel de contas que não são do mundo inventado ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/demo/protectedAccounts.ts` (só o domínio reservado é protegido) · `src/features/admin/people.ts` (`setPersonActive`, `updatePerson`) · `src/app/(app)/admin/equipe/*` (a lista de pessoas mostra nome e e-mail) · `src/features/privacy/privacyContent.ts` (o aviso da demo)
**Impacto:** só na demo. Todo cadastro é administrador da mesma empresa inventada (decisão do dono), então a Equipe mostra o nome e o e-mail de quem criou conta a quem usa a demonstração, e um administrador pode desativar ou rebaixar a conta de outra pessoa que se cadastrou (a recusa vale só para as contas do mundo inventado). O link de nova senha, que seria tomada de conta, ficou desligado para qualquer conta na demo (a revisão de segurança do commit apontou). Mitigações aceitas: o aviso diz para usar e-mail inventado e que ele aparece para os outros, as contas são descartáveis e não há dado real.
**Correção:** — (opção: na demo, a lista da Equipe mascara o e-mail das contas fora do domínio reservado e as ações de desativar e mudar papel valem só para o mundo inventado, ou cada cadastro ganha um mundo isolado, o que é bem maior)
**Registrado em:** 2026-12-03

#### P175 — Demo: a conta de visitante é compartilhada, então um visitante derruba as sessões dos outros ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/lib/auth/createAuth.ts` (sem `hooks.before` para a conta do visitante) · `src/features/demo/visitorLogin.ts` (a sessão não guarda mais IP nem navegador)
**Impacto:** só na demo. Quem entra como visitante pode chamar, pelos endpoints do Better Auth, `revoke-other-sessions`/`revoke-sessions` (derruba quem está usando a mesma conta) e `update-user` (troca nome e avatar do visitante: o reset diário devolve o perfil original, as sessões não voltam). O vazamento de IP e navegador pelo `list-sessions` foi fechado (o login do visitante já não grava os dois). Não há dado real na conta, e quem for derrubado clica "Entrar como visitante" de novo.
**Correção:** — (opção: um `hooks.before` do Better Auth, ligado só na demo, que recusa `revoke-*`, `list-sessions`, `update-user` e `change-*` quando a sessão é a do visitante)
**Registrado em:** 2026-12-03
**Atualização (2026-12-08):** a tela de Sessões ativas da Conta e as duas Server Actions (`revokeSessionAction` e `revokeOtherSessionsAction`) já recusam as contas protegidas da demonstração (`FORBIDDEN`, e a tela esconde os botões e mostra uma nota), com teste. Segue aberto o caminho direto: quem monta a requisição à mão para `/api/auth/revoke-sessions`, `revoke-other-sessions`, `update-user` e `change-*` ainda passa, porque o `hooks.before` de `createAuth` não existe.

#### P176 — O cron do reset da demo também existe no projeto de produção (um `vercel.json` só) e lá só responde 404 ⚪
**Estado:** Aberto, não triado
**Arquivos:** `vercel.json` (`crons`) · `src/app/api/demo/reset/route.ts` (o 404 antes de qualquer autenticação, com teste)
**Impacto:** a produção e a demo compartilham o `vercel.json`, então a produção também agenda uma chamada por dia a `/api/demo/reset`, que lá responde 404 por desenho (as duas primeiras instruções da rota são `await connection()` e o `isDemoMode()`; o teste prova). Custa uma invocação diária e uma linha de 404 no log. Não abre nada: sem `CLOSERY_DEMO=1` a rota não existe, mesmo com o segredo certo.
**Correção:** — (opção: tirar o `crons` do `vercel.json` e criar o cron só no projeto da demo, pelo painel da Vercel ou por um segundo arquivo de configuração por projeto)
**Registrado em:** 2026-12-03

#### P177 — O guarda de "banco de dev" do `demo:seed` é um prefixo de host fixo no código, e a rota de reset não tem guarda de host ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/demo/world/seedCli.ts` (`DEV_DATABASE_HOST_PREFIXES = ["ep-long-math"]`) · `src/app/api/demo/reset/route.ts` (só a flag e o `CRON_SECRET`)
**Impacto:** só se alguém errar o ambiente. O script recusa o banco de dev pelo prefixo do host (`ep-long-math…`, a branch de dev do Neon desde 2026-11-28): se a branch for recriada com outro `ep-…`, a recusa deixa de valer sem aviso, e sobra a trava do `--confirmar-host` (o dono compara o host impresso). A rota de reset não confere host nenhum: um `.env.local` de dev que tenha `CLOSERY_DEMO=1` e `CRON_SECRET` apagaria a operação do banco de dev num `GET` com o segredo. São duas travas (a flag e o segredo) e o `.env.example` diz "nunca no dev", mas é mais fraco que o script.
**Correção:** — (opção: o script e a rota recusam também quando o host resolvido é o mesmo das URLs de banco do `.env.local` que o `loadEnvConfig` carregou; e o prefixo de dev passa a vir de uma constante só, que o `neon-dev-host` do projeto atualiza)
**Registrado em:** 2026-12-04

#### P178 — Nas Sessões ativas, o "último acesso" só anda uma vez por dia e a lista corta em 50 sem avisar ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/features/sessions/activeSessions.ts` (`updatedAt`, `MAX_LISTED_SESSIONS`) · `src/features/sessions/lastAccess.ts` · `src/components/account/ActiveSessions.tsx`
**Impacto:** sem perda de dado nem de regra. (1) O "Último acesso" é o `session.updatedAt`, que o Better Auth só move quando a sessão passa do `updateAge` (1 dia) e o `SessionKeepAlive` a renova: a tela pode dizer "hoje às 07:12" de um aparelho usado depois. Serve para reconhecer o aparelho, não para auditar quando ele foi usado. (2) A lista mostra no máximo 50 sessões (a conta compartilhada do visitante da demonstração abre uma por visita), a atual sempre dentro; o contador mostra no máximo 50 e a tela não avisa que cortou. (3) O `revokeOtherSessions` do Better Auth lê no máximo 100 sessões por chamada (o padrão do `findMany` do adaptador): com mais de 100 abertas, o toast pode dizer mais do que saiu; improvável fora da conta compartilhada da demonstração, que é protegida.
**Correção:** — (opção: uma coluna própria de "visto por último" gravada a cada requisição seria custo de escrita sem ganho para a operação; basta dizer na tela "atualizado uma vez por dia"; para o corte, um aviso "e mais N sessões" com o `count` do SQL)
**Registrado em:** 2026-12-08

#### P179 — Demo: a recusa de encerrar sessões da conta protegida só tem teste de unidade, sem E2E no segundo servidor ⚪
**Estado:** Aberto, não triado
**Arquivos:** `e2e/demo/` · `e2e/conta-sessoes.spec.ts` (só a produção) · `src/app/(app)/conta/actions.test.ts` · `src/components/account/ActiveSessions.test.tsx`
**Impacto:** a demonstração roda num segundo servidor do Playwright (`CLOSERY_DEMO=1`), e o E2E das Sessões ativas só cobre o servidor de produção. Que a conta do visitante não veja "Encerrar" nem "Encerrar as outras sessões" na tela de verdade, e que a action recuse, está provado por teste de unidade e de componente, não por um navegador contra a demo.
**Correção:** — (opção: um cenário em `e2e/demo/`: entrar como visitante, abrir `/conta` e conferir a lista sem botões e a nota da demonstração)
**Registrado em:** 2026-12-08

#### P180 — O contador de quantidade corta números de 4 dígitos ou mais: "99999" aparece pela metade 🟡
**Estado:** Aberto, não triado
**Arquivos:** `src/components/passagens/QuantityCounter.tsx` (o `Input` de `w-14`) · `src/components/ui/input.tsx` (o `px-2.5` do `DEFAULT_INPUT`)
**Impacto:** o campo tem 56px e herda 10px de padding de cada lado, então sobram 36px para o número: a 20px (desktop) cabem três dígitos, e o teto é 99.999. O valor salvo está certo; é só o que se vê, na Passagem de turno, na correção e nos itens da "Nova solicitação". Quem confere uma contagem de milhar lê o número cortado.
**Correção:** — (opção: `px-0` no campo do contador e largura para cinco dígitos, conferindo a linha de item em 390px; achado na conferência visual do modal "Nova solicitação", que não podia mudar a Passagem)
**Registrado em:** 2026-12-23

#### P181 — No celular de verdade, o teclado pode cobrir o rodapé do modal preso embaixo: só a janela curta foi provada ⚪
**Estado:** Aberto, não triado
**Arquivos:** `src/components/ui/dialog.tsx` (a casca, presa embaixo com altura em `dvh`) · `src/app/layout.tsx` (sem `interactiveWidget` no `viewport`) · `e2e/solicitacoes.spec.ts` ((ad) e (aj), em 390 × 360)
**Impacto:** os testes simulam o teclado aberto com uma janela de 390 × 360. Num aparelho, o padrão dos navegadores é o teclado cobrir a página sem encolher o `dvh`: o campo em foco é levado à vista, mas o rodapé fixo ("Criar solicitação") pode ficar atrás do teclado até a pessoa fechá-lo. Vale para todo diálogo do app, não só para este. Não foi conferido num aparelho.
**Correção:** — (conferir num Android e num iPhone; opção para o Android: `interactiveWidget: "resizes-content"` no `viewport` do layout, que mexe em todas as telas)
**Registrado em:** 2026-12-23

## 2. Triado, plano pronto

*(nenhuma)*

## 3. Bloqueado no dono

#### P2 — Uso da marca LATAM sem autorização confirmada 🟡
**Estado:** Bloqueado no dono
**Arquivos:** —
**Impacto:** a planilha usa logo e cores da LATAM Cargo. Reproduzir a marca num sistema não
oficial pode criar problema para quem usa.
**Correção:** perguntar se há autorização; sem ela, identidade própria e neutra (o sistema
continua servindo a operação).
**Registrado em:** 2026-11-20

#### P5 — Glossário do domínio ULD é interpretação, não confirmação 🟡
**Estado:** Bloqueado no dono
**Arquivos:** `.context/about.md` › Glossário operacional
**Impacto:** redes, fitas, stretch, sacos de ráfia — se a interpretação estiver errada, rótulos e
agrupamentos do sistema confundem quem opera.
**Correção:** validar o glossário com o usuário final.
**Registrado em:** 2026-11-20

#### P6 — Login com Apple exige conta paga de desenvolvedor e domínio HTTPS 🟡
**Estado:** Bloqueado no dono
**Arquivos:** `src/lib/auth/createAuth.ts` · `src/lib/auth/env.ts`
**Impacto:** "Entrar com Apple" depende do Apple Developer Program (anuidade paga), de um Services
ID com domínio verificado e de URL de retorno HTTPS — não funciona em `localhost`. Sem isso, o
botão não pode ir ao ar.
**Correção:** decidir se a conta Apple Developer existe ou será criada; se não, lançar sem Apple
e adicionar depois (o resto não depende dela).
**Registrado em:** 2026-11-20
**Atualização (2026-11-20):** o Better Auth já está instalado (Fase 1) e o fluxo de convite não depende de Apple. Apple ficou fora da Fase 1 e entra na Fase 6, junto do domínio HTTPS e da conta de desenvolvedor; continua bloqueada.
**Atualização (2026-11-26):** D-F6-1: o piloto roda só em `*.vercel.app`, sem domínio próprio; "Entrar com Apple" segue bloqueado (precisa do Apple Developer Program e de um domínio verificado, e a troca de domínio invalida as passkeys, P66).

#### P7 — Login com Facebook exige app da Meta publicado 🟡
**Estado:** Bloqueado no dono
**Arquivos:** `src/lib/auth/createAuth.ts` · `src/lib/auth/env.ts`
**Impacto:** o app da Meta só aceita usuários fora da lista de testadores em modo Live, que exige
URL de política de privacidade e instrução de exclusão de dados. Contas do Facebook podem não ter
e-mail — o cadastro precisa tratar e-mail ausente.
**Correção:** criar o app na Meta, publicar as duas páginas (privacidade, exclusão de dados) e
tratar `email` nulo no cadastro.
**Registrado em:** 2026-11-20
**Atualização (2026-11-20):** o botão "Continuar com Facebook" já existe e só aparece com `FACEBOOK_CLIENT_ID` e `FACEBOOK_CLIENT_SECRET`; e-mail ausente volta como `email_not_found` ("Essa conta não informou um e-mail. Use outro jeito de entrar."). Falta o app da Meta publicado (privacidade e exclusão de dados); continua bloqueada.
**Atualização (2026-11-26):** a Fase 6 criou a página pública `/privacidade` (a URL de política de privacidade que a Meta pede), ainda em rascunho até o dono e a empresa aprovarem (`PRIVACY_DRAFT`). Continua bloqueada: faltam a página de instrução de exclusão de dados, o app da Meta publicado e, para ele, um domínio próprio (o piloto roda em `*.vercel.app`, D-F6-1).

#### P8 — Sem provedor de e-mail, "esqueci a senha" não funciona 🟠
**Estado:** Bloqueado no dono
**Arquivos:** `src/lib/auth/createAuth.ts` · `src/lib/auth/env.ts`
**Impacto:** quem cadastrou com e-mail + senha e esqueceu a senha fica trancado para fora (a
passkey ajuda, mas não cobre aparelho novo). Verificação de e-mail também depende disso.
**Correção:** escolher um provedor transacional (sugestão: Resend, plano gratuito cobre o volume)
e um domínio remetente.
**Registrado em:** 2026-11-20
**Atualização (2026-11-20):** o Better Auth está sem `sendResetPassword` e a tela `/entrar` não oferece "esqueci a senha" (a passkey cobre quem a criou). Continua bloqueada até haver provedor de e-mail.
**Atualização (2026-11-20):** o hook de cadastro marca `emailVerified: true` sem verificação real do e-mail (o convite não é atrelado a e-mail); rever junto com "esqueci a senha".
**Atualização (2026-11-20):** corrigido o item acima: o hook deixou de forçar `emailVerified` (`inviteSignupData` em `src/lib/auth/createAuth.ts`); cadastro por e-mail e senha fica `false` e o login social mantém o valor do provedor. Quando houver provedor de e-mail, a verificação de verdade (e o "esqueci a senha") entra por aqui; P8 continua bloqueada.
**Atualização (2026-11-26):** Fase 6 (D-F6-2): sem provedor de e-mail, a recuperação passou a ser o **link de nova senha gerado pelo administrador** em `/admin/equipe` ("Nova senha", `createPasswordResetLink`, válido por 24 h, uso único, compartilhado como o convite) e a página pública `/redefinir-senha`; o `/entrar` diz "Esqueceu a senha? Peça ao administrador um link para criar outra.". O pedido por e-mail (`/request-password-reset`) continua respondendo `RESET_PASSWORD_DISABLED`. P8 continua **bloqueada no dono**: e-mail transacional exige domínio próprio (D-F6-1, só `*.vercel.app` no piloto), e a verificação de e-mail e o "esqueci a senha" por e-mail seguem para depois.

#### P10 — Credenciais OAuth do Google não criadas 🟡
**Estado:** Bloqueado no dono
**Arquivos:** `.env.example` · `src/lib/auth/env.ts` · `src/components/auth/SocialButtons.tsx`
**Impacto:** sem `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` o botão "Continuar com Google" não aparece
(o botão é condicional ao env) e o login social não tem teste ao vivo: que o cookie `closery_invite`
chega ao hook no callback do Google é dedução do código do Better Auth, não observação.
**Correção:** criar o projeto no Google Cloud, configurar a tela de consentimento e um ID de cliente
OAuth do tipo Web com os URIs de redirecionamento `http://localhost:3000/api/auth/callback/google` e
`https://<domínio>/api/auth/callback/google`; preencher as duas variáveis no `.env.local` e na Vercel;
rodar o checklist manual de login social (spec §12), incluindo convite novo, usuário existente e
usuário sem conta (deve voltar com "Conta não encontrada. Peça um convite.").
**Registrado em:** 2026-11-20
**Atualização (2026-11-26):** C6-1: o Google fica desligado no piloto (sem `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` na Vercel o botão não aparece); entrar é por e-mail e senha ou passkey. A pendência continua bloqueada no dono.

## 4. Teto aceito

*(nenhuma)*

## 5. Resolvido

#### P46 — Cartão movido para uma coluna aberta e truncada some até a revalidação ⚪
**Estado:** Resolvido
**Arquivos:** `src/features/requests/boardMove.ts` (`applyMove`) · `src/components/solicitacoes/useRequestMove.ts`
**Impacto:** o movimento otimista não insere o cartão numa coluna aberta cujas linhas não estão todas carregadas (para não furar a ordem "mais antigo no status primeiro"): a contagem sobe e o cartão sai da origem, mas só aparece no destino depois da resposta do servidor (ou atrás de "Carregar mais"). Sem perda de dados.
**Correção:** — (opção: inserir no fim da coluna truncada e deixar a revalidação reordenar; ou aceitar)
**Registrado em:** 2026-11-24
**Atualização (2026-12-02):** resolvida na branch `feat/visual-solicitacoes-refeita` (aguarda o merge do dono). Decisão do dono (SD-D1): o `applyMove` (`boardMove.ts`) põe o cartão no fim da coluna aberta truncada, na hora, e a revalidação do servidor reordena (a contagem e a origem seguem como antes). Entregue e Cancelada continuam no topo, como sempre. O arrasto entre colunas (Task 15) usa o mesmo caminho do botão "Mover para…" (`useRequestMove`), então a regra vale para os dois.

#### P47 — X só com ícone do EditDialog continua sem tooltip ⚪
**Estado:** Resolvido
**Arquivos:** `src/components/ui/dialog.tsx` · `src/components/admin/EditDialog.tsx`
**Impacto:** o botão X (só ícone) do `DialogContent` não tem tooltip, contra a regra "todo controle só com ícone ganha tooltip"; a Fase 4 resolveu nos diálogos e no Sheet novos com `showCloseButton={false}` e botão com texto, mas o `EditDialog` da Fase 2 (único uso restante) continua assim.
**Correção:** — (opção: `EditDialog` com `showCloseButton={false}` e botão "Voltar", ou tooltip no X do primitivo)
**Registrado em:** 2026-11-24
**Atualização (2026-12-02):** resolvida na branch `feat/visual-solicitacao-detalhe-refeita` (aguarda o merge do dono). O Dialog global (commit `f6328fc`, SF-E15) deu ao X do primitivo o `aria-label` e o tooltip "Fechar", então o `EditDialog` e o `PasswordResetLinkButton`, os únicos lugares que ainda mostram o X, cumprem a regra "todo controle só com ícone ganha tooltip"; a opção de trocar o X por um botão "Voltar" não foi necessária. Coberto por `dialog.test.tsx`, `EditDialog.test.tsx` e `PasswordResetLinkButton.test.tsx`.

#### P50 — UX das solicitações: intervalo vazio, "Carregar mais" como link e contrato das escolhas ⚪
**Estado:** Resolvido
**Arquivos:** `src/components/solicitacoes/RequestFiltersForm.tsx` · `src/components/solicitacoes/LoadMoreButton.tsx` · `src/features/requests/choices.ts`
**Impacto:** sem perda de dados. "Intervalo" com uma das datas vazia (ou "De" depois de "Até", que o servidor já inverte) volta em silêncio para "Todo o período"; `LoadMoreButton` é um botão com `router.replace` (o plano mandou assim); como é só uma mudança de URL, o certo seria `<Link replace scroll={false}>` com o estilo de botão; as funções de escolha de `choices.ts` recebem `sectorIds` crus: os chamadores de hoje (`RequestsScreen` e `NewHandover`) só passam ids ativos e do escopo da pessoa. Falta registrar isso como contrato em JSDoc.
**Correção:** — (opção: validar as duas datas antes de enviar, ou avisar; trocar o botão por `Link`; escrever a nota de contrato no JSDoc das funções de escolha)
**Registrado em:** 2026-11-24
**Atualização (2026-12-02):** resolvida na branch `feat/visual-solicitacoes-refeita` (aguarda o merge do dono). Item 1: o Intervalo só navega com as duas datas; o sheet de filtros usa o `DateRangeField` com `maxDays={null}` (sem o corte de 93 dias de Passagens), e os intervalos abrem com a última semana. Item 2 **recusado**: o "Carregar mais" continua botão com `router.replace` dentro do `RequestsScope`, porque um `Link` não entraria na transição do escopo (a coluna a .6 até a resposta). Item 3: o JSDoc do contrato das funções de escolha, que recebem `sectorIds` crus, está em `choices.ts` (Task 7). O `RequestFiltersForm.tsx` citado em "Arquivos" saiu na Task 13 (o conteúdo virou o `RequestFiltersSheet`); a linha fica como estava, por ser histórico.

#### P54 — Erro do detalhe rápido aparece fora do Sheet ⚪
**Estado:** Resolvido
**Arquivos:** `src/app/(app)/error.tsx` · `src/app/(app)/@detalhe/`
**Impacto:** o `(app)/error.tsx` (P19) também envolve o slot `@detalhe` (o `not-found.tsx` só envolve `children`): um erro dentro do Sheet do detalhe rápido mostra "Algo deu errado" no lugar do slot, fora do Sheet, e "Tentar de novo" re-renderiza o slot. Sem perda de dados; a página completa continua certa.
**Correção:** — (opção: um `error.tsx` próprio em `@detalhe`, com o fallback dentro do Sheet)
**Registrado em:** 2026-11-25
**Atualização (2026-12-02):** resolvida na branch `feat/visual-solicitacao-detalhe-refeita` (aguarda o merge do dono; decisão SF-D3 e commit `ab84a92`). Um `error.tsx` próprio em `src/app/(app)/@detalhe/(.)solicitacoes/[id]/` (não na raiz do slot, que cobriria as outras rotas espelho) monta o próprio `RequestSheet` aberto, com o "Fechar", o título "Não foi possível abrir a solicitação." e "Tentar de novo" chamando o `retry` do Next; registra o erro com `logServerError`. O erro agora aparece dentro do painel. O `(app)/error.tsx` segue valendo para o resto. Coberto por `error.test.tsx` e pelo E2E da Solicitação completa (`3c8aae9`).

#### P56 — Destino além do teto de 200 escolhas cai do filtro de /solicitacoes ⚪
**Estado:** Resolvido
**Arquivos:** `src/features/requests/choices.ts` (`listFilterDestinations`) · `src/components/solicitacoes/RequestsScreen.tsx`
**Impacto:** o filtro `destino=` só aceita um destino que esteja entre as 200 escolhas do `listFilterDestinations` (ordenadas por `lower(name)`). A barra de destino do dashboard leva a `/solicitacoes?visao=tabela&entrega=…&destino=<uuid>`; com mais de 200 destinos, o destino além do teto é descartado pela tela e a lista deixa de bater com o número do dashboard. Hoje há poucos destinos.
**Correção:** — (opção: validar `?destino=` por existência, como o `?item=` já faz com `listFilterItems(db, actor, sectorId, selectedItemId)`)
**Registrado em:** 2026-11-25
**Atualização (2026-12-02):** resolvida na branch `feat/visual-solicitacoes-refeita` (aguarda o merge do dono). `listFilterDestinations(db, selectedDestinationId)` (`choices.ts`) inclui o destino da URL além do teto de 200 (só faz a segunda consulta quando ele não está entre as escolhas) e o `RequestsScreen` valida o `?destino=` por existência, como já fazia com o `?item=` (Task 7). Teste PGlite com o destino além do teto, e o `requests.parity.test.ts` acompanha a assinatura nova.

#### P121 — Passagem de turno (D) pela metade: Resumo, Corrigir e Corrigir com motivo do handoff não foram feitos 🟠
**Estado:** Resolvido
**Arquivos:** `src/components/passagens/HandoverForm.tsx` · `src/components/passagens/HandoverFields.tsx` · `src/components/passagens/ItemLineField.tsx` · `src/components/passagens/HandoverDetail.tsx` · `src/components/passagens/CorrectionForm.tsx` · `src/features/handovers/summary.ts`
**Impacto:** o PR #11 fez parte do Preenchendo. Faltam: a barra fixa do celular (o checklist empurra o "Entregar turno" para fora da tela, contra a regra de ouro); a observação em três estados (a salva, com editar, e excluir com "Desfazer"); o Resumo e o item 5 do pack de correção; o Corrigir e o Corrigir com motivo; a regra "texto digitado nunca se perde" no `ui-rules.md` e o rascunho da observação no aviso de saída (PT-D1); o E2E da passagem padrão (PT-D15); devolver o foco ao gatilho do turno quando ele volta a ficar habilitado depois de salvar. As regressões (tokens, 16px, foco, trava do turno, X/Esc da observação, "Cancelar" da correção) saíram no hotfix de 2026-11-30.
**Correção:** — (passo 4: refazer pela skill `handoff-visual` a partir da `main`, com as peças compartilhadas em `refactor` antes; o detalhe está em `.git/sdd/auditoria/passagem-de-turno.md`, fora do git)
**Registrado em:** 2026-11-30
**Atualização (2026-12-01):** continua aberta. O fechamento de Passagens deixou prontas, para a D: o `DashedTile` (a D troca as cópias dela por ele), o `ShiftSelect` sobre `ui/select` e o `tone` do `EmptyCard` (PF-E2); a escala do `Button` (`pill` 48, `pill-md` 52, `pill-lg` 56, `icon-pill` 44; PF-E3) e o popup de escolha do `ui/select`.
**Atualização (2026-12-01):** resolvida na branch `feat/visual-passagem-de-turno-refeita` (aguarda o merge do dono). Os quatro estados (Preenchendo, Resumo, Corrigir e Corrigir com motivo) foram refeitos pelo handoff. Entraram as peças para E, F e G: os tokens `--danger*`, `--on-pastel-warning*`, `--shadow-bar` e `--shadow-toast`, a escala do `Badge` (`sm` 22 e `xl` 28, variante `on-pastel`), `Input` e `Textarea` `surface`, `Button` `danger-soft`, `UserAvatar` 64, `RailLayout` (rail e barra por container query), `ToastOffsetMarker`, `TimelineStep` e o toast em pílula com `showUndoToast`. A barra fixa mantém o "Entregar turno" à vista no celular; a observação tem três estados (a salva, com editar, e excluir com "Desfazer", que fecha ao sair do formulário); o Resumo ganhou o cartão do setor, o status, as seções em cartão, o rail "Entrega" e o item 5 do pack; as correções saem com os selos "Era X" e a lista de alterações (a comparação usa a normalização do servidor). A regra "texto digitado nunca se perde" está no `ui-rules.md` e vale para a observação aberta, que vai ao autosave ao sair da tela (correção 11b) e entra no aviso de saída; o campo apagado ao sair não exclui a observação (F5). O E2E da passagem padrão (PT-D15) mede 11 ações, as mesmas da `main`. Pixel: o maior par ficou em 0,727% (`motivo-erro-claro-1440`), 1440 e 1280 entre 0,000% e 0,07% fora dos estados de erro e 390 entre 0,07% e 0,41% com a simulação dos alvos de 44px; as regressões de Passagens e Início ficaram limpas (`pixel.md`). Legibilidade: nenhum defeito novo, só falsos positivos explicados (`legibilidade.md`). As pontas soltas estão na P128 e na P129.

#### P1 — Banco Neon não provisionado 🟠
**Estado:** Resolvido
**Arquivos:** `.env.example` · `src/db/index.ts` · `drizzle.config.ts`
**Impacto:** sem `DATABASE_URL` nenhuma migração roda e qualquer import de `@/db` lança erro.
**Correção:** criar o projeto no Neon (região `sa-east-1`, São Paulo, se disponível), copiar as
connection strings (com e sem pooler) para `.env.local`.
**Registrado em:** 2026-11-20
**Atualização (2026-11-20):** o dono preencheu o `.env.local` (`DATABASE_URL` direta +
`DATABASE_URL_POOLED`); `sslmode` trocado para `verify-full`; driver `pg` + `attachDatabasePool`
(D18); `/api/health` responde 200 com o banco. **Na Vercel**, cadastrar as mesmas duas variáveis,
também com `verify-full`.
**Atualização (2026-11-20):** o local passou para a branch de **desenvolvimento** do Neon; as URLs de
produção ficaram comentadas no `.env.local` — mover para a Vercel e apagar de lá.
**Atualização (2026-11-26):** a produção usa um projeto Neon **novo** (C6-4, região `sa-east-1`, plano Free), não a branch de desenvolvimento deste `.env.local`. Na Vercel entra só `DATABASE_URL_POOLED`; a URL direta fica só no shell da migração (runbook, passo B4). As URLs de produção comentadas do `.env.local` saem por mão do dono (passo B2). O que falta é a Parte B (go-live), fora do código.

#### P3 — Tamanhos do Button abaixo do alvo mínimo de toque 🟡
**Estado:** Resolvido
**Arquivos:** `src/components/ui/button.tsx` · `src/components/ui/input.tsx` ·
`src/components/ui/sidebar.tsx` · `src/components/ui/button.test.ts`
**Impacto:** `default` (h-8), `xs`, `sm` e `icon` ficavam abaixo de h-9 / 44px no celular
(`ui-rules.md §1.4`) — toque errado na correria do fim de turno.
**Correção:** cada tamanho do `Button` sobe para h-9 / size-9 no desktop e ganha `max-md:h-11` /
`max-md:size-11` (44px abaixo de `md`); `lg` e `icon-lg` já são 44px. O mesmo vale para o `Input`
(`h-9 max-md:h-11`) e para o `SidebarMenuButton` default.
**Registrado em:** 2026-11-20
**Atualização (2026-11-20):** resolvida na Fase 1. Testes guardam as classes (`button.test.ts`,
`input.test.tsx`, `sidebar.test.tsx`): se um `shadcn add` sobrescrever o arquivo e perder o ajuste,
o teste falha. O modificador `max-md:` sobrevive a overrides de altura em `className` (o `cn`
não o remove). Tamanhos `xs`/`sm`/`icon-xs`/`icon-sm` foram mantidos (usados por `input-group`,
`sheet` e `sidebar`) e também chegam a 44px no celular.
**Atualização (2026-11-20):** a afirmação acima vale só para o `Button`: outros tamanhos gerados pelo shadcn continuam abaixo de 44px (`SidebarMenuButton` `sm` e modo ícone, `InputGroup`, `InputGroupButton` `icon-sm`, `SidebarInput`); ver P12.

#### P4 — Paleta de gráficos em cinza e sem tokens de status 🟡
**Estado:** Resolvido
**Arquivos:** `src/app/globals.css` (`--chart-1..5`)
**Impacto:** o dashboard é central e os tokens `chart-*` do preset são tons de cinza — séries
indistinguíveis. Não existem `success`/`warning` para status de item e de solicitação.
**Correção:** copiar do klauve `chart-1..4`, `success`, `warning`, `info` (+ `-foreground`), claro e
escuro, para o `globals.css` e o `@theme inline` (D16; valores em `ui-tokens.md §2`).
**Registrado em:** 2026-11-20
**Atualização (2026-11-20):** triada no brainstorm — D14 manteve o shadcn padrão e D16 trouxe do
klauve os tokens que faltavam.
**Atualização (2026-11-20):** `chart-1..4`, `success`, `warning`, `info` (+ `-foreground`) entraram no
`src/app/globals.css` (claro e escuro) e no `@theme inline`, com os valores do klauve copiados como
estão (D16). `chart-5` ficou como o shadcn gerou. `ui-tokens.md §2` agora descreve tokens que existem.

#### P9 — Paleta de gráficos do klauve não foi validada contra as superfícies do shadcn ⚪
**Estado:** Resolvido
**Arquivos:** `src/app/globals.css` · `src/app/chartPalette.test.ts`
**Impacto:** no klauve, `chart-1..4` passou por teste de contraste ≥3:1 sobre o card e de
distinção para daltonismo, medido contra os cards **do klauve** (`#fefefe` / `#1e1e21`). Os cards
do shadcn neutral são próximos (branco / `oklch(0.205 0 0)`), mas não iguais — a garantia não se
transfere automaticamente.
**Correção:** — (opção: portar o `chartPaletteGuard.test.ts` do klauve e rodar contra o
`globals.css` daqui)
**Registrado em:** 2026-11-20
**Atualização (2026-11-20):** o guarda do klauve foi portado para `src/app/chartPalette.test.ts` (lê
hex e `oklch`) e roda contra o `globals.css` daqui: a série `chart-1..4` passa todos os pisos nos dois
temas contra os cards do shadcn, sem ajuste de cor (contraste ≥ 3,71:1; ΔE2000 mínimo 17,5 em
deuteranopia). Números completos em `ui-tokens.md §2`. Ressalva registrada lá: `chart-5` ("Outros") não é
medido e some no tema escuro (1,19:1 sobre o card).

#### P11 — Sessões abertas de usuário desativado continuam aceitas por /api/auth/* 🟠
**Estado:** Resolvido
**Arquivos:** `src/lib/auth/createAuth.ts` · `src/lib/auth/session.ts`
**Impacto:** uma pessoa desativada com sessão já aberta ainda consegue chamar `/api/auth/*` (adicionar passkey, mudar nome, listar sessões); as páginas recusam, a API de auth não.
**Correção:** — (opção: a ação "desativar" da Fase 2 deve apagar as sessões do usuário na mesma transação em que preenche `deactivatedAt`)
**Registrado em:** 2026-11-20
**Atualização (2026-11-21):** resolvida na Fase 2. `setPersonActive({ active: false })` (`src/features/admin/people.ts`) preenche `deactivated_at` e apaga todas as linhas de `session` da pessoa na mesma transação; as sessões saem até quando a pessoa já estava desativada. Teste de domínio (só as sessões dela somem) e E2E (`countSessionsByEmail` = 0 e a próxima navegação vai para `/entrar`).

#### P18 — user.role e invite.role sem CHECK no banco 🟡
**Estado:** Resolvido
**Arquivos:** `src/db/schema/auth.ts` · `src/db/schema/invites.ts`
**Impacto:** `toAuthz` falha fechado, mas as escritas de admin da Fase 2 ganham com a garantia no banco.
**Correção:** — (opção: uma migração com `CHECK (role IN ('admin','operator'))` nas duas colunas)
**Registrado em:** 2026-11-20
**Atualização (2026-11-21):** resolvida na Fase 2. A migração `0002_fase2_cadastros` acrescenta `CHECK` de papel em `user` (`user_role_valid`) e em `invite` (`invite_role_valid`); o teste de schema prova que o banco recusa um papel fora de `admin`/`operator` (SQLSTATE 23514).

#### P26 — Visão geral conta turnos e itens de setores inativos; listas da Fase 3 precisam filtrar setor ativo 🟡
**Estado:** Resolvido
**Arquivos:** `src/features/admin/overview.ts:39-40` · `src/app/(app)/admin/turnos` · `src/app/(app)/admin/itens`
**Impacto:** as contagens do `/admin` incluem turnos e itens ativos de setores inativos, que `/admin/turnos` e `/admin/itens` não conseguem mostrar (o seletor lista só setores ativos). As listas de escolha da Fase 3 (passagem) também precisam filtrar `sector.active`.
**Correção:** — (opção: juntar `sector` e filtrar `sector.active` nas contagens; registrar o filtro no plano da Fase 3)
**Registrado em:** 2026-11-21
**Atualização (2026-11-21):** resolvida na Fase 3. `getAdminOverviewCounts` (`src/features/admin/overview.ts`) passou a contar turnos e itens só de setores ativos, e as listas e escolhas da passagem (turnos, itens, histórico, Início e formulário novo) juntam `sector.active`: turno inativo não entra em escolha nem em "sem passagem", item inativo não entra no formulário e o histórico só lista setores ativos. Escrever numa passagem existente de setor inativo (salvar, entregar, confirmar, corrigir) é recusado com `SECTOR_INACTIVE`; o resumo dela continua legível. Testes: `overview.test.ts` (turno e item de setor inativo ficam de fora) e os testes de domínio e de componente da passagem.

#### P27 — Guardas de teste aceitam menos do que deveriam 🟡
**Estado:** Resolvido
**Arquivos:** `src/app/appPagesAuth.test.ts:13` · teste de inventário das actions (`actionsAuth`)
**Impacto:** a guarda de páginas aceita `requireUser` em páginas de `admin/` (basta `require(User|Admin)`), então uma página admin que só chamasse `requireUser` passaria; a guarda das actions só varre arquivos chamados `actions.ts`, e um `"use server"` em outro nome ou inline escaparia.
**Correção:** — (opção: exigir `requireAdmin` para arquivos sob `admin/`; ampliar a varredura a qualquer `.ts/.tsx` com `"use server"` de arquivo ou inline, na primeira tarefa da Fase 3)
**Registrado em:** 2026-11-21
**Atualização (2026-11-21):** resolvida na Fase 3 (Tarefa 3). `appPagesAuth.test.ts` passou a exigir `requireAdmin` nas páginas sob `admin/`; o novo `src/app/actionsGuards.test.ts` varre todo `.ts`/`.tsx` de `src` com `"use server"` (de arquivo ou inline), exige que o arquivo se chame `actions.ts` sob `src/app/(app)/**` (exceção documentada: `(auth)/convite/[token]/actions.ts`), `requireAdmin()` em `admin/**` e `requireUser()` ou `requireAdmin()` na primeira instrução do resto. A varredura vive em `test/actionGuards.ts` (extraída de `actionsAuth.test.ts` em commit próprio, só refatoração).

#### P33 — Dois runners de Server Action quase iguais (admin e passagem) ⚪
**Estado:** Resolvido
**Arquivos:** `src/features/admin/runAdminAction.ts` · `src/features/handovers/runHandoverAction.ts`
**Impacto:** cerca de 25 linhas do fluxo (Zod → domínio → `unstable_rethrow` → `INTERNAL`) estão duplicadas; mudar o tratamento de erro num runner exige lembrar do outro e os dois podem divergir em silêncio.
**Correção:** — (opção: uma refatoração separada, com testes verdes antes e depois: um runner só, com o `revalidatePath` como parâmetro; nunca no mesmo commit de uma feature)
**Registrado em:** 2026-11-21
**Atualização (2026-11-24):** resolvida na Fase 4 (Tarefa 1), em commit só de refatoração. `runAction` (`src/features/admin/runAction.ts`) é o runner único (Zod → domínio → `unstable_rethrow` → `INTERNAL` → `revalidatePath` só em `ok`), com `revalidate: "/(app)" | "/(app)/admin" | null` como parâmetro. `runAdminAction` e `runHandoverAction` ficaram como embrulhos finos com a mesma assinatura de antes, e os testes dos dois passaram sem nenhuma edição. As Server Actions da Fase 4 chamam `runAction` direto.

#### P40 — Higiene de refatoração da Fase 3 ⚪
**Estado:** Resolvido
**Arquivos:** `src/db/schema/migration0003.test.ts` e demais testes de migração · `src/features/handovers/*` (`firstValue`, `loaders.ts`, `creationRefusal`) · testes das guardas (`stripComments`, `findPages`) · `HandoverHeader.tsx` (rótulo "Setor")
**Impacto:** helpers de migração duplicados entre testes; `firstValue` copiado 3 vezes; `stripComments`/`findPages` duplicados; a recusa de criação escrita 2 vezes; `loaders.ts` faz três trabalhos; a regra "awaiting" escrita 3 vezes (hoje equivalentes, sem teste de concordância); o rótulo "Setor" do cabeçalho não tem controle associado (ver P29).
**Correção:** — (opção: um commit só de refatoração antes da Fase 4, testes verdes antes e depois, com um teste de concordância das três regras "awaiting"; o rótulo entra com P29)
**Registrado em:** 2026-11-21
**Atualização (2026-11-24):** resolvida na Fase 4 (Tarefa 2), em commit só de refatoração: `firstValue` vive uma vez em `src/lib/searchParams.ts`; o harness de migração em `test/migrations.ts` (usado por `migration0002` e `migration0003`; a `0004` o reutiliza); `appPagesAuth.test.ts` usa `stripComments` e `listSourceFiles` de `test/actionGuards.ts`; `runInTransaction` foi para `src/features/admin/transaction.ts`; `ensureHandover` e `creationRefusal` (a recusa de criação que `formState.ts` repetia) para `src/features/handovers/ensureHandover.ts`, e `loaders.ts` ficou só com leituras. O novo `awaiting.test.ts` faz as três regras "awaiting" (resumo, histórico, Início) concordarem. Os casos de `loaders.test.ts` só mudaram de arquivo, sem mudar asserção. O rótulo "Setor" do cabeçalho entra com P29 (Tarefa 3).

#### P29 — Acessibilidade da Equipe e da paginação 🟡
**Estado:** Resolvido
**Arquivos:** `src/app/(app)/admin/equipe/page.tsx` · `src/components/admin/team/TeamAdmin.tsx` · `src/components/admin/team/InviteForm.tsx` · `src/components/admin/Pagination.tsx`
**Impacto:** `/admin/equipe` pode ter dois `<nav aria-label="Paginação">`; "Convidar pessoa" não é `h2` e há um `h3` órfão; ao trocar entre o formulário e o cartão do link o foco se perde (e o link aparece uma vez só); Anterior/Próxima desativados são `<span aria-disabled>`.
**Correção:** — (opção: prop opcional `aria-label` em Pagination; revisar níveis de título; mover o foco ao cartão do link e de volta ao formulário; fazer o desativado ser botão `disabled` ou manter o texto lido)
**Registrado em:** 2026-11-21
**Atualização (2026-11-24):** resolvida na Fase 4 (Tarefa 3). `Pagination` ganhou a prop `label` (padrão "Paginação") e o lado sem destino virou `<Button disabled>`; a Equipe nomeia as duas paginações ("Paginação dos convites pendentes" e "Paginação das pessoas"). "Convidar pessoa" é `h2`; ao gerar o convite o foco vai ao título "Convite gerado" e "Gerar outro convite" devolve o foco ao campo "Nome de referência (opcional)". O "Setor" do cabeçalho da passagem (a parte de P40) deixou de ser `<label>` sem controle (`FieldTitle`). "O link aparece uma vez só" é intencional (o token bruto só existe na criação) e não mudou.

#### P37 — Setor inativo: o resumo oferece Confirmar e Corrigir que sempre falham 🟡
**Estado:** Resolvido
**Arquivos:** `src/features/handovers/summary.ts` (`capabilities`) · `src/components/passagens/HandoverDetail.tsx`
**Impacto:** `capabilities` ignora `sector.active`: num setor inativo o resumo mostra "Confirmar recebimento", "Corrigir" e "Corrigir com motivo", e todos devolvem `SECTOR_INACTIVE`; `?editar=1` volta ao resumo em silêncio. Sem risco de dados, só atrito.
**Correção:** — (opção: `sectorActive` em `HandoverSummary` e esconder as ações, com um aviso "Setor inativo: só leitura")
**Registrado em:** 2026-11-21
**Atualização (2026-11-24):** resolvida na Fase 4 (Tarefa 3). `HandoverSummary` ganhou `sectorActive`; em setor inativo o resumo mostra o aviso `ReadOnlySectorNotice` ("Setor inativo: só leitura.") e esconde "Confirmar recebimento", "Corrigir", "Corrigir com motivo" e "Você entregou este turno…", para operador e admin, na entregue e na confirmada; `?editar=1` cai no resumo com o aviso. O comportamento de setor ativo não mudou.

#### P48 — Refatorações da Fase 4 para o início da Fase 5 🟡
**Estado:** Resolvido
**Arquivos:** `src/components/solicitacoes/RequestsScreen.tsx` · `src/features/requests/loaders.ts` · `src/features/requests/lists.ts` · `src/features/requests/home.ts` · `src/features/requests/open.ts` · `src/components/solicitacoes/RequestList.tsx` · `src/components/solicitacoes/RequestColumn.tsx` · `src/components/solicitacoes/RequestDetail.tsx` · `src/features/requests/messages.ts` · `src/features/handovers/loaders.ts` (`loadSector`) · `src/components/passagens/HandoverDetail.tsx` (`dateAndTime`) · `src/components/passagens/HandoverHistory.tsx`, `HomeHandovers.tsx` e `NewHandover.tsx` (as outras cópias da resolução de setor) · `test/`
**Impacto:** nenhum defeito de comportamento; duplicações que o painel da Fase 5 copiaria e que deixam duas cópias da mesma regra divergirem. Em ordem de prioridade: (1) `resolveScreenSector` e `paginationParams`: a resolução de setor do `RequestsScreen` é a 4ª cópia (as outras estão nas telas de passagens, como `HandoverHistory.tsx`); o painel da Fase 5 seria a 5ª. Maior prioridade: extrair antes de qualquer tela nova; (2) `destinationNameSql` e `toOpenSummaries` compartilhados entre `home.ts` e `open.ts`: o `coalesce` do nome do destino está escrito 4 vezes; (3) A seção compartilhada, com `renderRow`, entre `ListGroup` (`RequestList`) e `RequestColumn`: a contagem do E2E depende das duas cópias; (4) `lockSectorShare` duplica o corpo de `loadSector` (Tarefa 7): o select, o `where` e o `canAccessSector` só diferem pelo `.for("share")`; (5) O fixture `deactivateSector` (SQL cru com interpolação) repetido em 5 arquivos de teste (Tarefa 8); (6) O `Promise.all` posicional (desestruturação por índice) em `lists.ts` (Tarefa 9); (7) `dateAndTime` copiado 3 vezes (`RequestDetail.tsx`, `whenLabel` em `messages.ts` e `HandoverDetail.tsx`) (Tarefa 12).
**Correção:** — (um commit só de refatoração, sem feature e sem mudar asserção, como o primeiro da Fase 5, no modelo de P33 e P40)
**Registrado em:** 2026-11-24
**Atualização (2026-11-25):** itens 1, 3 e 7 feitos na Fase 5 (Tarefa 1), em commit só de refatoração: `resolveScreenSector` (`src/features/handovers/screenSector.ts`) e `paginationParams` (`src/lib/searchParams.ts`) nas quatro telas (`HandoverHistory`, `RequestsScreen`, `HomeHandovers`, `NewHandover`); `RequestGroupSection` compartilhada por `RequestColumn` e `RequestList`; `formatDateAtTimeBR` (`saoPaulo.ts`) no lugar das três cópias de `dateAndTime`. Os testes existentes passaram sem nenhuma edição. Faltam os itens 2, 4, 5 e 6 (Tarefa 2); a pendência continua aberta.
**Atualização (2026-11-25):** resolvida na Fase 5 (Tarefa 2), em commit só de refatoração. `destinationNameSql` (`src/features/requests/sql.ts`) e `toOpenSummaries` (`src/features/requests/open.ts`) substituem as 4 cópias do `coalesce` do destino e as 3 do filtro de status aberto (item 2); `lockSectorShare` é `loadSector(…, { lock: "share" })` (item 4); o fixture `deactivateSector` (`test/fixtures.ts`) substitui o SQL cru dos 4 arquivos de teste que o repetiam (item 5); `getRequestGroups` nomeia as quatro leituras do `Promise.all` (item 6). Os itens 1, 3 e 7 estão na Atualização anterior (Tarefa 1). Junto, o que o dashboard reaproveita: `sectorScopeOf`, a fonte do histórico exportada (`historySource`, `historyPairsSql`, `endsLocalSql`, `nowLocalSql`) e `parseHistoryPeriod`/`appendPeriodParams`. Os testes existentes passaram sem mudar nenhuma asserção (só o helper que cada um usa).

#### P13 — chart-5 ("Outros") quase invisível no tema escuro 🟡
**Estado:** Resolvido
**Arquivos:** `src/app/globals.css` (`--chart-5`) · `src/app/chartPalette.test.ts`
**Impacto:** `chart-5` tem 1,19:1 de contraste sobre o card no tema escuro; uma fatia "Outros" some.
**Correção:** — (opção: resolver antes de qualquer gráfico com fatia "Outros" (Fase 5): escolher valor com contraste ≥ 3:1 e medir no guarda)
**Registrado em:** 2026-11-20
**Atualização (2026-11-25):** resolvida na Fase 5 (Tarefa 3). `--chart-5` passou a ter o valor de `--foreground` em cada tema (`oklch(0.145 0 0)` no claro, `oklch(0.985 0 0)` no escuro) e `src/app/chartPalette.test.ts` o mede: contraste 19,79 (claro) e 17,16 (escuro) sobre o card e ΔE2000 mínimo de 20,6 contra `chart-1..4` nas quatro visões. O valor antigo e o `muted-foreground` ficam como casos negativos do guarda (1,19:1 no escuro; ΔE 8,6 e 6,8 em tritanopia contra `chart-4`). `ui-tokens.md §2` descreve o neutro. Nenhum componente usa `chart-5`: o gráfico que precisar de "Outros" usa `foreground` direto.

#### P19 — Erro e 404 dentro do app derrubam o shell inteiro 🟡
**Estado:** Resolvido
**Arquivos:** `src/app/error.tsx` · `src/app/not-found.tsx`
**Impacto:** os boundaries só existem na raiz: um erro ou 404 numa página do grupo `(app)` troca o shell (barra lateral) pela página de erro.
**Correção:** — (opção: considerar `(app)/error.tsx` e `(app)/not-found.tsx` sem `<main>` próprio)
**Registrado em:** 2026-11-20
**Atualização (2026-11-25):** resolvida na Fase 5 (Tarefa 3). `src/app/(app)/error.tsx` e `src/app/(app)/not-found.tsx` (`<div>`, sem `<main>`) mantêm o shell no erro e no 404 de uma página de `(app)`. O erro era o que trocava a barra lateral pela página de erro da raiz (o `error.tsx` da raiz envolve o layout de `(app)`; o de `(app)` envolve só a página). No 404 a barra lateral já ficava (o Next renderiza o `not-found` da raiz dentro do layout mais próximo), mas com um `<main>` dentro do `<main>` do `SidebarInset`; agora há um só, e a URL sem rota continua com o 404 de verdade da raiz. Efeito aceito: o `error.tsx` de `(app)` também envolve o slot `@detalhe`, então um erro dentro do Sheet do detalhe rápido aparece fora do Sheet; vira pendência nova no fim da Fase 5.

#### P45 — Trocar de setor em /solicitacoes perde os filtros da URL 🟡
**Estado:** Resolvido
**Arquivos:** `src/app/(app)/actions.ts` (`chooseSectorAction`) · `src/components/passagens/SectorPicker.tsx` · `src/components/solicitacoes/RequestsScreen.tsx`
**Impacto:** o admin que troca de setor volta para `/solicitacoes?setor={id}`: a visão, o destino, o período, quem criou e a busca somem, porque o `chooseSectorAction` só leva `?setor=`.
**Correção:** — (opção: o `SectorPicker` repassar os parâmetros atuais da URL, validados, ao `chooseSectorAction`)
**Registrado em:** 2026-11-24
**Atualização (2026-11-25):** resolvida na Fase 5 (Tarefa 3). O `SectorPicker` ganhou a prop `query` (o query canônico dos filtros da tela, sem o setor) e o `chooseSectorSchema` a aceita (texto de até 2.000 caracteres). O servidor nunca usa a URL do cliente: `sectorRedirectHref` (`src/features/handovers/sectorRedirect.ts`) reinterpreta o query pelo mesmo parse da tela, que nunca lança, e remonta o href com o setor novo. Em `/passagens` seguem o período e a situação e caem o turno e a página; em `/solicitacoes` seguem a visão, o destino, o período e a busca e caem o criador e a paginação (o item de cada tela, que é do setor antigo, entra nessa lista nas Tarefas 5 e 6); `/` e `/passagens/nova` ignoram o query. Sem `query` o destino é o de sempre.

#### P16 — Cookie closery_invite não é limpo depois do cadastro 🟡
**Estado:** Resolvido
**Arquivos:** `src/lib/auth/createAuth.ts` · `src/lib/auth/inviteCookie.ts`
**Impacto:** o cookie com o token do convite fica 1 h no navegador depois do cadastro (aparelho compartilhado).
**Correção:** — (opção: expirar em `user.create.after` com `ctx.setCookie(INVITE_COOKIE, "", { maxAge: 0, path: "/" })`)
**Registrado em:** 2026-11-20
**Atualização (2026-11-26):** resolvida na Fase 6: o hook `user.create.after` apaga o cookie `closery_invite` (`setCookie` com `maxAge: 0` e os mesmos atributos do cookie original, com `Secure` em produção) logo depois de gastar o convite; o cadastro recusado não mexe nele. Teste: `src/lib/auth/hardening.test.ts`.

#### P22 — Limite de tentativas no piloto: confirmar IP e números 🟡
**Estado:** Resolvido
**Arquivos:** `src/lib/auth/createAuth.ts` (`rateLimit`)
**Impacto:** na Vercel o IP do cliente precisa ser lido (sem o aviso de IP não determinado) e 30/10 por minuto podem não bastar na troca de turno com rede única (vários operadores no mesmo IP).
**Correção:** — (opção: Fase 6: confirmar na Vercel e ajustar os números)
**Registrado em:** 2026-11-20
**Atualização (2026-11-26):** resolvida no código na Fase 6: `advanced.ipAddress.ipAddressHeaders: ["x-forwarded-for"]`, só ele (a Vercel o sobrescreve com o IP do cliente; `x-real-ip` e `x-vercel-forwarded-for` seriam forjáveis fora dela). Sem IP resolvível o limite cai num balde global por rota, nunca num balde por valor forjado, e o aviso do Better Auth sai pelo `logServerError` como `better-auth:ip-desconhecido`. Os números ficam (30 por minuto no login, 10 no cadastro por IP): vários operadores atrás do mesmo IP do galpão dividem o balde, e se isso atrapalhar no piloto basta subir o número. Testes: `hardening.test.ts` e `ipUnknown.test.ts`. A conferência no primeiro deploy (nenhuma linha `better-auth:ip-desconhecido` no log da Vercel depois de uma tentativa de login) é o passo B7 da Parte B.

#### P12 — Tamanhos gerados pelo shadcn abaixo do mínimo de toque 🟡
**Estado:** Resolvido
**Arquivos:** `src/components/ui/sidebar.tsx` · `src/components/ui/input-group.tsx`
**Impacto:** `SidebarMenuButton` `sm` (h-7) e modo ícone (`size-8!`), `InputGroup` (h-8), `InputGroupButton` `icon-sm` (size-8) e `SidebarInput` (h-8) ficam abaixo de 44px no celular (`ui-rules.md §1.4`); a correção da P3 não os cobriu.
**Correção:** — (opção: aplicar o mesmo padrão `max-md:` da P3 (44px abaixo de `md`) com teste guarda de classes)
**Registrado em:** 2026-11-20
**Atualização (2026-11-26):** resolvida na Fase 6 (Tarefa 7). A pendência estava desatualizada: `Input`, `NativeSelect`, `Button` e o `SidebarMenuButton` padrão já têm `max-md:h-11` (P3), e os primitivos que ela cita (`SidebarMenuButton` `sm` e ícone, `InputGroup`, `InputGroupButton` `icon-sm`, `SidebarInput`) não aparecem em nenhuma tela. Os achados reais eram links soltos de componentes nossos, medidos a 390x844: `Greeting` ("Ver o dashboard", 120x21), `RequestDetail` ("Ver todas as solicitações", 159x20), `DashboardStock` (link da última contagem, 80x32) e o total do `SpendingRing` (9x44); os quatro ganharam o padrão do link solto (`ui-rules.md §1.4`). O guarda permanente `e2e/touch-targets.spec.ts` mede as telas do operador e do admin (e os diálogos) e reprova qualquer controle abaixo de 44 px, inclusive um primitivo da lista acima se um dia aparecer numa tela. Exceções medidas e justificadas: o link `inline` dentro de uma frase e o link esticado do `RequestCard` (`after:inset-0`, cuja área é o cartão inteiro). Não medido: iOS e Android reais, tema escuro e o contêiner do link esticado na Lista (ver P70).

#### P17 — Tema escuro nunca é ativado 🟡
**Estado:** Resolvido
**Arquivos:** `src/app/globals.css` · `src/app/layout.tsx` · `src/components/ui/sonner.tsx`
**Impacto:** `globals.css` usa a classe `.dark`, mas nada a aplica (sem ThemeProvider) e o Sonner chama `useTheme` sem provider; o tema escuro dos tokens nunca aparece.
**Correção:** — (opção: seguir o sistema ou adicionar `next-themes` com `ThemeProvider`)
**Registrado em:** 2026-11-20
**Atualização (2026-11-27):** resolvida no visual novo do Início e do shell (branch `feat/visual-inicio`). O tema escuro passou a ser o padrão, e o claro sai por um switch no cabeçalho (`ThemeSwitch`). O tema não segue o sistema, e a escolha fica no navegador. Não foi com `next-themes`: o script dele, dentro de um componente client, fazia o React 19 com Cache Components duplicar o conteúdo dinâmico da página. O tema é próprio: `src/lib/theme.ts` (com o script anti-flash no `<head>` do layout raiz) e o hook `src/lib/useTheme.ts`, que o Sonner também lê (`library-docs.md §18`). Testes: `src/lib/theme.test.ts`, `src/components/app-shell/ThemeSwitch.test.tsx` e o cenário do tema em `e2e/inicio.spec.ts` (escuro por padrão, a troca e a escolha depois de recarregar).

#### P81 — `next dev` dá 404 nas páginas fora do grupo (app) por causa do slot @detalhe 🟡
**Estado:** Resolvido
**Arquivos:** `src/app/(app)/@detalhe/` · `src/app/(auth)/entrar` · `src/app/(auth)/convite` · `src/app/(auth)/redefinir-senha` · `src/app/privacidade`
**Impacto:** no `bun run dev` (Next 16.4.6, com strict route matching ligado por padrão), `/entrar`, `/convite/<token>`, `/redefinir-senha` e `/privacidade` dão 404 ou 500, com o aviso "page files do not match any complete route". São as páginas fora do grupo `(app)`, que tem o slot `@detalhe`. Quem usa o `dev` não consegue entrar no app. O defeito já existe na `main` (conferido numa worktree). O build de produção não tem o problema, e o E2E roda em `next start`, por isso nenhum teste pega.
**Correção:** — (o roteiro planeja a correção no PR B, de processo, antes da tela de Passagens: `.git/sdd/roadmap/roteiro.md` §2.1, fora do git; é a decisão T3 do lote 0. Se o dono recusar o PR B, fica aqui)
**Registrado em:** 2026-11-27
**Atualização (2026-11-27):** resolvida no PR B (`chore/processo-visual`, spec `docs/superpowers/specs/2026-11-27-processo-visual-design.md` §4). Causa: a validação estrita do 16.4 (`normalizeCatchAllRoutes`, que o `next dev` chama) pendurava o `@detalhe/[...catchAll]` (normalizado para `/[...catchAll]`) em toda rota, inclusive nas de fora de `(app)`, e apagava a rota inteira, porque o `children` de `(app)` não tinha página nem `default` nelas. Correção: o catch-all saiu e o slot virou um espelho por segmento de `(app)`, com nove páginas nulas (`admin`, `admin/[...rest]`, `bem-vindo`, `conta`, `dashboard`, `passagens`, `passagens/[...rest]`, `solicitacoes`, `solicitacoes/[...rest]`); `(app)/default.tsx` e `deprecated.looseRouteMatching` foram recusados (`library-docs.md §1` e `§14`). Guarda: `src/app/routeStructure.test.ts` roda o validador do próprio Next sobre a árvore real (vermelho com a árvore antiga: as quatro páginas sem rota) e documenta a causa numa árvore sintética. Na produção nada muda: o Sheet do detalhe continua fechando ao navegar, agora pelo espelho do segmento.
**Atualização (2026-11-28):** na revisão final do PR B o espelho virou **exato**: os três `[...rest]` (`admin`, `passagens`, `solicitacoes`) saíram e entrou uma página nula do slot por página de `(app)`, no mesmo caminho e com os mesmos nomes de parâmetro (14 no total). No build de produção, o `[...rest]` fazia o segundo link para o mesmo caminho com outra busca entrar num laço de prefetch (cerca de 50 renderizações por segundo no servidor), pela previsão de rota do cliente do Next 16.4.6 com `partialPrefetching`. O `@detalhe/[...catchAll]` da `main` fazia o mesmo entre duas `/passagens/<id>`. Regra: nenhum catch-all no slot, em nenhum nível (`library-docs.md §14`). Guardas: o `routeStructure.test.ts` (grupo 4) e o `e2e/prefetch.spec.ts`. A P81 continua resolvida.

#### P83 — Hover e estado aberto com bg-muted somem dentro de card, Dialog e Sheet 🟡
**Estado:** Resolvido
**Arquivos:** `src/components/ui/button.tsx` (`outline` e `ghost`: `hover:bg-muted`, `aria-expanded:bg-muted`) · `src/components/ui/badge.tsx` (`outline` e `ghost`) · `src/components/ui/table.tsx` (hover, linha aberta, selecionada e rodapé) · `src/components/ui/card.tsx` e `src/components/ui/dialog.tsx` (rodapé `bg-muted/50`) · `src/components/ui/field.tsx` (hover do rótulo com campo) · `src/components/dashboard/BarList.tsx` · `src/components/dashboard/StatLink.tsx` · `src/components/app-shell/AdminOverview.tsx`
**Impacto:** na paleta nova, `--muted` tem o mesmo valor de `--card` e `--popover`. Dentro de cartão, diálogo ou Sheet, o hover do botão contornado ou fantasma (por exemplo "Tentar de novo" e o menu "…" do `RequestCard`), o da linha de tabela, o das linhas do `BarList` e do `StatLink` e o do cartão da Administração não mudam de cor. O rodapé do `Card` e o do `Dialog` também não se separam do corpo. O passe de legibilidade (Task 15) corrigiu os casos de estado (escolha marcada, selo, esqueleto e destaques do dashboard), mas não os de hover.
**Correção:** — (opção: trocar por `accent` nos primitivos, num commit `fix(visual)` com prova por estilo calculado; o roteiro planeja um guarda que recusa `bg-muted` nos `.tsx` no PR B, `.git/sdd/roadmap/roteiro.md` §7)
**Registrado em:** 2026-11-27
**Atualização (2026-11-27):** resolvida no PR B (`chore/processo-visual`, spec §9). Os estados e rodapés trocaram `bg-muted` por `bg-accent` com a mesma opacidade e a mesma variante (PB-D8): `Button` `outline` e `ghost` (hover e `aria-expanded`; `dark:hover:bg-accent/50` no `ghost`), `Badge` `outline` e `ghost`, `Table` (rodapé, hover, linha aberta e selecionada), `CardFooter`, `DialogFooter`, o hover do `FieldLabel` com campo, o `Avatar` (fallback e contador), `BarList` e `StatLink`. Desvio: o cartão da `AdminOverview` usa `group-hover:bg-accent` opaco, porque `accent/50` sobre a página escura dá exatamente o `--card` (caso negativo no `themeContrast.test.ts`). Os consumidores de `Button` e `Badge` `outline`/`ghost` foram conferidos contra fundo `accent` opaco; a revisão final achou dois casos de `accent` sobre `accent` que a conferência não cruzou, o trilho do `BarList` no hover da linha e o "Agora não" fantasma do `PasskeyOffer` sobre o rodapé `accent/50` (P109). Guarda: `src/app/mutedBackground.test.ts` recusa `bg-muted` (com opacidade e variantes, nunca `bg-muted-foreground`) nos `.ts` e `.tsx` de `src/`, com uma exceção fechada (`RequestColumn`, `bg-muted/30`, sobre a página; a branch E a troca pelo token `--column`). O `themeContrast.test.ts` mede o texto sobre `accent` e `accent/50` e confere que cada fundo de estado muda a cor de repouso. A prova por estilo calculado (hover de um `outline` e de um `ghost` dentro de cartão e de um `StatLink`) fica na prova do PR (C1); a do `StatLink` não distingue o antes do depois (P117). Efeito colateral: o `Button` `destructive` passou de `dark:hover:bg-destructive/20` para `dark:hover:bg-destructive/18`, porque sobre o rodapé `accent/50` o `/20` media 4,38:1 (o `themeContrast.test.ts` agora mede o rodapé).

#### P119 — O guarda de hidratação reprova o /dashboard às vezes, com um id do gráfico de estoque gerado no cliente 🟡
**Estado:** Resolvido
**Arquivos:** `e2e/hydration.spec.ts` (caso b, `/dashboard`) · `src/components/dashboard/StockTrendChart.tsx` · `src/components/ui/chart.tsx`
**Impacto:** o `test:e2e` pode ficar vermelho sem mudança no código. No CI, o `retries: 1` costuma esconder a falha. Num `bun run test:e2e` completo (2026-11-28, `7548fd6`), o caso (b) do `hydration.spec.ts` reprovou o `/dashboard` com `id gerado no cliente: recharts-line-_r_0_`. Os outros 56 casos passaram. Depois rodei de novo `auth`, `cadastros`, `dashboard` e `hydration`, com os mesmos dados antes da hidratação, e os 23 casos passaram. O id tem o formato do cliente (`_r_`), e o contador está no 0. O jeito sugere uma montagem só no cliente dentro do `Line` do Recharts, que aparece ou não antes da foto do DOM conforme o tempo. Não é hidratação com valor diferente do servidor. A causa não foi isolada. O log está em `.git/sdd/processo/e2e-full-switcher.log`.
**Correção:** —
**Registrado em:** 2026-11-28
**Atualização (2026-11-28):** resolvida. A montagem só no cliente se confirmou, mas o "às vezes" vem do dado, não do tempo. O recharts 3.8 nunca renderiza o `<svg>` no servidor: o tamanho do gráfico no store começa em 0 (`layoutSlice`) e só é gravado num `useEffect` (`ReportChartSize`), e o `MainChartSurface` devolve `null` até lá. O servidor manda o `.recharts-wrapper` vazio (conferido no HTML do `next start`: nenhum `recharts-line-`), e o `<Line>` monta numa atualização depois da hidratação. O `useId` do `RegisterGraphicalItemId` sai sempre `_r_N_`, e o id vai para o `<path class="recharts-line-curve">`. Não é conteúdo duplicado nem hidratação com valor diferente. A hipótese de um id ora do servidor, ora do cliente, conforme o tempo, caiu: ele nunca vem do servidor. A variação era do caso (b). Sem `?setor=`, o dashboard do admin abre o primeiro setor ativo em ordem alfabética (`resolveHandoverSector`), e os nomes do E2E são sorteados (`Setor <uuid>`), então os "mesmos dados" da segunda rodada tinham outra ordem. Quando o primeiro setor era um do `dashboard.spec` com contagem de Stretch no período, aparecia um gráfico, e o `_r_0_` era o primeiro id do cliente da página. Quando não era, o bloco mostrava "Sem contagem no período" e não havia id nenhum. Correção, sem tipo novo de exceção: o caso (b) semeia um setor com uma contagem de ontem e abre `/dashboard?setor=<id>`, e o `CLIENT_ONLY_IDS` ganhou a entrada estrita desse rótulo (o `path.recharts-line-curve` do gráfico dentro da seção Estoque). Como o elemento existe em toda rodada, a regra "a entrada que não acha mais um id do cliente reprova" continua valendo: se um dia o recharts renderizar o `<svg>` no servidor, a entrada reprova e pede para sair. A busca da exceção ganhou limite de 5 s (antes, um elemento sumido só acabava no timeout do teste). O filtro das exceções (`withoutIds`) foi para o `test/hydrationCheck.ts`, com testes: só o valor exato sai, e outro `_r_`, o mesmo id dentro de outro (`clipPath-…`) e o resto do guarda continuam. A regra ficou no `library-docs.md` (o parágrafo do `e2e/hydration.spec.ts`). Prova: com a semeadura e sem a entrada, o caso (b) reprovou com a mesma mensagem (`id gerado no cliente: recharts-line-_r_0_`); com a entrada, duas rodadas do `hydration.spec.ts` passaram (3 de 3 cada), e um `bun run test:e2e` completo deu 57 de 57.
**Atualização (2026-12-03):** a causa deixou de existir. O gráfico de estoque deixou de ser do Recharts (rodada 2 dos cards e gráficos do Dashboard, `feat/visual-dashboard-graficos`, DB-D2): o `StockTrendChart` virou barras em HTML e CSS, prontas no servidor, sem `useId` e sem montar nada só no cliente. A entrada do `CLIENT_ONLY_IDS` (`/dashboard?setor=<id>`, o `path.recharts-line-curve`) saiu do `e2e/hydration.spec.ts` e a lista ficou vazia (manter um seletor que não acha nada reprovaria, pela regra da própria Atualização anterior); qualquer id `_r_` no `/dashboard` volta a reprovar. O `library-docs.md` (parágrafo do `e2e/hydration.spec.ts`) foi corrigido.

#### P118 — A skill handoff-visual, os modelos e o library-docs §23 divergem das regras em pontos de texto ⚪
**Estado:** Resolvido
**Arquivos:** `.claude/skills/handoff-visual/SKILL.md` · `.claude/skills/handoff-visual/templates/review-brief.md` · `templates/global-constraints.md` · `templates/task-brief.md` · `templates/plan-contract.md` · `.context/library-docs.md` (§22 e §23) · `test/visual/screens.test.ts`
**Impacto:** quem planejar a branch C pelos modelos copia o erro. O `review-brief.md` sugere que os guardas moram em `src/app/` ("`bunx vitest run src/app/rawColors.test.ts` etc.", mas o `uiRegistryDoc` e o `pendenciasDoc` moram em `test/`) e não lista o `motionUsage.test.ts` nem as conferências do Motion (ramo reduzido testado, nada na carga, só tokens). O `global-constraints.md` diz que o movimento reduzido "desliga as animações", contra o `ui-rules.md §9` (no máximo um fade curto). O `task-brief.md` e o `plan-contract.md` fixam o trailer de um modelo, e a Global Constraint diz "o modelo que implementou". O `plan-contract.md` tem um E2E só, no fim das tarefas, e a legibilidade antes do pixel, contra a ordem da skill (E2E depois da fundação, na metade e antes dos passes; pixel na Etapa 5, legibilidade na 6). A skill põe o rascunho da configuração de tela em `.git/sdd/visual-<slug>/screen.mjs` e a versão em `scripts/visual/screens/<slug>.mjs` sem o passo que promove um no outro nem o registro do `seed/states/<tela>.ts` no `index.ts`; o `screens.test.ts` importa as três configurações pelo nome, e o `library-docs.md §22` diz que ele valida todas. No `library-docs.md §23`, o `useReducedMotion` do Motion não lê "uma vez por módulo" (também assina o `change`; a conclusão sobre o stub continua certa), e falta dizer o que o `whileTap` muda no teclado (a revisão da M2 apontou; conferir na fonte antes de escrever).
**Correção:** — (opção: um commit de texto antes da branch C, com o `skillHandoffVisual.test.ts` verde, e o `screens.test.ts` lendo a pasta `scripts/visual/screens/`)
**Registrado em:** 2026-11-28
**Atualização (2026-11-28):** resolvida antes da branch C, num commit de texto com os dois testes. (1) O `review-brief.md` diz onde mora cada guarda (`rawColors`, `themeContrast`, `mutedBackground` e `motionUsage` em `src/app/`; `uiRegistryDoc` e `pendenciasDoc` em `test/`), com o comando dos seis, e ganhou as conferências do Motion: só `m` e os nomes de `src/lib/motion.ts`, nada anima na carga nem na hidratação, o ramo reduzido existe e os dois ramos estão testados (primeiro quadro, valor no meio e fim), nenhuma `transition` de CSS na propriedade que o Motion anima. (2) O `global-constraints.md` diz, na linha do Motion, o que o `ui-rules.md §9` diz: com movimento reduzido, no máximo um fade curto (`MOTION_DURATION.instant`) ou a troca na hora. (3) O `task-brief.md` e o `plan-contract.md` escrevem o trailer como `Co-Authored-By: Claude <modelo> <noreply@anthropic.com>`, e a skill ganhou o marcador `<modelo>` (o modelo que implementa; por padrão o Sonnet). (4) O `plan-contract.md` traz as tarefas do controlador na ordem da skill, C1 a C6: o E2E completo com build três vezes (depois da fundação, na metade do plano, antes dos passes visuais), o pixel, a legibilidade e os documentos com o portão; o item da montagem na Etapa 3 da skill diz a mesma ordem. (5) A Etapa 3 da skill ganhou o passo que faltava: uma tarefa do plano cria `scripts/visual/seed/states/<slug>.ts`, o registra no `STATES` de `seed/states/index.ts` e promove o rascunho `.git/sdd/visual-<slug>/screen.mjs` para `scripts/visual/screens/<slug>.mjs`; o contrato do plano, as "Pastas", a tabela de lições e o `library-docs.md §22` dizem o mesmo. (6) O `test/visual/screens.test.ts` lê a pasta `scripts/visual/screens/` e, para cada `.mjs`, roda o `validateScreen`, confere que o `name` é o nome do arquivo e que cada `seed` está em `STATES`; os casos detalhados das três configurações de hoje ficam. Vermelho conferido: uma configuração inválida posta na pasta, sem importação nenhuma, reprova. (7) No `library-docs.md §23`, conferido na fonte do Motion 14.14.0: o `useReducedMotion` cria a consulta uma vez para o módulo e assina o `change`, mas o valor só atualiza o módulo, e cada componente o lê uma vez, na montagem (`useState`); a conclusão sobre o stub fica. Entrou a linha do `whileTap`: com o foco num `Button` que aperta, o Enter dispara `pointerdown` e `pointerup` sintéticos que sobem pela árvore, e o blur no meio, `pointercancel` (nenhum `onPointerDown` de `src/` tem `Button` dentro). O `tabindex="0"` que a revisão da M2 atribuía ao Motion vem do Base UI (`useFocusableWhenDisabled` passa `tabIndex: 0` a todo botão fora de um composto): o `renderToStaticMarkup` do `Button` dá `tabindex="0"` com e sem o `MotionProvider` e com e sem `aria-haspopup`, então o `whileTap` não muda o atributo. (8) O `test/skillHandoffVisual.test.ts` ganhou dois casos por documento: todo teste citado em `src/`, `test/` ou `e2e/` existe no caminho citado, e nenhum trailer fixa um modelo; os dois reprovam com o texto antigo do `task-brief.md`.

#### P123 — Ambiente de medição visual quebrado: relógio no código de produção, seeds trocados e configurações erradas 🟡
**Estado:** Resolvido
**Arquivos:** `src/components/dashboard/DashboardScreen.tsx` · `scripts/visual/seed/states/solicitacao-completa.ts` · `scripts/visual/seed/states/dashboard.ts` · `scripts/visual/screens/solicitacoes.mjs`
**Impacto:** os números de pixel dos PRs #10 a #14 não valem: houve comparação com a página de erro do protótipo, com os estados "separação" e "parada" do #13 trocados, com um "vazio" do Dashboard que depende da ordem dos estados e sem o relógio congelado em `/solicitacoes`. O `process.env.VISUAL_NOW` está num componente de produção, sem teste nem documento. O seed da Passagem de turno não cumpre o que promete e o mapa de trocas quebra o protótipo. Não afeta o app em produção.
**Correção:** — (passo 2: tirar o `VISUAL_NOW` do `src/` e congelar o relógio num ponto só, fora do app de produção; destrocar os estados; gravar o `createdAt` do "vazio"; `?setor` e o mapa de trocas nas configurações; a guarda de 44px com a folha de filtros aberta)
**Registrado em:** 2026-11-30
**Atualização (2026-12-01):** resolvida na branch `chore/ambiente-medicao` (plano `docs/superpowers/plans/2026-12-01-ambiente-medicao.md`). O `VISUAL_NOW` saiu do `src/`: o relógio visual é uma pré-carga do Node (`scripts/visual/clock.cjs`, só com `VISUAL_CLOCK_INSTALL=1`), carregada só pelo app visual (`bun run visual:app`, porta 3202), com o mesmo deslocamento nas páginas que as ferramentas abrem e no seed; o tempo corre a partir do instante visual, e as ferramentas recusam quando o dia visual vira. Os seeds fazem o que dizem: os estados "separação" e "parada" da Solicitação completa destrocados, o "vazio" do Dashboard sem depender da ordem, o rascunho da Passagem de turno com a ocorrência e a observação, com testes de comportamento. O estado "páginas" de Passagens é igual nos dois lados, e o validador recusa passo de um lado só sem `equivalence`. A guarda de 44px abre a folha de filtros e visita `/passagens` como admin (o fechar da folha e as opções do Período ganharam 44px de área). As configurações de cópia do protótipo de D a G e as de tela de E a G (`?setor`, `visao`, as trocas) são refeitas na Etapa 0 de cada tela (P121 e P122). O par "vazio" do Dashboard precisa ser medido de novo na G.

#### P124 — A lista de nomes proibidos foi enfraquecida e não cobre os textos dos protótipos #4 a #6 🟠
**Estado:** Resolvido
**Arquivos:** `.git/sdd/nomes-proibidos.txt` (fora do git) · `scripts/visual/vocabulary.mjs`
**Impacto:** exceções `!` acrescentadas por script anulam termos da lista, entre eles frases operacionais reais, que deixariam de ser detectadas num commit futuro; há duplicados, linhas de cor lidas como comentário e termos genéricos do próprio app, que geram falsos positivos e levam a reescrever texto para fugir da lista (contra o `library-docs.md §22`). Os textos operacionais dos protótipos de Solicitações, Solicitação completa e Dashboard não estão na lista. O `VISUAL_TEXTS.cancelReason` coincide com o começo de uma frase dos protótipos. Conferido sem as exceções, nada vazou no diff até a `main` de 2026-11-30: o risco é para os próximos commits.
**Correção:** — (passo 2: voltar a lista à regra do §22, tirando os termos genéricos e as exceções que só os anulavam, mantendo só os `!` das pessoas fictícias e tirando as cores; reconferir os cinco protótipos e acrescentar os textos de #4 a #6; trocar o texto do vocabulário; considerar um hook `commit-msg` com o mesmo verificador)
**Registrado em:** 2026-11-30
**Atualização (2026-12-01):** resolvida na branch `chore/ambiente-medicao`. A lista voltou à regra do `library-docs.md §22`: sem exceções `!` (nenhuma pessoa fictícia precisou), sem duplicados, sem cores e sem termos genéricos (palavra do domínio que já estava no código ou nos documentos versionados antes dos PRs #10 a #14); entraram os nomes e os textos operacionais dos seis protótipos, lidos nos `.dc.html`, nas 135 capturas e nos README. No repositório, a lista só acusa o termo já conhecido da P113. O `VISUAL_TEXTS.cancelReason` virou outra frase inventada, e o hook `commit-msg` (instalado pelo `bun run visual:hooks`, junto do `pre-commit`) confere as mensagens de commit, ignorando as linhas de comentário do git. As cópias de Passagens abrem sem erro com a lista nova; as de D a G são refeitas na Etapa 0 de cada tela, e o `visual:proto` as recusa até lá.

#### P125 — Abaixo de 860px o shell hidrata com o erro #418 e refaz a árvore no cliente 🟠
**Estado:** Resolvido
**Arquivos:** `src/components/app-shell/` · `e2e/hydration.spec.ts` (testes (d) e (e))
**Impacto:** em qualquer página do shell com a janela abaixo de 860px (medido em `/`, `/passagens` e `/solicitacoes`, a 390px) o React reporta `Minified React error #418` (HTML diferente do servidor) e refaz a árvore no cliente, com ids `_r_` espalhados. Acima de 860px não ocorre. O teste (d) de `e2e/hydration.spec.ts` (Passagens no celular, com a folha de filtros aberta) está em `test.fixme` por causa disso, então a prova de hidratação da folha não roda. Provado anterior à branch `feat/visual-passagens-fechamento`: o mesmo caso, rodado em 390px no commit `2fef58b` (a `main` antes da branch, em worktree descartável) e no HEAD da branch, reprova igual nas duas pontas (erro #418 em `/` e em `/passagens`, no E2E de produção).
**Correção:** `useIsMobile` com `useSyncExternalStore` e snapshot de servidor `false`; `isMobile` fora do valor do contexto e `toggleSidebar` lendo a largura na hora do clique (ver a atualização de 2026-12-01); o `fixme` do teste (d) saiu
**Registrado em:** 2026-12-01
**Atualização (2026-12-01):** resolvida na branch `feat/visual-passagens-fechamento`. Causa: o `useIsMobile` começava em `false` e virava `true` num efeito do `SidebarProvider` (fora do `Suspense`); a barra, num limite ainda desidratado, hidratava depois já com `isMobile = true` e renderizava o ramo do celular onde o servidor tinha o `<div>` do desktop. Correção: `useIsMobile` usa `useSyncExternalStore` com snapshot de servidor `false`, o `isMobile` saiu do valor do contexto (o `useSidebar()` o lê pelo hook) e o `toggleSidebar` lê a largura na hora do clique (`isMobileViewport()`). Os testes (d) e (e) de `e2e/hydration.spec.ts` rodam a 390px sem erro.

#### P120 — Passagens (C) mergeada sem fechar: divergências do handoff e testes perdidos 🟠
**Estado:** Resolvido
**Arquivos:** `src/components/passagens/HandoverHistory.tsx` · `src/components/passagens/HistoryFilters.tsx` · `src/components/passagens/HistoryFiltersSheet.tsx` · `src/components/passagens/PeriodSegmented.tsx` · `src/components/app-shell/PageHero.tsx` · `src/components/passagens/HandoverHistory.test.tsx`
**Impacto:** o PR #10 entrou na `main` sem pixel, legibilidade, revisão final, documentos e portão. Ficaram: o `h1` do `PageHero` menor que o handoff nas larguras de notebook (o erro foi copiado para outras três telas); o selo de 26px; o thumb `fit` sem Motion; nenhum estado otimista nem a opacidade .6 ao filtrar (no celular, sem retorno visual, a pessoa toca de novo); a linha do Intervalo sem o `DateRangeField`; detalhes do menu, alvos de toque e tooltips; a medição dos avatares; 17 comportamentos sem teste (de 43 para 13 casos nos dois arquivos principais) e os E2E da spec; as peças compartilhadas (`filters/`, `EmptyCard`, `OPERATION_PAGE_SIZE`) não extraídas. As regressões (Período, datas do Intervalo, `?turno=`, foco das datas) saíram no hotfix de 2026-11-30.
**Correção:** — (passo 3 do plano aprovado pelo dono em 2026-11-30: fechar em cima do que existe, com as extrações em commits `refactor` próprios; o detalhe está na auditoria, fora do git, em `.git/sdd/auditoria/passagens.md`)
**Registrado em:** 2026-11-30
**Atualização (2026-12-01):** resolvida na branch `feat/visual-passagens-fechamento` (aguarda o merge do dono). O fechamento entregou as peças compartilhadas (`filters/` com `FilterSheet`, `ChipGroup`, `CheckList`, `FiltersButton` e `DateRangeField`; `EmptyCard`; `OPERATION_PAGE_SIZE`; `SectorChip` e `DashedTile`), o escopo otimista dos filtros (`HistoryScope`, lista a .6 até a resposta), o thumb `fit` pelo Motion e a paginação numerada. Os avatares da lista saem pela rota `/api/avatar/v1/<semente>` (PF-D2) e os testes e os E2E perdidos foram restaurados. O pixel contra o protótipo ficou entre 0,02 e 0,05% no desktop e entre 0 e 0,04% no celular simulado; as pontas soltas estão na P127.

#### P88 — Lista de Setores não mostra a cor de cada setor ⚪
**Estado:** Resolvido
**Arquivos:** `src/components/admin/sectors/SectorsAdmin.tsx` · `src/components/admin/AdminListRow.tsx`
**Impacto:** a cor virou parte da identidade do setor (seletor de setor e cartão do turno), mas para saber a cor de um setor o admin precisa abrir "Editar" (`ui-rules.md §2.5`: mostrar o que a pessoa reconhece).
**Correção:** — (opção: a amostra `SECTOR_COLOR_BG` e o nome da cor no subtítulo do `AdminListRow`)
**Registrado em:** 2026-11-27
**Atualização (2026-12-03):** resolvida na branch `feat/visual-cadastros-destinos` (aguarda o merge do dono). O cartão de Setores (`SectorCard`, `src/components/admin/sectors/`) mostra o bloco na cor do setor (`SECTOR_COLOR_BG`) com o nome da cor em mono, e a linha do setor inativo traz a amostra esmaecida; o `AdminListRow` deixou de ser usado por Setores.

#### P92 — Avatares em data URI pesam de 12 a 38 KB e saem duas vezes na página ⚪
**Estado:** Resolvido
**Arquivos:** `src/lib/avatar.ts` · `src/components/passagens/HomeCards.tsx` · `src/components/app-shell/AuthedSidebar.tsx`
**Impacto:** cada avatar do DiceBear é um data URI de 12 a 38 KB (cerca de 16 KB na mediana, medido com 40 sementes em 2026-11-27) e sai duas vezes: no atributo do HTML e no payload RSC. O avatar da mesma pessoa se repete na sidebar, no "Convide sua equipe" e nas "Solicitações" vazias. No primeiro acesso do admin, ou com pendente e `continue`, são dezenas de KB só de avatar (o brotli da Vercel reduz bem). O comentário de `avatar.ts` ainda diz "~26 KB".
**Correção:** — (opção: medir no celular do piloto; se pesar, um `GET` autenticado que devolve o SVG com `Cache-Control: immutable`, ou um avatar menor. A decisão T11 do lote 0 do roteiro mede de novo nas branches C e F, com teto de uns 300 KB de avatar por página)
**Registrado em:** 2026-11-27
**Atualização (2026-12-03):** resolvida na branch `feat/perfil-avatar` (aguarda o merge do dono). O avatar de toda pessoa vem da rota `/api/avatar/v2/<id>` (`avatarUrl(seed, version?)`), com `ETag` e `Cache-Control: private, no-cache`: nenhuma tela embute mais o data URI de 12 a 38 KB no HTML nem no payload RSC, e `avatarDataUri` deixou de existir (a sidebar, a Conta, a Equipe, o Início, as Passagens e as Solicitações usam a URL). A rota ficou em `v2` porque o `v1` desenhava pela semente e as respostas dele estão em cache imutável nos navegadores (`architecture.md §10`, PA-D3). O que resta da troca de imagem (a de outra pessoa só muda numa navegação completa) está na P156.

#### P126 — O avatar de quem está logado vai embutido em toda página do shell 🟡
**Estado:** Resolvido
**Arquivos:** `src/components/app-shell/AuthedSidebar.tsx`
**Impacto:** o cartão do usuário da barra lateral (`AuthedSidebar.tsx`) põe o data URI do avatar (12 a 38 KB, conforme a semente) no HTML e no payload do RSC de toda página, de 25 a 76 KB a mais por carregamento.
**Correção:** — (opção: usar a rota `/api/avatar/v1/<semente>` da P120 também no shell, com o cache `immutable`; decisão do dono, que em 2026-12-01 limitou a rota à lista de Passagens)
**Registrado em:** 2026-12-01
**Atualização (2026-12-03):** resolvida na branch `feat/perfil-avatar` (aguarda o merge do dono). O avatar de toda pessoa vem da rota `/api/avatar/v2/<id>` (`avatarUrl(seed, version?)`), com `ETag` e `Cache-Control: private, no-cache`: nenhuma tela embute mais o data URI de 12 a 38 KB no HTML nem no payload RSC, e `avatarDataUri` deixou de existir (a sidebar, a Conta, a Equipe, o Início, as Passagens e as Solicitações usam a URL). A rota ficou em `v2` porque o `v1` desenhava pela semente e as respostas dele estão em cache imutável nos navegadores (`architecture.md §10`, PA-D3). O que resta da troca de imagem (a de outra pessoa só muda numa navegação completa) está na P156.

#### P159 — O painel de Tweaks não monta no grupo `(foco)`: com o perfil da Ana por completar, o painel some 🟡
**Estado:** Resolvido
**Arquivos:** `src/app/(foco)/layout.tsx` · `src/app/(app)/layout.tsx` (onde o `VisualTweaksGate` está montado) · `src/components/visual/VisualTweaksGate.tsx` · `scripts/visual/seed/states/perfil.ts` · `scripts/visual/tweaks.mjs`
**Impacto:** só de ferramenta. O `VisualTweaksGate` (o painel de Tweaks do app visual) é montado só no layout de `(app)`, e a tela de Configurar perfil mora no grupo `(foco)`. Os estados `perfil:*` reabrem o perfil da Ana, então qualquer página de `(app)` a manda para `/perfil/configurar`, onde o painel não existe: depois de aplicar um estado de Configurar perfil o painel some e não há como aplicar outro (nem o `perfil:completo`) pelo painel. A saída é de linha de comando: `bun run visual:seed state perfil:completo` (ou `bun run visual:seed profiles`, que devolve o perfil concluído às 4 pessoas).
**Correção:** — (opção: montar `<Suspense><VisualTweaksGate /></Suspense>` no layout de `(foco)`, como o de `(app)` faz; o portão só lê a sessão, não redireciona, então vale para quem tem o perfil por completar; o painel tem de seguir fora das capturas, `data-visual-tweaks`; depois, tirar do `library-docs.md §22` e do `ui-registry.md` (`FocusLayout`) a nota de que o painel não aparece nessa tela)
**Registrado em:** 2026-12-03
**Atualização (2026-12-03):** resolvida na branch `feat/perfil-avatar` (aguarda o merge do dono). O `(foco)/layout.tsx` monta `<Suspense fallback={null}><VisualTweaksGate /></Suspense>` depois do `<main>`, como o layout de `(app)`: o portão só lê a sessão (não redireciona) e devolve `null` fora do ambiente visual, então vale para quem tem o perfil por completar, e o painel segue fora das capturas (`data-visual-tweaks`). Depois de aplicar um estado `perfil:*` o painel continua na tela para aplicar outro, inclusive o `perfil:completo`; a volta pela linha de comando segue valendo. As notas de que o painel não aparece nessa tela saíram do `library-docs.md` (§22 e a nota do grupo `(foco)`) e do `ui-registry.md` (`FocusLayout`). Coberto por `src/app/(foco)/layout.test.tsx` (o portão dentro de `<Suspense>`, fora do `<main>` rolável).
