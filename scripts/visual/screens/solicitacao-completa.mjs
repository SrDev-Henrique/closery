// Configuração da tela Solicitação completa (handoff #5): pares do protótipo com textos inventados.
const VISUAL_NOW = "2026-11-27T21:00:00.000Z";

function state(theme, proto, situation) {
  return {
    seed: `solicitacao-completa:${situation}`,
    person: "ana",
    theme: /** @type {"dark" | "light"} */ (theme),
    path: "/solicitacoes/{request}",
    proto,
    now: VISUAL_NOW,
  };
}

function masks() {
  const out = [];
  const add = (el) => {
    const r = el?.getBoundingClientRect();
    if (r && r.width > 0 && r.height > 0)
      out.push([r.x, r.y, r.width, r.height].map(Math.round));
  };
  document.querySelectorAll('aside, [data-slot="sidebar"], img').forEach(add);
  out.push([0, 0, document.documentElement.clientWidth, 76]);
  return out;
}

/** @type {import("../screen.mjs").ScreenConfig} */
const solicitacaoCompleta = {
  name: "solicitacao-completa",
  ready: "main",
  masks: `(${masks})()`,
  states: {
    "separacao-escuro": state("dark", "separacao-escuro", "separacao"),
    "parada-escuro": state("dark", "parada-escuro", "parada"),
    "entregue-escuro": state("dark", "entregue-escuro", "entregue"),
    "cancelada-escuro": state("dark", "cancelada-escuro", "cancelada"),
  },
};

export default solicitacaoCompleta;
