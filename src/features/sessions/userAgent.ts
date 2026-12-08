import type { DeviceKind } from "./types";

// Sem `server-only` e sem biblioteca: é uma leitura grosseira do `User-Agent`, só para a pessoa reconhecer o
// aparelho na lista de sessões ("Chrome no Windows"). O cabeçalho vem do cliente, então nada aqui confia no
// formato dele: só `includes` (nenhuma expressão regular, nenhum quantificador aninhado) e um corte de tamanho.

export type DeviceDescription = {
  browser: string | null;
  os: string | null;
  kind: DeviceKind;
  label: string;
};

export const UNKNOWN_DEVICE_LABEL = "Aparelho desconhecido";

// Um navegador de verdade manda algumas centenas de caracteres; o resto é lixo ou ataque.
const MAX_USER_AGENT_LENGTH = 512;

// A ordem importa: o UA do iPhone e o do iPad dizem "like Mac OS X", e o do Android diz "Linux".
// O iPad com a tela "de computador" (iPadOS 13+) se apresenta como Macintosh e cai em "Mac": o servidor não
// tem como distinguir.
function osOf(ua: string): string | null {
  if (ua.includes("iPhone")) return "iPhone";
  if (ua.includes("iPad")) return "iPad";
  if (ua.includes("Android")) return "Android";
  if (ua.includes("Windows")) return "Windows";
  if (ua.includes("Macintosh") || ua.includes("Mac OS X")) return "Mac";
  if (ua.includes("Linux")) return "Linux";
  return null;
}

// A ordem importa: o UA do Edge e o do Opera também dizem "Chrome" e "Safari", e o do Chrome diz "Safari".
function browserOf(ua: string): string | null {
  if (ua.includes("Edg/") || ua.includes("EdgA/") || ua.includes("EdgiOS/")) {
    return "Edge";
  }
  if (ua.includes("OPR/")) return "Opera";
  if (ua.includes("Firefox/") || ua.includes("FxiOS/")) return "Firefox";
  if (ua.includes("Chrome/") || ua.includes("CriOS/")) return "Chrome";
  if (
    ua.includes("Safari/") &&
    ua.includes("Version/") &&
    !ua.includes("Chromium/")
  ) {
    return "Safari";
  }
  return null;
}

function labelOf(browser: string | null, os: string | null): string {
  if (browser !== null && os !== null) return `${browser} no ${os}`;
  if (os !== null) return `Navegador no ${os}`;
  return browser ?? UNKNOWN_DEVICE_LABEL;
}

export function describeUserAgent(
  userAgent: string | null | undefined,
): DeviceDescription {
  const ua = (userAgent ?? "").slice(0, MAX_USER_AGENT_LENGTH);
  const browser = browserOf(ua);
  const os = osOf(ua);
  const mobile = os === "iPhone" || os === "iPad" || os === "Android";
  return {
    browser,
    os,
    kind: mobile ? "mobile" : "desktop",
    label: labelOf(browser, os),
  };
}
