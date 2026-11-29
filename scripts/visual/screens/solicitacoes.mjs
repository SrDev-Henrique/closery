// Configuração da tela Solicitações (handoff #4): pares do protótipo com pessoas e textos inventados.
const VISUAL_NOW = "2026-11-27T21:00:00.000Z";

function state(theme, person, proto) {
  return {
    seed: `solicitacoes:${proto.includes("poucas") ? "quadro-poucas" : proto.includes("vazio") ? "quadro-vazio" : "quadro-varias"}`,
    person,
    theme: /** @type {"dark" | "light"} */ (theme),
    path: "/solicitacoes",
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
const solicitacoes = {
  name: "solicitacoes",
  ready: "main",
  masks: `(${masks})()`,
  states: {
    "quadro-admin-escuro": state("dark", "ana", "quadro-admin-escuro"),
    "quadro-admin-claro": state("light", "ana", "quadro-admin-claro"),
    "quadro-poucas-escuro": state("dark", "ana", "quadro-poucas-escuro"),
    "quadro-vazio-escuro": state("dark", "ana", "quadro-vazio-escuro"),
  },
};

export default solicitacoes;
