// A arte dos avatares para as cópias do protótipo (spec §5.3). Duas coisas, as duas iguais às do app:
// - a arte fixa dos vazios (`visualAvatarUri`): a mesma de src/lib/avatar.ts. O src/lib/avatar.ts é server-only e
//   não roda no bun, então o mesmo DiceBear é montado aqui; test/visual/avatarArt.test.ts prova que as duas dão o
//   mesmo data URI.
// - o avatar de cada pessoa do mundo (`visualPersonAvatarUri`): o desenho da combinação que ela montou
//   (src/lib/avatarRender.ts, o mesmo código da rota /api/avatar/v2), com a combinação do mundo base
//   (seed/profiles.ts), que o `resetVariable` grava no banco antes de cada estado.
import { Avatar, Style } from "@dicebear/core";
import notionists from "@dicebear/styles/notionists.json" with { type: "json" };

import { avatarDataUriFromCombo } from "@/lib/avatarRender";

import { personCombo, type VisualPersonKey } from "./profiles";

// Iguais a AVATAR_BACKGROUNDS de src/lib/avatar.ts (dados da arte, não tokens de interface).
const BACKGROUNDS = ["#b6e3f4", "#ffdfbf", "#ffd5dc", "#d1d4f9"] as const;

const style = new Style(notionists);

export function visualAvatarUri(seed: string): string {
  if (seed.trim() === "") {
    throw new Error("visualAvatarUri: a semente não pode ser vazia");
  }
  return new Avatar(style, {
    seed,
    backgroundColor: [...BACKGROUNDS],
  }).toDataUri();
}

/** O avatar da pessoa do mundo base, como data URI (o do app: as partes da combinação, não a semente). */
export function visualPersonAvatarUri(key: VisualPersonKey): string {
  return avatarDataUriFromCombo(personCombo(key));
}
