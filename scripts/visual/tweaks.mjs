// O REGISTRO do painel de Tweaks do app visual: as pastas, as telas de cada pasta e os estados de cada tela, mais os
// links das telas sem sessão. Escrito à mão e explícito (rótulos em português), só com o que a Ana (admin) vê: os
// estados "de colega" (Bruno, Carla, Diego) não entram; para vê-los, entre como a pessoa.
//
// Cada estado é uma semente de scripts/visual/seed/states/index.ts (`<tela>:<estado>`) e o caminho da tela com os
// marcadores que o processo local troca pelos ids que o `seedState` devolve: `{setor}` (o setor do estado),
// `{handover}` (a passagem que o resumo e a correção abrem) e `{request}` (a solicitação que o detalhe abre). Uma
// semente aparece uma vez só: o `POST /apply` devolve o caminho dela, e o tema (claro ou escuro) é do seletor do
// painel, por isso as variantes de tema (`-escuro`, `-claro`) entram uma vez, pela primeira. test/visual/tweaksRegistry
// .test.ts confere o registro contra as sementes (STATES) e contra as telas de scripts/visual/screens/*.mjs.
//
// O processo local (tweaks-server.ts) só aplica uma semente que esteja aqui E em STATES; o manifesto só oferece o que
// o servidor consegue aplicar.

/**
 * @typedef {{ seed: string, label: string, path: string }} TweakState
 * @typedef {{ id: string, label: string, states: readonly TweakState[] }} TweakScreen
 * @typedef {{ label: string, path: string, note?: string }} TweakLink
 * @typedef {{ id: string, label: string, screens: readonly TweakScreen[], links?: readonly TweakLink[] }} TweakGroup
 */

/** Os marcadores de caminho que o processo local sabe trocar. */
export const PATH_MARKERS = Object.freeze(["setor", "handover", "request"]);

const HOME = "/?setor={setor}";
const PASSAGES = "/passagens?setor={setor}";
const NEW_HANDOVER = "/passagens/nova?setor={setor}";
const SUMMARY = "/passagens/{handover}";
const CORRECTION = "/passagens/{handover}?editar=1";
const REQUESTS = "/solicitacoes?setor={setor}";
const REQUEST_PAGE = "/solicitacoes/{request}";
const DASHBOARD = "/dashboard?setor={setor}";
const PROFILE_SETUP = "/perfil/configurar";
const OPERATION_SETUP = "/configuracao";
const ANONYMOUS = "Abra numa janela anônima";

/**
 * Os dois estados de uma tela de cadastro (a lista vazia e a lista cheia, com nomes longos e páginas cheias); o
 * rótulo diz o que cada um faz na tela (seed/states/cadastros.ts e conta.ts).
 * @param {string} screen o prefixo da semente (`destinos`)
 * @param {string} path
 * @param {string} emptyLabel
 * @param {string} fullLabel
 * @returns {readonly TweakState[]}
 */
function emptyAndFull(screen, path, emptyLabel, fullLabel) {
  return [
    { seed: `${screen}:vazio`, label: emptyLabel, path },
    { seed: `${screen}:cheio`, label: fullLabel, path },
  ];
}

