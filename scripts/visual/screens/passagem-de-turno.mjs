// Configuração da tela Passagem de turno (handoff #3, spec §10.2): os 15 pares do protótipo em dois temas, os estados de
// interação e o `resumo-nao-confirmada` (sem cópia). O nome do arquivo é o nome da tela; as cópias do protótipo ficam em
// .git/sdd/visual-passagem-de-turno/proto/ (fora do git), feitas com as pessoas e os textos de vocabulary.mjs. Cada
// seed de resumo ou de correção devolve o id da passagem no state.json, e o `{handover}` do caminho o usa.
import { VISUAL_ITEMS, VISUAL_TEXTS } from "../vocabulary.mjs";

const REDE = VISUAL_ITEMS.ULD?.[0] ?? "";
const CINTA = VISUAL_ITEMS.ULD?.[2] ?? "";

const NOVA = "/passagens/nova?setor={setor}";
const RESUMO = "/passagens/{handover}";
const CORRIGIR = "/passagens/{handover}?editar=1";
// PD-E15: a 1280 a barra fixa aparece no desktop e o rail do resumo desce.
const WITH_1280 = [1440, 390, 1280];
const THEMES = /** @type {const} */ ([
  ["escuro", "dark"],
  ["claro", "light"],
]);

/** [cópia do protótipo (base), semente, pessoa, caminho, larguras (omitidas = as padrão)]. */
const PAIRS = [
  ["preenchendo-admin", "preenchendo", "ana", NOVA, WITH_1280],
  ["preenchendo-colega", "preenchendo", "diego", NOVA],
  ["preenchendo-erro", "preenchendo", "ana", NOVA, WITH_1280],
  ["preenchendo-cheio", "preenchendo-cheio", "ana", NOVA, WITH_1280],
  ["sem-itens-admin", "sem-itens", "ana", NOVA],
  ["sem-itens-colega", "sem-itens", "diego", NOVA],
  ["sem-turnos-admin", "sem-turnos", "ana", NOVA],
  ["sem-turnos-colega", "sem-turnos", "diego", NOVA],
  ["resumo-aguardando", "resumo-aguardando", "ana", RESUMO, WITH_1280],
  ["resumo-voce-entregou", "resumo-voce-entregou", "diego", RESUMO],
  ["resumo-confirmada", "resumo-confirmada", "ana", RESUMO],
  ["resumo-corrigida", "resumo-corrigida", "ana", RESUMO, WITH_1280],
  ["resumo-inativo", "resumo-inativo", "ana", RESUMO],
  ["corrigir", "corrigir", "ana", CORRIGIR, WITH_1280],
  ["corrigir-motivo", "corrigir-motivo", "ana", CORRIGIR, WITH_1280],
];

// O protótipo abre já no estado de erro do salvamento (`salvamento: "Erro"`); no app o erro vem de uma falha de
// rede nas ações, provocada por um Aumentar seguido de um Diminuir (o valor volta a 3, como na cópia).
const ERRO = {
  steps: {
    app: [
      {
        kind: "failRequests",
        match: { method: "POST", header: "next-action" },
      },
      { kind: "click", target: { role: "button", name: `Aumentar ${REDE}` } },
      { kind: "click", target: { role: "button", name: `Diminuir ${REDE}` } },
      { kind: "wait", ms: 2000 },
    ],
  },
  equivalence:
    'a cópia preenchendo-erro já abre com `salvamento: "Erro"`; no app a falha de rede nas ações leva ao mesmo estado',
};

const states = {};
for (const [base, seed, person, path, sizes] of PAIRS) {
  for (const [suffix, theme] of THEMES) {
    states[`${base}-${suffix}`] = {
      seed: `passagem-de-turno:${seed}`,
      person,
      theme,
      path,
      ...(sizes ? { sizes } : {}),
      proto: `${base}-${suffix}`,
      ...(base === "preenchendo-erro" ? ERRO : {}),
    };
  }
}

// O resumo "Não confirmada" não tem cópia do protótipo (o README não o desenha, PD-E9): vai só ao app.
for (const [suffix, theme] of THEMES) {
  states[`resumo-nao-confirmada-${suffix}`] = {
    seed: "passagem-de-turno:resumo-nao-confirmada",
    person: "ana",
    theme,
    path: RESUMO,
    proto: null,
  };
}

const click = (target) => ({ kind: "click", target });
const both = (steps) => ({ app: steps, proto: steps });

