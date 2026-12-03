// O catálogo do avatar que a pessoa monta (Configurar perfil e Conta). Módulo puro, sem I/O e sem
// `server-only`: o servidor valida com ele e o editor (client) desenha as abas e os bloqueios.
// A arte vem do estilo `notionists` do DiceBear (src/lib/avatarRender.ts): aqui só ficam as
// escolhas, como números. `1..count` é a variante do estilo; `0` é "sem" (só barba e óculos).

export type AvatarPartKey =
  | "hair"
  | "eyes"
  | "brows"
  | "nose"
  | "lips"
  | "beard"
  | "glasses"
  | "body";

type AvatarPartDef = {
  key: AvatarPartKey;
  /** Rótulo da aba do editor. */
  label: string;
  /** Quantidade de variantes: os valores válidos são 1..count. */
  count: number;
  /** Aceita 0 = sem (barba e óculos). */
  optional: boolean;
};

// A ordem é a da chave canônica do rosto (`faceKey`) e a da migração 0006: mudar quebra os dados.
export const AVATAR_PARTS: readonly AvatarPartDef[] = [
  { key: "hair", label: "Cabelo", count: 30, optional: false },
  { key: "eyes", label: "Olhos", count: 5, optional: false },
  { key: "brows", label: "Sobrancelhas", count: 13, optional: false },
  { key: "nose", label: "Nariz", count: 20, optional: false },
  { key: "lips", label: "Boca", count: 30, optional: false },
  { key: "beard", label: "Barba", count: 12, optional: true },
  { key: "glasses", label: "Óculos", count: 11, optional: true },
  { key: "body", label: "Roupa", count: 25, optional: false },
];

// Os 16 fundos (hex minúsculo, sem `#`). Dados da arte, não tokens de interface; a migração 0006
// repete esta lista na ordem (migration0006.test.ts confere as duas).
export const AVATAR_BG_PALETTE = [
  "b6e3f4",
  "c0aede",
  "d1d4f9",
  "ffd5dc",
  "ffdfbf",
  "c7e9c0",
  "f6e3a1",
  "e8e4dc",
  "8ecae6",
  "b3a6e6",
  "f2a7c3",
  "f6b48f",
  "a7d49b",
  "9fd8cb",
  "e6ccb2",
  "cfd8dc",
] as const;

export type AvatarBackground = (typeof AVATAR_BG_PALETTE)[number];

/** As oito partes do rosto, uma variante cada (0 = sem barba/óculos). */
export type AvatarFace = Record<AvatarPartKey, number>;

/** O avatar inteiro: rosto + fundo. */
export type AvatarCombo = AvatarFace & { bg: AvatarBackground };

/** A combinação como está no banco: a chave do rosto e o fundo. */
export type StoredAvatar = { face: string; bg: string };

// Oito grupos de dois dígitos; o CHECK `user_avatar_face_format` do banco usa o mesmo formato.
const FACE_KEY_PATTERN = /^[0-9]{2}(-[0-9]{2}){7}$/;

/** Chave canônica do rosto: `11-03-08-02-20-00-00-06` (cabelo … roupa, `00` = sem). */
export function faceKey(face: AvatarFace): string {
  return AVATAR_PARTS.map(({ key }) => String(face[key]).padStart(2, "0")).join(
    "-",
  );
}

function isPartValue(part: AvatarPartDef, value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= (part.optional ? 0 : 1) &&
    value <= part.count
  );
}

export function isAvatarBackground(value: unknown): value is AvatarBackground {
  return (
    typeof value === "string" &&
    (AVATAR_BG_PALETTE as readonly string[]).includes(value)
  );
}

/** O rosto de uma chave, ou `null` se o formato ou algum valor estiver fora do catálogo. */
export function parseFaceKey(key: string): AvatarFace | null {
  if (!FACE_KEY_PATTERN.test(key)) return null;
  const [hair, eyes, brows, nose, lips, beard, glasses, body] = key
    .split("-")
    .map(Number);
  const face: AvatarFace = {
    hair,
    eyes,
    brows,
    nose,
    lips,
    beard,
    glasses,
    body,
  };
  return AVATAR_PARTS.every((part) => isPartValue(part, face[part.key]))
    ? face
    : null;
}

/** A combinação guardada (rosto + fundo) como `AvatarCombo`, ou `null` se algo não vale. */
export function comboFromStored(face: string, bg: string): AvatarCombo | null {
  const parsed = parseFaceKey(face);
  if (parsed === null || !isAvatarBackground(bg)) return null;
  return { ...parsed, bg };
}

