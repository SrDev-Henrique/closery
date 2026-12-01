// Configuração da tela Passagens (spec §5.5): pares do protótipo com pessoas e textos inventados.
// Os nomes ficam no mapa de trocas, fora do git; aqui só o slug do estado da semente visual.

// O protótipo congela TODAY em 27/11/2026 (`new Date(2026, 10, 27)`): o instante do app e do seed vem do
// relógio visual (`clock.json`, `bun run visual:app`), que parte de 27/11/2026 e corre; a data não mora aqui.

/**
 * @param {string} theme
 * @param {"ana" | "bruno"} person
 * @param {string} proto
 * @param {string} [path]
 * @returns {import("../screen.mjs").StateConfig}
 */
function state(theme, person, proto, path = "/passagens") {
  return {
    seed: `passagens:${proto}`,
    person,
    theme: /** @type {"dark" | "light"} */ (theme),
    path,
    proto,
  };
}

// O protótipo gera 30 dias (88 linhas em 5 páginas) e o período escolhido corta os primeiros dias:
// 7 dias = 19 linhas, Intervalo de 01/11 a 27/11 = 79. O seed faz o mesmo (`created_at` dos turnos no
// primeiro dia da janela, passagens e linhas de item do gerador do protótipo, nos quatro setores).
// As datas do protótipo são fixas (value no HTML, sem reação ao fill): ele mostra 01/11/2026 e 27/11/2026.
// O app preenche as mesmas duas datas (os dois lados clicam, então não cabe `equivalence`).
const APP_DATES = [
  {
    kind: "fill",
    target: { css: "input[type=date]:visible >> nth=0" },
    value: "2026-11-01",
  },
  { kind: "wait", ms: 900 },
  {
    kind: "fill",
    target: { css: "input[type=date]:visible >> nth=1" },
    value: "2026-11-27",
  },
  { kind: "wait", ms: 1200 },
];

const SCOPED = "/passagens?setor={setor}";

/** Os mesmos passos nos dois lados, menos o preenchimento das datas (só o app) */
function bothSkipFill(steps) {
  return { app: steps, proto: steps.filter((step) => step.kind !== "fill") };
}

/** Os mesmos passos nos dois lados (os nomes acessíveis coincidem neste estado). */
function both(steps) {
  return { app: steps, proto: steps };
}

/** Pela folha do celular: abre, escolhe "30 dias" e fecha (no desktop o período fica na barra). */
function open30Days() {
  return [
    { kind: "click", target: { role: "button", name: "Filtros", exact: true } },
    { kind: "wait", ms: 800 },
    { kind: "click", target: { role: "radio", name: "30 dias", exact: true } },
    { kind: "wait", ms: 1500 },
    { kind: "click", target: { role: "button", name: "Fechar filtros" } },
    { kind: "wait", ms: 900 },
  ];
}

// Simulação de medida (nunca correção): leva só no app os alvos de 44px do celular de volta aos 40px do
// protótipo (ações da linha, seletor de setor, chips da folha, setas da paginação). É a simulação do desvio
// PF-E9/T7 da spec §2.4: o app real fica com 44. Serve para separar, nos pares de 390, o deslocamento de
// 4px por alvo do que sobra de verdade. Só vale abaixo de 768px (o `max-md` do Tailwind). O fechar da
// folha fica fora: o alvo de 44 envolve um disco visível de 40, que já é o do protótipo.
const MOBILE_40 = String.raw`@media (max-width: 767.98px) {
  main .max-md\:h-11 { height: 40px !important; }
  main .max-md\:-my-0\.5 { margin-block: 0 !important; }
  main .max-md\:size-11 { width: 40px !important; height: 40px !important; }
  [role="radiogroup"] [role="radio"].h-11.min-w-11 { height: 40px !important; min-width: 40px !important; }
}`;

// O shell e as artes de avatar vêm do Início/PR B e já têm pares próprios; aqui só o conteúdo
// do handoff de Passagens entra na comparação. As máscaras usam os mesmos seletores nos dois lados.
function masks() {
  const out = [];
  const add = (el) => {
    const r = el?.getBoundingClientRect();
    if (r && r.width > 0 && r.height > 0)
      out.push([r.x, r.y, r.width, r.height].map(Math.round));
  };
  document.querySelectorAll('aside, [data-slot="sidebar"], img').forEach(add);
  // O cabeçalho do shell (logo, menu e switch de tema) pertence ao handoff do Início.
  out.push([0, 0, document.documentElement.clientWidth, 76]);
  return out;
}

