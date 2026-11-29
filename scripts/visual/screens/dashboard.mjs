// Configuração da tela Dashboard (handoff #6): pares do protótipo com números inventados.
const VISUAL_NOW = "2026-11-27T21:00:00.000Z";

function state(theme, person, proto) {
  return {
    seed: `dashboard:${proto}`,
    person,
    theme: /** @type {"dark" | "light"} */ (theme),
    path: "/dashboard?setor={setor}",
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
const dashboard = {
  name: "dashboard",
  ready: "main",
  masks: `(${masks})()`,
  states: {
    "dados-admin-escuro": state("dark", "ana", "dados-admin-escuro"),
    "dados-admin-claro": state("light", "ana", "dados-admin-claro"),
    "dados-colega-escuro": state("dark", "diego", "dados-colega-escuro"),
    "vazio-admin-escuro": state("dark", "ana", "vazio-admin-escuro"),
  },
};

export default dashboard;
