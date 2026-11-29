// Configuração da tela Passagem de turno (handoff #3): pares do protótipo com pessoas e textos
// inventados. O nome do arquivo é o nome da tela; os protótipos ficam em
// .git/sdd/visual-passagem-de-turno/proto/ (fora do git).
const VISUAL_NOW = "2026-11-27T21:00:00.000Z";

function state(theme, person, proto) {
  return {
    seed: `passagem-de-turno:preenchendo`,
    person,
    theme: /** @type {"dark" | "light"} */ (theme),
    path: "/passagens/nova?setor={setor}",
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
const passagemDeTurno = {
  name: "passagem-de-turno",
  ready: "main",
  masks: `(${masks})()`,
  states: {
    "preenchendo-admin-escuro": state(
      "dark",
      "ana",
      "preenchendo-admin-escuro",
    ),
    "preenchendo-admin-claro": state("light", "ana", "preenchendo-admin-claro"),
    "preenchendo-colega-escuro": state(
      "dark",
      "diego",
      "preenchendo-colega-escuro",
    ),
    "preenchendo-colega-claro": state(
      "light",
      "diego",
      "preenchendo-colega-claro",
    ),
  },
};

export default passagemDeTurno;