/** @type {import("../screen.mjs").ScreenConfig} */
const passagens = {
  name: "passagens",
  ready: "main",
  masks: `(${masks})()`,
  states: {
    "varias-admin-escuro": state("dark", "ana", "varias-admin-escuro", SCOPED),
    "varias-admin-claro": state("light", "ana", "varias-admin-claro", SCOPED),
    "varias-operador-escuro": state(
      "dark",
      "bruno",
      "varias-operador-escuro",
      SCOPED,
    ),
    "varias-operador-claro": state(
      "light",
      "bruno",
      "varias-operador-claro",
      SCOPED,
    ),
    "poucas-admin-escuro": state("dark", "ana", "poucas-admin-escuro", SCOPED),
    "poucas-admin-claro": state("light", "ana", "poucas-admin-claro", SCOPED),
    "poucas-operador-escuro": state(
      "dark",
      "bruno",
      "poucas-operador-escuro",
      SCOPED,
    ),
    "poucas-operador-claro": state(
      "light",
      "bruno",
      "poucas-operador-claro",
      SCOPED,
    ),
    "vazio-admin-escuro": state("dark", "ana", "vazio-admin-escuro", SCOPED),
    "vazio-admin-claro": state("light", "ana", "vazio-admin-claro", SCOPED),
    "vazio-operador-escuro": state(
      "dark",
      "bruno",
      "vazio-operador-escuro",
      SCOPED,
    ),
    "vazio-operador-claro": state(
      "light",
      "bruno",
      "vazio-operador-claro",
      SCOPED,
    ),
    // Estados de interação que as screenshots desenham: só para medir (Etapa 0.6).
    "paginas-admin-escuro": {
      // O protótipo clica em "30 dias"; o app abre direto com `periodo=30` na URL (o período é da URL).
      ...state("dark", "ana", "varias-admin-escuro", `${SCOPED}&periodo=30`),
      equivalence:
        "o app abre com periodo=30 na URL; o protótipo clica em 30 dias",
      // No celular o seletor "30 dias" fica dentro da folha de filtros, fora do viewport.
      sizes: [1440],
      steps: {
        proto: [
          {
            kind: "click",
            target: { role: "radio", name: "30 dias" },
          },
          { kind: "wait", ms: 500 },
        ],
      },
    },
    "filtros-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [390],
      viewportOnly: true,
      steps: both([
        {
          kind: "click",
          target: { role: "button", name: "Filtros", exact: true },
        },
        { kind: "wait", ms: 500 },
      ]),
    },
    // ---- Estados de interação (Etapa 0.6): as screenshots 03-09 e 15-18 do handoff. Só para medir. ----
    // (a) screenshot 06: o menu de Situação aberto.
    "situacao-aberta-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [1440],
      viewportOnly: true,
      steps: {
        app: [
          { kind: "click", target: { role: "combobox", name: "Situação" } },
          { kind: "wait", ms: 600 },
        ],
        proto: [
          { kind: "click", target: { role: "button", name: "Situação" } },
          { kind: "wait", ms: 600 },
        ],
      },
    },
    // (b) screenshot 07: Situação e Turno escolhidos pelos menus; pílulas invertidas e "Limpar filtros".
    "filtros-ativos-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [1440],
      viewportOnly: true,
      steps: {
        app: [
          { kind: "click", target: { role: "combobox", name: "Situação" } },
          {
            kind: "click",
            target: { role: "option", name: "Entregues", exact: true },
          },
          { kind: "wait", ms: 1200 },
          { kind: "click", target: { role: "combobox", name: "Turno" } },
          {
            kind: "click",
            target: { role: "option", name: "Turno 1", exact: true },
          },
          { kind: "wait", ms: 1200 },
        ],
        proto: [
          { kind: "click", target: { role: "button", name: "Situação" } },
          {
            kind: "click",
            target: { role: "option", name: "Entregues", exact: true },
          },
          { kind: "wait", ms: 600 },
          { kind: "click", target: { role: "button", name: "Turno" } },
          {
            kind: "click",
            target: { role: "option", name: "Turno 1", exact: true },
          },
          { kind: "wait", ms: 600 },
        ],
      },
    },
    // (c) screenshot 08: Intervalo com as duas datas, tema claro.
    "intervalo-admin-claro": {
      ...state("light", "ana", "varias-admin-claro", SCOPED),
      sizes: [1440],
      viewportOnly: true,
      steps: bothSkipFill([
        { kind: "click", target: { role: "radio", name: "Intervalo" } },
        { kind: "wait", ms: 800 },
        ...APP_DATES,
      ]),
    },
    // (d) screenshot 04: paginação na página 3. Os dois lados clicam em "30 dias" e depois na página 3.
    "pagina3-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [1440],
      steps: {
        app: [
          { kind: "click", target: { role: "radio", name: "Últimos 30 dias" } },
          { kind: "wait", ms: 1200 },
          {
            kind: "click",
            target: { role: "link", name: "Página 3", exact: true },
          },
          { kind: "wait", ms: 1200 },
        ],
        proto: [
          { kind: "click", target: { role: "radio", name: "Últimos 30 dias" } },
          { kind: "wait", ms: 800 },
          { kind: "click", target: { role: "button", name: "3", exact: true } },
          { kind: "wait", ms: 1200 },
        ],
      },
    },
    // (e) screenshot 15: paginação compacta no celular (página 1 do período de 30 dias, pela folha).
    "paginacao-celular-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [390],
      steps: both(open30Days()),
    },
    // (e2) a mesma, na página 3 pelo botão de seta (link "Próxima" no app, botão "Próxima página" no protótipo).
    "paginacao-celular-p3-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [390],
      steps: {
        app: [
          ...open30Days(),
          { kind: "click", target: { role: "link", name: "Próxima" } },
          { kind: "wait", ms: 1200 },
          { kind: "click", target: { role: "link", name: "Próxima" } },
          { kind: "wait", ms: 1200 },
        ],
        proto: [
          ...open30Days(),
          { kind: "click", target: { role: "button", name: "Próxima página" } },
          { kind: "wait", ms: 1000 },
          { kind: "click", target: { role: "button", name: "Próxima página" } },
          { kind: "wait", ms: 1000 },
        ],
      },
    },
    // (f) screenshot 17: a folha aberta com Intervalo, Turno, Situação e Item escolhidos, tema claro.
    "folha-ativa-admin-claro": {
      ...state("light", "ana", "varias-admin-claro", SCOPED),
      sizes: [390],
      viewportOnly: true,
      steps: bothSkipFill([
        {
          kind: "click",
          target: { role: "button", name: "Filtros", exact: true },
        },
        { kind: "wait", ms: 800 },
        {
          kind: "click",
          target: { role: "radio", name: "Intervalo", exact: true },
        },
        { kind: "wait", ms: 800 },
        ...APP_DATES,
        {
          kind: "click",
          target: { role: "radio", name: "Turno 1", exact: true },
        },
        { kind: "wait", ms: 900 },
        {
          kind: "click",
          target: { role: "radio", name: "Entregues", exact: true },
        },
        { kind: "wait", ms: 900 },
        {
          kind: "click",
          target: { role: "radio", name: "Stretch (unidade)", exact: true },
        },
        { kind: "wait", ms: 1200 },
      ]),
    },
    // (g) screenshot 18: o badge de filtros ativos no botão, com a folha fechada.
    "badge-filtros-admin-claro": {
      ...state("light", "ana", "varias-admin-claro", SCOPED),
      sizes: [390],
      viewportOnly: true,
      steps: both([
        {
          kind: "click",
          target: { role: "button", name: "Filtros", exact: true },
        },
        { kind: "wait", ms: 800 },
        {
          kind: "click",
          target: { role: "radio", name: "Turno 1", exact: true },
        },
        { kind: "wait", ms: 900 },
        {
          kind: "click",
          target: { role: "radio", name: "Entregues", exact: true },
        },
        { kind: "wait", ms: 1200 },
        { kind: "click", target: { role: "button", name: "Fechar filtros" } },
        { kind: "wait", ms: 900 },
      ]),
    },
    // (h) screenshot 09: "Todos os setores", com o chip de setor nas linhas. O seed tem linhas nos quatro
    // setores; o protótipo ordena as de um mesmo turno por setor em ordem alfabética (cópia reordenada, PF-D1).
    "todos-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [1440],
      steps: {
        app: [
          {
            kind: "click",
            target: { role: "radio", name: "Todos os setores", exact: true },
          },
          { kind: "wait", ms: 1500 },
        ],
        proto: [
          {
            kind: "click",
            target: { role: "radio", name: "Todos", exact: true },
          },
          { kind: "wait", ms: 800 },
        ],
      },
    },
    // (b2) valor longo na pílula de Item (largura e reticências do texto).
    "item-longo-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [1440],
      viewportOnly: true,
      steps: {
        app: [
          { kind: "click", target: { role: "combobox", name: "Item" } },
          {
            kind: "click",
            target: {
              role: "option",
              name: "Rede de proteção (unidade)",
              exact: true,
            },
          },
          { kind: "wait", ms: 1200 },
        ],
        proto: [
          { kind: "click", target: { role: "button", name: "Item" } },
          {
            kind: "click",
            target: {
              role: "option",
              name: "Rede de proteção (unidade)",
              exact: true,
            },
          },
          { kind: "wait", ms: 600 },
        ],
      },
    },
    // (i) o corte do layout é 860: a 820 vale o desenho de celular com a barra de desktop? Mede os dois temas.
    "varias-admin-820-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [820],
    },
    "varias-admin-820-claro": {
      ...state("light", "ana", "varias-admin-claro", SCOPED),
      sizes: [820],
    },
    // (j) a sidebar recolhida: o conteúdo ocupa a largura toda, o `h1` e as colunas mudam de corte de área útil.
    "sidebar-recolhida-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [1440],
      steps: {
        app: [
          { kind: "click", target: { role: "button", name: "Alternar menu" } },
          { kind: "wait", ms: 900 },
        ],
        proto: [
          {
            kind: "click",
            target: { role: "button", name: "Alternar barra lateral" },
          },
          { kind: "wait", ms: 900 },
        ],
      },
    },
  },
};

// Os estados que incluem o celular (390; o padrão de `sizes` inclui) levam a simulação. Com
// VISUAL_REAL_44=1 ela some e o par mede o app como ele é (44px). A simulação mora no `css` do estado.
if (process.env.VISUAL_REAL_44 !== "1") {
  for (const config of Object.values(passagens.states)) {
    if ((config.sizes ?? [1440, 390]).includes(390)) config.css = MOBILE_40;
  }
}

export default passagens;
