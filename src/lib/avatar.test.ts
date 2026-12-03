import { createHash } from "node:crypto";

import { describe, expect, it, vi } from "vitest";

import {
  AVATAR_BACKGROUNDS,
  avatarArtSvg,
  initialsSvg,
  isAvatarArtSeed,
} from "./avatar";
import { AVATAR_ART_SEEDS } from "./avatarUrl";

const sha256 = (text: string) =>
  createHash("sha256").update(text).digest("hex");

describe("avatarArtSvg (a arte fixa dos vazios)", () => {
  it("trava a saída: o SHA-256 de cada arte não muda (troca de versão do DiceBear que mude a arte falha aqui)", () => {
    // Os mesmos valores da arte antes do avatar montado pela pessoa: o desenho dos vazios não mudou.
    expect({
      "vazio-lilac": sha256(avatarArtSvg("vazio-lilac")),
      "vazio-itens": sha256(avatarArtSvg("vazio-itens")),
      "vazio-turnos": sha256(avatarArtSvg("vazio-turnos")),
    }).toEqual({
      "vazio-lilac":
        "714b3439d62ed4178deeb1b502ee602f7eb890b8f2cc202eada24b4a74959795",
      "vazio-itens":
        "670dc73f445f777d11178825643a14d5d700ad7809288edec0d314f7c106ff89",
      "vazio-turnos":
        "c493e8870b820f2df0b82f0650acd0bdea6bb2ff8dabb86a32ce688990c62ec4",
    });
  });

  it.each(AVATAR_ART_SEEDS)("devolve o SVG cru da arte %s", (seed) => {
    const svg = avatarArtSvg(seed);
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("</svg>");
  });

  it("é determinístico, mesmo sem o cache (instância nova do módulo)", async () => {
    const first = avatarArtSvg("vazio-itens");
    expect(avatarArtSvg("vazio-itens")).toBe(first);

    vi.resetModules();
    const otherModule = await import("./avatar");
    expect(otherModule.avatarArtSvg("vazio-itens")).toBe(first);
  });

  it("as três artes são diferentes entre si", () => {
    expect(new Set(AVATAR_ART_SEEDS.map(avatarArtSvg)).size).toBe(
      AVATAR_ART_SEEDS.length,
    );
  });

  it("semente que não é de arte lança erro (nunca desenha o id de alguém)", () => {
    // @ts-expect-error uma semente fora da lista nem compila: o teste prova o erro em tempo de execução.
    expect(() => avatarArtSvg("0e3a7b6c-1d2f-4a5b-8c9d-0123456789ab")).toThrow(
      "avatarArtSvg: semente de arte desconhecida",
    );
  });

  it("exporta os quatro fundos pastel da arte (a única exceção de cor crua do projeto)", () => {
    expect(AVATAR_BACKGROUNDS).toEqual([
      "#b6e3f4",
      "#ffdfbf",
      "#ffd5dc",
      "#d1d4f9",
    ]);
  });
});

describe("isAvatarArtSeed", () => {
  it.each(AVATAR_ART_SEEDS)("%s é semente de arte", (seed) => {
    expect(isAvatarArtSeed(seed)).toBe(true);
  });

  it.each([
    "",
    "vazio",
    "Vazio-Lilac",
    "vazio-lilac ",
    "0e3a7b6c-1d2f-4a5b-8c9d-0123456789ab",
  ])("%j não é", (seed) => {
    expect(isAvatarArtSeed(seed)).toBe(false);
  });
});

