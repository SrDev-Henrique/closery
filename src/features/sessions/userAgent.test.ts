import { describe, expect, it } from "vitest";

import { describeUserAgent, UNKNOWN_DEVICE_LABEL } from "./userAgent";

// Cabeçalhos reais (o formato, não a versão exata, é o que a leitura usa).
const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.6478.153 Mobile/15E148 Safari/604.1";
const IPHONE_FIREFOX =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/127.0 Mobile/15E148 Safari/605.1.15";
const IPHONE_EDGE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 EdgiOS/126.0.2592.87 Mobile/15E148 Safari/605.1.15";
const IPAD_SAFARI =
  "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const ANDROID_CHROME =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.122 Mobile Safari/537.36";
const ANDROID_FIREFOX =
  "Mozilla/5.0 (Android 14; Mobile; rv:127.0) Gecko/127.0 Firefox/127.0";
const ANDROID_EDGE =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.122 Mobile Safari/537.36 EdgA/126.0.2592.80";
const WINDOWS_CHROME =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const WINDOWS_EDGE =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0";
const WINDOWS_FIREFOX =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:127.0) Gecko/20100101 Firefox/127.0";
const WINDOWS_OPERA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 OPR/111.0.0.0";
const MAC_SAFARI =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";
const MAC_CHROME =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const MAC_FIREFOX =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:127.0) Gecko/20100101 Firefox/127.0";
const LINUX_FIREFOX =
  "Mozilla/5.0 (X11; Linux x86_64; rv:127.0) Gecko/20100101 Firefox/127.0";
const LINUX_CHROME =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

describe("describeUserAgent: cada combinação de navegador e sistema", () => {
  it.each([
    ["iPhone com Safari", IPHONE_SAFARI, "Safari", "iPhone", "mobile"],
    ["iPhone com Chrome (CriOS)", IPHONE_CHROME, "Chrome", "iPhone", "mobile"],
    [
      "iPhone com Firefox (FxiOS)",
      IPHONE_FIREFOX,
      "Firefox",
      "iPhone",
      "mobile",
    ],
    ["iPhone com Edge (EdgiOS)", IPHONE_EDGE, "Edge", "iPhone", "mobile"],
    ["iPad com Safari", IPAD_SAFARI, "Safari", "iPad", "mobile"],
    ["Android com Chrome", ANDROID_CHROME, "Chrome", "Android", "mobile"],
    ["Android com Firefox", ANDROID_FIREFOX, "Firefox", "Android", "mobile"],
    ["Android com Edge (EdgA)", ANDROID_EDGE, "Edge", "Android", "mobile"],
    ["Windows com Chrome", WINDOWS_CHROME, "Chrome", "Windows", "desktop"],
    ["Windows com Edge", WINDOWS_EDGE, "Edge", "Windows", "desktop"],
    ["Windows com Firefox", WINDOWS_FIREFOX, "Firefox", "Windows", "desktop"],
    ["Windows com Opera", WINDOWS_OPERA, "Opera", "Windows", "desktop"],
    ["Mac com Safari", MAC_SAFARI, "Safari", "Mac", "desktop"],
    ["Mac com Chrome", MAC_CHROME, "Chrome", "Mac", "desktop"],
    ["Mac com Firefox", MAC_FIREFOX, "Firefox", "Mac", "desktop"],
    ["Linux com Firefox", LINUX_FIREFOX, "Firefox", "Linux", "desktop"],
    ["Linux com Chrome", LINUX_CHROME, "Chrome", "Linux", "desktop"],
  ] as const)("%s", (_name, ua, browser, os, kind) => {
    expect(describeUserAgent(ua)).toEqual({
      browser,
      os,
      kind,
      label: `${browser} no ${os}`,
    });
  });
});

