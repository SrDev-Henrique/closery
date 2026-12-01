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

// O protótipo controla a quantidade de linhas por props. No app isso é o `created_at` dos turnos
// no seed: 7+6+6 pares no estado cheio, 2×3 no curto, nenhum no vazio.
const SCOPED = "/passagens?setor={setor}";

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
      steps: {
        app: [
          {
            kind: "click",
            target: { role: "button", name: "Filtros", exact: true },
          },
          { kind: "wait", ms: 500 },
        ],
        proto: [
          {
            kind: "click",
            target: { role: "button", name: "Filtros", exact: true },
          },
          { kind: "wait", ms: 500 },
        ],
      },
    },
  },
};

export default passagens;
