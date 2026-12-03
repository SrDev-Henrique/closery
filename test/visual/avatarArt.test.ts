import { describe, expect, it } from "vitest";

import { avatarArtSvg } from "@/lib/avatar";
import { avatarSvgFromCombo } from "@/lib/avatarRender";
import { AVATAR_ART_SEEDS } from "@/lib/avatarUrl";
import {
  visualAvatarUri,
  visualPersonAvatarUri,
} from "../../scripts/visual/seed/avatarArt";
import {
  personCombo,
  VISUAL_PERSON_KEYS,
} from "../../scripts/visual/seed/profiles";

// A arte dos vazios nas cópias do protótipo é a do app: mesma semente, mesmo data URI. Se o
// src/lib/avatar.ts mudar de fundo ou de estilo, este teste reprova. O avatar das pessoas não é
// desenhado pela semente: é a combinação que a pessoa montou (src/lib/avatarRender.ts), e o mundo
// visual dá a cada uma a de seed/profiles.ts (`visualPersonAvatarUri`).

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

describe("visualPersonAvatarUri", () => {
  it.each(
    VISUAL_PERSON_KEYS,
  )("%s: é o SVG que a rota do app desenha para a combinação dela, como data URI", (key) => {
    expect(visualPersonAvatarUri(key)).toBe(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(avatarSvgFromCombo(personCombo(key)))}`,
    );
  });

  it("cada pessoa tem o próprio desenho", () => {
    const uris = VISUAL_PERSON_KEYS.map((key) => visualPersonAvatarUri(key));
    expect(new Set(uris).size).toBe(VISUAL_PERSON_KEYS.length);
  });

  it("a arte fixa dos vazios segue a mesma: nenhuma semente de arte vira o desenho de uma pessoa", () => {
    const people = new Set(
      VISUAL_PERSON_KEYS.map((k) => visualPersonAvatarUri(k)),
    );
    for (const seed of AVATAR_ART_SEEDS) {
      expect(people.has(visualAvatarUri(seed)), seed).toBe(false);
    }
  });
});