describe("describeUserAgent: a ordem das regras", () => {
  it("o UA do Edge também diz Chrome e Safari: ganha o Edge", () => {
    expect(describeUserAgent(WINDOWS_EDGE).browser).toBe("Edge");
  });

  it("o UA do Chrome também diz Safari: ganha o Chrome; Safari só com Version/ e sem Chrome", () => {
    expect(describeUserAgent(MAC_CHROME).browser).toBe("Chrome");
    expect(describeUserAgent(MAC_SAFARI).browser).toBe("Safari");
    // "Safari/" sem "Version/" e sem Chrome (um WebView qualquer) não é o Safari.
    expect(
      describeUserAgent(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15",
      ).browser,
    ).toBeNull();
  });

  it("o UA do Chromium puro (sem Chrome/) não vira Safari", () => {
    expect(
      describeUserAgent(
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chromium/126.0 Version/4.0 Safari/537.36",
      ).browser,
    ).toBeNull();
  });

  it("iPhone e iPad dizem 'like Mac OS X' e Android diz 'Linux': não viram Mac nem Linux", () => {
    expect(describeUserAgent(IPHONE_SAFARI).os).toBe("iPhone");
    expect(describeUserAgent(IPAD_SAFARI).os).toBe("iPad");
    expect(describeUserAgent(ANDROID_CHROME).os).toBe("Android");
    expect(describeUserAgent(ANDROID_FIREFOX).os).toBe("Android");
  });

  it("só computador é 'desktop'; só iPhone, iPad e Android são 'mobile'", () => {
    const kinds = [
      WINDOWS_CHROME,
      MAC_SAFARI,
      LINUX_FIREFOX,
      IPHONE_SAFARI,
      IPAD_SAFARI,
      ANDROID_CHROME,
    ].map((ua) => describeUserAgent(ua).kind);
    expect(kinds).toEqual([
      "desktop",
      "desktop",
      "desktop",
      "mobile",
      "mobile",
      "mobile",
    ]);
  });
});

describe("describeUserAgent: o rótulo quando falta uma parte", () => {
  it("só o sistema: 'Navegador no <sistema>' (o navegador de dentro de um aplicativo não diz quem é)", () => {
    const inApp =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";
    expect(describeUserAgent(inApp)).toEqual({
      browser: null,
      os: "iPhone",
      kind: "mobile",
      label: "Navegador no iPhone",
    });
  });

  it("só o navegador: o nome dele sem 'no'", () => {
    expect(describeUserAgent("Firefox/127.0")).toEqual({
      browser: "Firefox",
      os: null,
      kind: "desktop",
      label: "Firefox",
    });
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["vazio", ""],
    ["só espaços", "   "],
    ["um cliente de linha de comando", "curl/8.0"],
    ["lixo", "%%%\u0000‮???"],
  ])("%s: 'Aparelho desconhecido' em computador", (_name, ua) => {
    expect(describeUserAgent(ua)).toEqual({
      browser: null,
      os: null,
      kind: "desktop",
      label: UNKNOWN_DEVICE_LABEL,
    });
    expect(UNKNOWN_DEVICE_LABEL).toBe("Aparelho desconhecido");
  });
});

describe("describeUserAgent: entrada hostil", () => {
  it("10 000 caracteres: responde rápido, sem travar", () => {
    const started = performance.now();
    const huge = describeUserAgent("A".repeat(10_000));
    const hugeSpaces = describeUserAgent(`${" ".repeat(10_000)}Chrome/1`);
    const hugeNested = describeUserAgent(`${"(".repeat(10_000)}Windows`);

    expect(performance.now() - started).toBeLessThan(200);
    expect(huge.label).toBe(UNKNOWN_DEVICE_LABEL);
    // O que passa do corte de 512 caracteres não conta.
    expect(hugeSpaces.browser).toBeNull();
    expect(hugeNested.os).toBeNull();
  });

  it("o que está dentro dos 512 primeiros caracteres ainda vale, mesmo com lixo depois", () => {
    const padded = `${WINDOWS_CHROME} ${"x".repeat(10_000)}`;
    expect(describeUserAgent(padded).label).toBe("Chrome no Windows");
  });
});