/** @type {readonly TweakGroup[]} */
const GROUPS = [
  {
    id: "inicio",
    label: "Início",
    screens: [
      {
        id: "inicio",
        label: "Início",
        states: [
          {
            seed: "inicio:admin",
            label: "Com pendências e paradas",
            path: HOME,
          },
          { seed: "inicio:primeiro", label: "Primeiro acesso", path: HOME },
          {
            seed: "inicio:continuar",
            label: "Rascunho para continuar",
            path: HOME,
          },
          { seed: "inicio:entregue", label: "Turno entregue", path: HOME },
          {
            seed: "inicio:confirmada",
            label: "Passagem confirmada",
            path: HOME,
          },
          {
            seed: "inicio:sem-turnos",
            label: "Setor sem turnos",
            path: HOME,
          },
          {
            seed: "geral:rico",
            label: "Rico: pendências, paradas e histórico",
            path: HOME,
          },
        ],
      },
    ],
  },
  {
    id: "passagens",
    label: "Passagens",
    screens: [
      {
        id: "passagens-historico",
        label: "Histórico de passagens",
        states: [
          {
            seed: "passagens:varias-admin-escuro",
            label: "Várias passagens",
            path: PASSAGES,
          },
          {
            seed: "passagens:paginas-admin-escuro",
            label: "Várias, 30 dias (paginação)",
            path: `${PASSAGES}&periodo=30`,
          },
          {
            seed: "passagens:poucas-admin-escuro",
            label: "Poucas passagens",
            path: PASSAGES,
          },
          {
            seed: "passagens:vazio-admin-escuro",
            label: "Nenhuma passagem",
            path: PASSAGES,
          },
        ],
      },
    ],
  },
  {
    id: "passagem-de-turno",
    label: "Passagem de turno",
    screens: [
      {
        id: "nova-passagem",
        label: "Nova passagem",
        states: [
          {
            seed: "passagem-de-turno:preenchendo",
            label: "Preenchendo",
            path: NEW_HANDOVER,
          },
          {
            seed: "passagem-de-turno:preenchendo-cheio",
            label: "Preenchendo, com tudo preenchido",
            path: NEW_HANDOVER,
          },
          {
            seed: "passagem-de-turno:sem-itens",
            label: "Setor sem itens",
            path: NEW_HANDOVER,
          },
          {
            seed: "passagem-de-turno:sem-turnos",
            label: "Setor sem turnos",
            path: NEW_HANDOVER,
          },
        ],
      },
      {
        id: "resumo-da-passagem",
        label: "Resumo da passagem",
        states: [
          {
            seed: "passagem-de-turno:resumo-aguardando",
            label: "Aguardando recebimento",
            path: SUMMARY,
          },
          {
            seed: "passagem-de-turno:resumo-confirmada",
            label: "Confirmada",
            path: SUMMARY,
          },
          {
            seed: "passagem-de-turno:resumo-corrigida",
            label: "Corrigida",
            path: SUMMARY,
          },
          {
            seed: "passagem-de-turno:resumo-nao-confirmada",
            label: "Não confirmada (há uma entrega mais nova)",
            path: SUMMARY,
          },
          {
            seed: "passagem-de-turno:resumo-inativo",
            label: "Setor inativo",
            path: SUMMARY,
          },
        ],
      },
      {
        id: "corrigir-passagem",
        label: "Corrigir passagem",
        states: [
          {
            seed: "passagem-de-turno:corrigir",
            label: "Entrega aguardando",
            path: CORRECTION,
          },
          {
            seed: "passagem-de-turno:corrigir-motivo",
            label: "Confirmada, com motivo",
            path: CORRECTION,
          },
        ],
      },
    ],
  },
  {
    id: "solicitacoes",
    label: "Solicitações",
    screens: [
      {
        id: "solicitacoes-lista",
        label: "Lista",
        states: [
          {
            seed: "solicitacoes:varias",
            label: "Várias solicitações",
            path: REQUESTS,
          },
          {
            seed: "solicitacoes:poucas",
            label: "Poucas solicitações",
            path: REQUESTS,
          },
          {
            seed: "solicitacoes:vazio",
            label: "Nenhuma solicitação",
            path: REQUESTS,
          },
        ],
      },
      {
        id: "solicitacoes-detalhe",
        label: "Detalhe",
        states: [
          {
            seed: "solicitacao-detalhe:separacao",
            label: "Em separação",
            path: REQUEST_PAGE,
          },
          {
            seed: "solicitacao-detalhe:parada",
            label: "Parada",
            path: REQUEST_PAGE,
          },
          {
            seed: "solicitacao-detalhe:entregue",
            label: "Entregue",
            path: REQUEST_PAGE,
          },
          {
            seed: "solicitacao-detalhe:cancelada",
            label: "Cancelada",
            path: REQUEST_PAGE,
          },
          {
            seed: "solicitacao-detalhe:inativo",
            label: "Setor inativo",
            path: REQUEST_PAGE,
          },
        ],
      },
    ],
  },
  {
    id: "dashboard",
    label: "Dashboard",
    screens: [
      {
        id: "dashboard",
        label: "Dashboard",
        states: [
          {
            seed: "dashboard:dados-admin-escuro",
            label: "Com dados",
            path: DASHBOARD,
          },
          {
            seed: "dashboard:vazio-admin-escuro",
            label: "Sem dados",
            path: DASHBOARD,
          },
        ],
      },
    ],
  },
  {
    id: "cadastros",
    label: "Cadastros",
    screens: [
      {
        id: "cadastro-destinos",
        label: "Destinos",
        states: emptyAndFull(
          "destinos",
          "/admin/destinos",
          "Vazio (nenhum destino)",
          "Cheio (várias páginas)",
        ),
      },
      {
        id: "cadastro-setores",
        label: "Setores",
        states: emptyAndFull(
          "setores",
          "/admin/setores",
          "Vazio (todos desativados)",
          "Cheio (várias páginas, com pessoas)",
        ),
      },
      {
        id: "cadastro-turnos",
        label: "Turnos",
        states: emptyAndFull(
          "turnos",
          "/admin/turnos?setor={setor}",
          "Vazio (nenhum turno)",
          "Cheio (várias páginas)",
        ),
      },
      {
        id: "cadastro-itens",
        label: "Itens",
        states: emptyAndFull(
          "itens",
          "/admin/itens?setor={setor}",
          "Vazio (nenhum item)",
          "Cheio (várias páginas)",
        ),
      },
    ],
  },
  {
    id: "equipe",
    label: "Equipe",
    screens: [
      {
        id: "equipe",
        label: "Equipe",
        states: emptyAndFull(
          "equipe",
          "/admin/equipe",
          "Vazio (sem convites pendentes)",
          "Cheio (muitas pessoas e convites)",
        ),
      },
    ],
  },
  {
    id: "administracao",
    label: "Administração",
    screens: [
      {
        id: "administracao",
        label: "Administração",
        states: emptyAndFull(
          "administracao",
          "/admin",
          "Vazio (primeiro acesso)",
          "Cheio (contagens grandes)",
        ),
      },
    ],
  },
  {
    id: "conta",
    label: "Conta",
    screens: [
      {
        id: "conta",
        label: "Conta",
        states: emptyAndFull(
          "conta",
          "/conta",
          "Vazio (sem passkeys)",
          "Cheio (várias passkeys)",
        ),
      },
    ],
  },
  {
    // O primeiro acesso: a Ana com o perfil por concluir (seed/states/perfil.ts). Como operadora ou como administradora
    // ela vê a tela fora do app; só `completo` a devolve ao Início (a tela com o perfil concluído leva a `/`).
    id: "perfil",
    label: "Configurar perfil",
    screens: [
      {
        id: "configurar-perfil",
        label: "Configurar perfil",
        states: [
          {
            seed: "perfil:sem-avatar",
            label: "Operadora, sem avatar",
            path: PROFILE_SETUP,
          },
          {
            seed: "perfil:criando",
            label: "Operadora, criando avatar (clique em Criar avatar)",
            path: PROFILE_SETUP,
          },
          {
            seed: "perfil:admin",
            label: "Administradora, sem avatar",
            path: PROFILE_SETUP,
          },
          {
            seed: "perfil:equipe-com-avatares",
            label: "Equipe com avatares (cores EM USO)",
            path: PROFILE_SETUP,
          },
          {
            seed: "perfil:completo",
            label: "Perfil concluído (volta ao normal)",
            path: PROFILE_SETUP,
          },
        ],
      },
    ],
  },
  {
    // O Onboarding do primeiro administrador: a Ana com a configuração da operação por concluir (seed/states/onboarding.ts).
    // Os três primeiros a reabrem e levam a Ana a `/configuracao` em qualquer página; só `concluido` a devolve ao app (a tela
    // com a configuração concluída leva a `/admin`). O `vazio` apaga os setores do mundo: o `concluido` os recria.
    id: "onboarding",
    label: "Onboarding",
    screens: [
      {
        id: "onboarding",
        label: "Configuração da operação",
        states: [
          {
            seed: "onboarding:vazio",
            label: "Vazio (etapa Setores, nada cadastrado)",
            path: OPERATION_SETUP,
          },
          {
            seed: "onboarding:exemplo",
            label: "Exemplo completo (cai na Revisão)",
            path: OPERATION_SETUP,
          },
          {
            seed: "onboarding:pendencia",
            label: "Com pendência (um setor sem itens)",
            path: OPERATION_SETUP,
          },
          {
            seed: "onboarding:concluido",
            label: "Concluído (volta ao normal)",
            path: OPERATION_SETUP,
          },
        ],
      },
    ],
  },
  {
    // As telas sem sessão não têm estado de banco: o painel só lista o endereço (a sessão da Ana as redireciona).
    id: "publicas",
    label: "Públicas",
    screens: [],
    links: [
      { label: "Entrar", path: "/entrar", note: ANONYMOUS },
      {
        label: "Redefinir senha (link incompleto)",
        path: "/redefinir-senha",
        note: ANONYMOUS,
      },
      {
        label: "Redefinir senha (formulário)",
        path: "/redefinir-senha#token=visual-token",
        note: ANONYMOUS,
      },
      {
        label: "Convite indisponível",
        path: "/convite/visual-token-invalido",
        note: ANONYMOUS,
      },
      { label: "Privacidade", path: "/privacidade", note: ANONYMOUS },
      {
        label: "Página não encontrada",
        path: "/rota-que-nao-existe",
        note: ANONYMOUS,
      },
    ],
  },
];

/**
 * @template T
 * @param {T} value
 * @returns {T}
 */
function freezeDeep(value) {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) freezeDeep(child);
  }
  return value;
}

/** O registro, congelado. @type {readonly TweakGroup[]} */
export const REGISTRY = freezeDeep(GROUPS);
