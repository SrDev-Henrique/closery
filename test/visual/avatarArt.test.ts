import { describe, expect, it } from "vitest";

import { avatarArtSvg } from "@/lib/avatar";
import { AVATAR_ART_SEEDS } from "@/lib/avatarUrl";
import { visualAvatarUri } from "../../scripts/visual/seed/avatarArt";

// A arte dos vazios nas cópias do protótipo é a do app: mesma semente, mesmo data URI. Se o
// src/lib/avatar.ts mudar de fundo ou de estilo, este teste reprova. O avatar das pessoas deixou de
// ser desenhado pela semente (agora é a combinação que a pessoa montou, src/lib/avatarRender.ts): o
// que este script desenha para uma pessoa é só um avatar de teste, e o alinhamento com as combinações
// do mundo visual fica com o seed visual (PR A, fase A3).

describe("visualAvatarUri", () => {
  it.each(
    AVATAR_ART_SEEDS,
  )("dá a mesma arte do app para a semente de arte %s", (seed) => {
    expect(visualAvatarUri(seed)).toBe(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(avatarArtSvg(seed))}`,
    );
  });

  it("sementes diferentes dão artes diferentes", () => {
    expect(visualAvatarUri("um")).not.toBe(visualAvatarUri("dois"));
  });

  it("é um data URI de SVG", () => {
    expect(visualAvatarUri("abc")).toMatch(/^data:image\/svg\+xml/);
  });

  it("semente vazia ou só de espaços lança, como no app", () => {
    expect(() => visualAvatarUri("")).toThrow("a semente não pode ser vazia");
    expect(() => visualAvatarUri("   ")).toThrow(
      "a semente não pode ser vazia",
    );
  });
});