/** Verdadeiro só para um objeto com todas as partes no catálogo e o fundo na paleta. */
export function isValidCombo(value: unknown): value is AvatarCombo {
  if (typeof value !== "object" || value === null) return false;
  const record: Record<string, unknown> = { ...value };
  return (
    AVATAR_PARTS.every((part) => isPartValue(part, record[part.key])) &&
    isAvatarBackground(record.bg)
  );
}

/**
 * Os dois avatares são o mesmo (as oito partes e o fundo)? `null` (sem avatar) só é igual a `null`. É o
 * que diz se o rascunho do editor mudou em relação ao avatar gravado.
 */
export function sameAvatar(
  a: AvatarCombo | null,
  b: AvatarCombo | null,
): boolean {
  if (a === null || b === null) return a === b;
  return faceKey(a) === faceKey(b) && a.bg === b.bg;
}

/** A combinação (rosto + fundo) já é de outra pessoa? */
export function isTaken(
  combo: AvatarCombo,
  taken: readonly StoredAvatar[],
): boolean {
  const key = faceKey(combo);
  return taken.some((other) => other.face === key && other.bg === combo.bg);
}

/** Os fundos que, com este rosto, já formam a combinação de outra pessoa (a aba Fundo bloqueia). */
export function blockedBackgrounds(
  face: AvatarFace,
  taken: readonly StoredAvatar[],
): AvatarBackground[] {
  const key = faceKey(face);
  const blocked = new Set(
    taken.filter((other) => other.face === key).map((other) => other.bg),
  );
  return AVATAR_BG_PALETTE.filter((bg) => blocked.has(bg));
}

// A combinação que o "Criar avatar" propõe primeiro (a do protótipo).
const SUGGESTED_COMBO: AvatarCombo = {
  hair: 11,
  eyes: 3,
  brows: 8,
  nose: 2,
  lips: 20,
  beard: 0,
  glasses: 0,
  body: 6,
  bg: "ffd5dc",
};

// Tentativas de sorteio antes de desistir de achar uma combinação livre. Cada rosto sorteado tem 16
// fundos; para falhar 50 vezes seguidas seriam necessárias 16 pessoas com o mesmo rosto em 50 rostos
// diferentes: na prática nunca acontece.
const RANDOM_ATTEMPTS = 50;

function pick(rng: () => number, size: number): number {
  return Math.min(size - 1, Math.floor(rng() * size));
}

function randomFace(rng: () => number): AvatarFace {
  // Barba e óculos: metade das vezes "sem", como no protótipo.
  const [hair, eyes, brows, nose, lips, beard, glasses, body] =
    AVATAR_PARTS.map((part) =>
      part.optional && rng() < 0.5 ? 0 : 1 + pick(rng, part.count),
    );
  return { hair, eyes, brows, nose, lips, beard, glasses, body };
}

/**
 * Sorteia uma combinação que ninguém usa ("Aleatório"). `rng` devolve um número em [0, 1) e é
 * injetado para o teste (no navegador, `Math.random`). O fundo sai só entre os livres para o rosto
 * sorteado. Depois de muitas tentativas sem achar livre devolve a última (o servidor valida de
 * novo e o editor mostra "EM USO"); não lança.
 */
export function randomCombo(
  rng: () => number,
  taken: readonly StoredAvatar[],
): AvatarCombo {
  let last: AvatarCombo = { ...SUGGESTED_COMBO };
  for (let attempt = 0; attempt < RANDOM_ATTEMPTS; attempt++) {
    const face = randomFace(rng);
    const blocked = new Set(blockedBackgrounds(face, taken));
    const free = AVATAR_BG_PALETTE.filter((bg) => !blocked.has(bg));
    const bg =
      free[pick(rng, Math.max(free.length, 1))] ?? AVATAR_BG_PALETTE[0];
    last = { ...face, bg };
    if (free.length > 0) return last;
  }
  return last;
}

/** A combinação com que o editor abre: a sugerida, ou uma sorteada se ela já for de alguém. */
export function startingCombo(
  rng: () => number,
  taken: readonly StoredAvatar[],
): AvatarCombo {
  return isTaken(SUGGESTED_COMBO, taken)
    ? randomCombo(rng, taken)
    : { ...SUGGESTED_COMBO };
}