// Estados de interação (spec §10.2): passos nos dois lados. Os rótulos da observação e dos botões são os do protótipo
// (PD-E18); o turno e a sidebar têm um nome em cada lado.
const INTERACTIONS = [
  {
    name: "observacao-editando",
    seed: "preenchendo-cheio",
    copy: "preenchendo-cheio",
    path: NOVA,
    steps: both([
      click({ role: "button", name: `Adicionar observação em ${CINTA}` }),
      {
        kind: "fill",
        target: {
          role: "textbox",
          name: `Observação de ${CINTA}`,
          exact: true,
        },
        value: VISUAL_TEXTS.history.note,
      },
    ]),
  },
  {
    name: "menu-turno",
    seed: "preenchendo",
    copy: "preenchendo-admin",
    path: NOVA,
    steps: {
      app: [
        click({ role: "combobox", name: "Turno" }),
        { kind: "waitFor", target: { css: '[role="listbox"]' } },
      ],
      proto: [
        click({ css: 'button[aria-haspopup="listbox"]' }),
        { kind: "waitFor", target: { css: '[role="listbox"]' } },
      ],
    },
  },
  {
    name: "motivo-alterado",
    seed: "corrigir-motivo",
    copy: "corrigir-motivo",
    path: CORRIGIR,
    steps: both([click({ role: "button", name: `Aumentar ${REDE}` })]),
  },
  {
    name: "motivo-erro",
    seed: "corrigir-motivo",
    copy: "corrigir-motivo",
    path: CORRIGIR,
    // "Registrar" casa "Registrar correção" (o rail, ≥ 1080) e "Registrar" (a barra, abaixo).
    steps: both([click({ role: "button", name: "Registrar" })]),
  },
  {
    name: "demais-itens",
    seed: "resumo-aguardando",
    copy: "resumo-aguardando",
    path: RESUMO,
    steps: both([click({ text: "Demais itens" })]),
  },
];

for (const { name, seed, copy, path, steps } of INTERACTIONS) {
  for (const [suffix, theme] of THEMES) {
    states[`${name}-${suffix}`] = {
      seed: `passagem-de-turno:${seed}`,
      person: "ana",
      theme,
      path,
      proto: `${copy}-${suffix}`,
      steps,
    };
  }
}

// A sidebar recolhida: o botão tem um nome em cada lado.
states["sidebar-recolhida-escuro"] = {
  seed: "passagem-de-turno:preenchendo-cheio",
  person: "ana",
  theme: "dark",
  path: NOVA,
  sizes: [1440],
  proto: "preenchendo-cheio-escuro",
  steps: {
    app: [click({ role: "button", name: "Alternar menu" })],
    proto: [click({ role: "button", name: "Alternar barra lateral" })],
  },
};

// Máscaras (nos dois lados, a união): a sidebar do shell, as imagens e o cabeçalho do shell (76px), e o
// "Salvo às…" que o protótipo deixa na barra do Corrigir com motivo (o app não tem autosave ali, PD-E14).
function masks() {
  const out = [];
  const add = (el) => {
    const r = el?.getBoundingClientRect();
    if (r && r.width > 0 && r.height > 0)
      out.push([r.x, r.y, r.width, r.height].map(Math.round));
  };
  // Só a sidebar do shell (no app, `[data-slot="sidebar"]`; no protótipo, o `aside` encostado na borda esquerda):
  // o rail da tela também é um `aside` e entra na comparação.
  document.querySelectorAll('[data-slot="sidebar"], img').forEach(add);
  document.querySelectorAll("aside").forEach((el) => {
    if (el.getBoundingClientRect().x < 8) add(el);
  });
  out.push([0, 0, document.documentElement.clientWidth, 76]);
  document.querySelectorAll("output").forEach((status) => {
    const registers = [
      ...(status.parentElement?.querySelectorAll("button") ?? []),
    ].some((button) => button.textContent.trim() === "Registrar");
    if (registers) add(status);
  });
  return out;
}

/** @type {import("../screen.mjs").ScreenConfig} */
const passagemDeTurno = {
  name: "passagem-de-turno",
  ready: "main",
  masks: `(${masks})()`,
  states,
};

// Simulação de medida (nunca correção): leva só no app os alvos de 44px do celular de volta à altura do desktop,
// que é a do protótipo (voltar do hero 36, "Adicionar observação" 32, "Tentar de novo" 40, o curto da barra 34,
// seletor de setor 40). É o desvio T7 da spec §2.4: o app real fica com 44. Serve para separar, nos pares de 390, o
// deslocamento dos alvos do que sobra de verdade. Só vale abaixo de 768px (o `max-md` do Tailwind). Com
// VISUAL_REAL_44=1 ela some e o par mede o app como ele é.
const MOBILE_DESKTOP_HEIGHTS = String.raw`@media (max-width: 767.98px) {
  main .h-8.max-md\:h-11 { height: 32px !important; }
  main .h-9.max-md\:h-11 { height: 36px !important; }
  main .h-10.max-md\:h-11 { height: 40px !important; }
  main .h-\[34px\].max-md\:h-11 { height: 34px !important; }
  main .max-md\:-my-0\.5.max-md\:h-11 { height: 40px !important; margin-block: 0 !important; }
}`;

if (process.env.VISUAL_REAL_44 !== "1") {
  for (const config of Object.values(passagemDeTurno.states)) {
    if ((config.sizes ?? [1440, 390]).includes(390))
      config.css = MOBILE_DESKTOP_HEIGHTS;
  }
}

export default passagemDeTurno;
