// Configuração da tela Passagens (spec §5.5): pares do protótipo com pessoas e textos inventados.
// Os nomes ficam no mapa de trocas, fora do git; aqui só o slug do estado da semente visual.

/**
 * @param {string} theme
 * @param {"ana" | "bruno"} person
 * @param {string} proto
 * @returns {import("../screen.mjs").StateConfig}
 */
function state(theme, person, proto) {
  return {
    seed: `passagens:${proto}`,
    person,
    theme: /** @type {"dark" | "light"} */ (theme),
    path: "/passagens",
    proto,
  };
}

/** @type {import("../screen.mjs").ScreenConfig} */
const passagens = {
  name: "passagens",
  ready: "main",
  states: {
    "varias-admin-escuro": state("dark", "ana", "varias-admin-escuro"),
    "varias-admin-claro": state("light", "ana", "varias-admin-claro"),
    "varias-operador-escuro": state("dark", "bruno", "varias-operador-escuro"),
    "varias-operador-claro": state("light", "bruno", "varias-operador-claro"),
    "poucas-admin-escuro": state("dark", "ana", "poucas-admin-escuro"),
    "poucas-admin-claro": state("light", "ana", "poucas-admin-claro"),
    "poucas-operador-escuro": state("dark", "bruno", "poucas-operador-escuro"),
    "poucas-operador-claro": state("light", "bruno", "poucas-operador-claro"),
    "vazio-admin-escuro": state("dark", "ana", "vazio-admin-escuro"),
    "vazio-admin-claro": state("light", "ana", "vazio-admin-claro"),
    "vazio-operador-escuro": state("dark", "bruno", "vazio-operador-escuro"),
    "vazio-operador-claro": state("light", "bruno", "vazio-operador-claro"),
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