describe("initialsSvg (quem ainda não montou o avatar)", () => {
  function letters(svg: string): string {
    const match = svg.match(/<text[^>]*>([^<]*)<\/text>/);
    return match?.[1] ?? "";
  }

  it("é um SVG com as iniciais do nome", () => {
    const svg = initialsSvg("Carla Teste");
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("</svg>");
    expect(letters(svg)).toBe("CT");
  });

  it("nome de uma palavra só: uma letra", () => {
    expect(letters(initialsSvg("Ana"))).toBe("A");
  });

  it("só as duas primeiras palavras contam, em maiúsculas", () => {
    expect(letters(initialsSvg("maria da silva souza"))).toBe("MD");
  });

  it("espaços sobrando e acentos não atrapalham", () => {
    expect(letters(initialsSvg("   álvaro   éder  "))).toBe("ÁÉ");
  });

  it("letra fora do plano básico (emoji, ideograma) vale como uma letra só", () => {
    expect(letters(initialsSvg("李 雷"))).toBe("李雷");
    expect(Array.from(letters(initialsSvg("😀 Ana")))).toEqual(["😀", "A"]);
  });

  it("nome vazio ou só de espaços vira um ponto de interrogação", () => {
    expect(letters(initialsSvg(""))).toBe("?");
    expect(letters(initialsSvg("   "))).toBe("?");
  });

  // O XML 1.0 não tem lugar para estes caracteres: com eles o SVG sai malformado e a imagem quebra.
  function xmlInvalidChars(svg: string): string[] {
    return Array.from(svg).filter((char) => {
      const code = char.codePointAt(0) ?? 0;
      const control = code < 0x20 && !(code >= 0x09 && code <= 0x0d);
      return (
        control ||
        (code >= 0xd800 && code <= 0xdfff) ||
        code === 0xfffe ||
        code === 0xffff
      );
    });
  }

  it.each([
    ["controle C0 no começo", "\u0001Ana"],
    ["controle C0 no meio da palavra", "A\u0007na Teste"],
    ["nulo", "\u0000Ana"],
    ["U+FFFE", "￾Ana"],
    ["U+FFFF", "￿Ana"],
    ["metade de par substituto", "\uD800Ana"],
  ])("%s: some do SVG e a inicial segue do resto do nome", (_caso, name) => {
    const svg = initialsSvg(name);

    expect(xmlInvalidChars(svg)).toEqual([]);
    expect(letters(svg)).toMatch(/^A/);
  });

  it("o controle colado numa palavra não vira inicial nem muda as do resto do nome", () => {
    expect(letters(initialsSvg("\u0001Ana \u0002Teste"))).toBe("AT");
    expect(initialsSvg("\u0001Ana")).toBe(initialsSvg("Ana"));
    expect(initialsSvg("\uD800Ana")).toBe(initialsSvg("Ana"));
  });

  it("nome só de caracteres inválidos cai no mesmo SVG do nome vazio", () => {
    const empty = initialsSvg("");

    expect(initialsSvg("\u0001\u0002\u0003")).toBe(empty);
    expect(initialsSvg("\u0000 ￾ ￿")).toBe(empty);
    expect(xmlInvalidChars(initialsSvg("\u0001"))).toEqual([]);
  });

  it("tab, quebra de linha e tabulação vertical são espaço e continuam separando as palavras", () => {
    expect(letters(initialsSvg("Ana\tTeste"))).toBe("AT");
    expect(letters(initialsSvg("Ana\nTeste"))).toBe("AT");
    expect(letters(initialsSvg("Ana\u000BTeste"))).toBe("AT");
  });

  it("escapa o que é marcação: nunca injeta tag pelo nome", () => {
    const svg = initialsSvg('& <b> "x"');
    expect(letters(svg)).toBe("&amp;&lt;");
    expect(svg).not.toContain("<b>");
    // Só as tags do próprio SVG: svg, rect, text.
    expect(svg.match(/<[a-z]+/g)).toEqual(["<svg", "<rect", "<text"]);
  });

  it("não tem script nem referência externa", () => {
    const svg = initialsSvg("Ana Teste");
    expect(svg).not.toMatch(/<script|href=|url\(|<image|<foreignObject/i);
  });

  it("é determinístico e depende só do nome", () => {
    expect(initialsSvg("Ana Teste")).toBe(initialsSvg("Ana Teste"));
    expect(initialsSvg("Ana Teste")).not.toBe(initialsSvg("Bia Teste"));
  });
});
