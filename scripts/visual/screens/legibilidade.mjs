// As 27 telas do passe de legibilidade do PR A (spec §5.5), as 2 do perfil (/perfil/configurar e o editor de
// avatar) e as 6 do onboarding (/configuracao), para o audit.mjs. Semeie antes o estado rico (bun run visual:seed state
// geral:rico): {setor} vem do state.json; {pendente}, {corrigida} e {solicitacao} saem de consultas ao banco visual.
// Larguras extras de 820 onde há tabela ou lista. Sem nome de pessoa: quem vê é a Ana (admin) ou a Carla (operadora), e
// null é sem sessão.

const SETOR = "setor={setor}";
const WITH_LIST = [820];
// De 860 a 1239 o onboarding tem a barra lateral e a área útil estreita: o 1000 é onde os formulários apertam.
const ONBOARDING_MID = [1000];

/** @type {import("../screen.mjs").ScreenConfig} */
const legibilidade = {
  name: "legibilidade",
  states: {},
  audit: [
    { name: "entrar", path: "/entrar", person: null },
    {
      name: "convite-invalido",
      path: "/convite/token-invalido-de-teste",
      person: null,
    },
    { name: "redefinir-senha", path: "/redefinir-senha", person: null },
    { name: "privacidade", path: "/privacidade", person: null },
    { name: "bem-vindo", path: "/bem-vindo", person: "ana" },
    // As duas do perfil só valem com a Ana por completar o perfil: com o perfil concluído a tela redireciona para o
    // Início e, com ele por completar, todas as outras telas da Ana levam para cá. Rode-as sozinhas, depois de
    // `bun run visual:seed state perfil:equipe-com-avatares` (--only=perfil-configurar,perfil-editor), e volte o
    // banco com `perfil:completo`. O editor abre pelo clique em "Criar avatar", que sorteia o rascunho no navegador.
    { name: "perfil-configurar", path: "/perfil/configurar", person: "ana" },
    {
      name: "perfil-editor",
      path: "/perfil/configurar",
      person: "ana",
      steps: [
        { kind: "click", target: { role: "button", name: "Criar avatar" } },
        { kind: "click", target: { role: "tab", name: "Fundo" } },
        { kind: "waitFor", target: { role: "radiogroup", name: "Fundo" } },
      ],
    },
    // As seis do onboarding (/configuracao) também só valem com a configuração por concluir, e cada uma com o estado
    // semeado ANTES (`bun run visual:seed state onboarding:<x>`), sozinhas (--only=...): setores com `onboarding:vazio`;
    // turnos, revisão, convites e a folha das etapas com `onboarding:exemplo`; os itens com `onboarding:pendencia`. Volte
    // o mundo com `onboarding:concluido`. A etapa abre pela URL (`?etapa=`); a folha das etapas é só do celular (o botão
    // some a partir de 860px): rode-a com --sizes=390x844. O 1000 a mais nas outras é a largura em que os formulários
    // apertavam (barra lateral e área útil estreita).
    {
      name: "onboarding-setores",
      path: "/configuracao",
      person: "ana",
      extraWidths: ONBOARDING_MID,
    },
    {
      name: "onboarding-turnos",
      path: "/configuracao?etapa=turnos",
      person: "ana",
      extraWidths: ONBOARDING_MID,
    },
    {
      // Abre na etapa Itens (Carga sem itens); "Continuar" cobra a pendência no rodapé e no stepper.
      name: "onboarding-itens-pendencia",
      path: "/configuracao",
      person: "ana",
      extraWidths: ONBOARDING_MID,
      steps: [
        {
          kind: "click",
          target: { role: "button", name: "Continuar", exact: true },
        },
        { kind: "waitFor", target: { text: "Carga ainda não tem itens." } },
      ],
    },
    {
      name: "onboarding-revisao",
      path: "/configuracao?etapa=revisao",
      person: "ana",
      extraWidths: ONBOARDING_MID,
    },
    {
      name: "onboarding-convites",
      path: "/configuracao?etapa=convites",
      person: "ana",
      extraWidths: ONBOARDING_MID,
    },
    {
      name: "onboarding-etapas-folha",
      path: "/configuracao?etapa=turnos",
      person: "ana",
      viewportOnly: true,
      steps: [
        {
          kind: "click",
          target: { role: "button", name: "Ver etapas da configuração" },
        },
        { kind: "waitFor", target: { css: '[role="dialog"]' } },
      ],
    },
    {
      name: "passagens",
      path: `/passagens?${SETOR}`,
      person: "ana",
      extraWidths: WITH_LIST,
    },
    {
      name: "passagens-operador",
      path: "/passagens",
      person: "carla",
      extraWidths: WITH_LIST,
    },
    {
      name: "nova-passagem",
      path: `/?${SETOR}`,
      person: "ana",
      extraWidths: WITH_LIST,
      steps: [
        { kind: "click", target: { role: "link", name: "Começar passagem" } },
        {
          kind: "waitFor",
          target: { role: "heading", name: "Passagem de turno" },
        },
      ],
    },
    { name: "passagem-pendente", path: "/passagens/{pendente}", person: "ana" },
    {
      name: "passagem-corrigida",
      path: "/passagens/{corrigida}",
      person: "ana",
    },
    {
      name: "passagem-operador",
      path: "/passagens/{corrigida}",
      person: "carla",
    },
    {
      name: "solicitacoes-quadro",
      path: `/solicitacoes?${SETOR}&visao=quadro`,
      person: "ana",
      extraWidths: WITH_LIST,
    },
    {
      name: "solicitacoes-lista",
      path: `/solicitacoes?${SETOR}&visao=lista`,
      person: "ana",
      extraWidths: WITH_LIST,
    },
    {
      name: "solicitacoes-tabela",
      path: `/solicitacoes?${SETOR}&visao=tabela`,
      person: "ana",
      extraWidths: WITH_LIST,
    },
    {
      name: "solicitacoes-operador",
      path: "/solicitacoes",
      person: "carla",
      extraWidths: WITH_LIST,
    },
    {
      // O detalhe rápido abre num Sheet pela navegação no cliente: a captura é só a janela.
      name: "solicitacao-sheet",
      path: `/solicitacoes?${SETOR}&visao=lista`,
      person: "ana",
      viewportOnly: true,
      steps: [
        { kind: "click", target: { css: 'a[href^="/solicitacoes/"]' } },
        { kind: "waitFor", target: { css: '[role="dialog"]' } },
      ],
    },
    {
      name: "solicitacao-pagina",
      path: "/solicitacoes/{solicitacao}",
      person: "carla",
    },
    {
      name: "dashboard",
      path: `/dashboard?${SETOR}`,
      person: "ana",
      extraWidths: WITH_LIST,
    },
    { name: "dashboard-operador", path: "/dashboard", person: "carla" },
    { name: "conta", path: "/conta", person: "ana" },
    { name: "conta-operador", path: "/conta", person: "carla" },
    { name: "admin", path: "/admin", person: "ana" },
    {
      name: "admin-setores",
      path: "/admin/setores",
      person: "ana",
      extraWidths: WITH_LIST,
    },
    {
      name: "admin-turnos",
      path: `/admin/turnos?${SETOR}`,
      person: "ana",
      extraWidths: WITH_LIST,
    },
    {
      name: "admin-itens",
      path: `/admin/itens?${SETOR}`,
      person: "ana",
      extraWidths: WITH_LIST,
    },
    {
      name: "admin-destinos",
      path: "/admin/destinos",
      person: "ana",
      extraWidths: WITH_LIST,
    },
    {
      name: "admin-equipe",
      path: "/admin/equipe",
      person: "ana",
      extraWidths: WITH_LIST,
    },
  ],
};

export default legibilidade;
