// Configuração da tela Passagens (spec §5.5): pares do protótipo com pessoas e textos inventados.
// Os nomes ficam no mapa de trocas, fora do git; aqui só o slug do estado da semente visual.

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

// O protótipo controla a quantidade de linhas por props. No app isso é período + setor:
// 2 dias no ULD dão 6 linhas; um intervalo anterior à criação dos turnos dá zero.
const POUCAS =
  "/passagens?periodo=intervalo&de=2026-11-20&ate=2026-11-21&setor={setor}";
const VAZIO =
  "/passagens?periodo=intervalo&de=2026-01-01&ate=2026-01-02&setor={setor}";

/** @type {import("../screen.mjs").ScreenConfig} */
const passagens = {
  name: "passagens",
  ready: "main",
  states: {
    "varias-admin-escuro": state("dark", "ana", "varias-admin-escuro"),
    "varias-admin-claro": state("light", "ana", "varias-admin-claro"),
    "varias-operador-escuro": state("dark", "bruno", "varias-operador-escuro"),
    "varias-operador-claro": state("light", "bruno", "varias-operador-claro"),
    "poucas-admin-escuro": state("dark", "ana", "poucas-admin-escuro", POUCAS),
    "poucas-admin-claro": state("light", "ana", "poucas-admin-claro", POUCAS),
    "poucas-operador-escuro": state(
      "dark",
      "bruno",
      "poucas-operador-escuro",
      POUCAS,
    ),
    "poucas-operador-claro": state(
      "light",
      "bruno",
      "poucas-operador-claro",
      POUCAS,
    ),
    "vazio-admin-escuro": state("dark", "ana", "vazio-admin-escuro", VAZIO),
    "vazio-admin-claro": state("light", "ana", "vazio-admin-claro", VAZIO),
    "vazio-operador-escuro": state(
      "dark",
      "bruno",
      "vazio-operador-escuro",
      VAZIO,
    ),
    "vazio-operador-claro": state(
      "light",
      "bruno",
      "vazio-operador-claro",
      VAZIO,
    ),
    // Estados de interação que as screenshots desenham: só para medir (Etapa 0.6).
    "paginas-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro"),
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
      ...state("dark", "ana", "varias-admin-escuro"),
      sizes: [390],
      viewportOnly: true,
      steps: {
        proto: [
          { kind: "click", target: { role: "button", name: "Filtros" } },
          { kind: "wait", ms: 500 },
        ],
      },
    },
  },
};

export default passagens;
