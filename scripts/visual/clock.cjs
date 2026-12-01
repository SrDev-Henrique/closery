// Relógio do app visual (porta 3202). O tempo CORRE a partir do instante visual (VISUAL_NOW), nunca
// fica congelado: congelar travaria o limite de tentativas do Better Auth e o cache.
//   deslocamento = instante visual - âncora (ms reais em que o app visual subiu)
// O app sobe com `bun run visual:app`, que carrega este arquivo por `NODE_OPTIONS=--require`; as páginas
// que as ferramentas abrem recebem o mesmo deslocamento por `browserShim` (context.addInitScript).
// CommonJS porque o --require do Node não carrega ESM de forma síncrona. O app de produção nunca o
// carrega e nunca lê VISUAL_NOW.

/**
 * @param {string} visualNowIso
 * @param {number} anchorMs
 * @returns {number}
 */
function clockOffset(visualNowIso, anchorMs) {
  const target = Date.parse(visualNowIso);
  if (!Number.isFinite(target)) {
    throw new Error("VISUAL_NOW precisa ser um ISO válido");
  }
  if (typeof anchorMs !== "number" || !Number.isFinite(anchorMs)) {
    throw new Error("VISUAL_CLOCK_ANCHOR precisa ser um número de ms");
  }
  return target - anchorMs;
}

// Autocontida de propósito: o `toString()` dela vai como texto para a página (browserShim).
// Date(…) com argumentos, Date.parse, Date.UTC e instanceof continuam os do Date real; subclasses
// funcionam (Reflect.construct com new.target).
/**
 * @param {DateConstructor} RealDate
 * @param {number} offsetMs
 * @returns {DateConstructor}
 */
function shiftedDate(RealDate, offsetMs) {
  function ShiftedDate(...args) {
    if (!new.target) return new RealDate(RealDate.now() + offsetMs).toString();
    return Reflect.construct(
      RealDate,
      args.length === 0 ? [RealDate.now() + offsetMs] : args,
      new.target,
    );
  }
  ShiftedDate.prototype = RealDate.prototype;
  ShiftedDate.now = () => RealDate.now() + offsetMs;
  ShiftedDate.parse = RealDate.parse;
  ShiftedDate.UTC = RealDate.UTC;
  return /** @type {DateConstructor} */ (/** @type {unknown} */ (ShiftedDate));
}

/**
 * O texto de um script autocontido que desloca o `Date` da página (para `context.addInitScript`).
 * @param {number} offsetMs
 * @returns {string}
 */
function browserShim(offsetMs) {
  if (typeof offsetMs !== "number" || !Number.isFinite(offsetMs)) {
    throw new Error("deslocamento precisa ser um número de ms");
  }
  return `(function (g) { g.Date = (${shiftedDate.toString()})(g.Date, ${offsetMs}); })(globalThis);`;
}

/** Instala o deslocamento no Date do processo quando o ambiente pede (carga por --require). */
function install(env) {
  const now = env.VISUAL_NOW;
  const anchor = env.VISUAL_CLOCK_ANCHOR;
  if (!now || !anchor) return;
  const offset = clockOffset(now, Number(anchor));
  globalThis.Date = shiftedDate(globalThis.Date, offset);
}

module.exports = { clockOffset, shiftedDate, browserShim, install };

// Só o --require instala; um `require` comum (os testes, o clockFile.mjs) não toca no Date.
if (
  process.env.VISUAL_CLOCK_INSTALL === "1" &&
  process.env.VISUAL_NOW &&
  process.env.VISUAL_CLOCK_ANCHOR
) {
  install(process.env);
}
