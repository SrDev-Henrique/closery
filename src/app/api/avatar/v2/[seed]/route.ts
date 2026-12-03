import { createHash } from "node:crypto";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { user } from "@/db/schema/auth";
import { getAuthz } from "@/lib/auth/session";
import { avatarArtSvg, initialsSvg, isAvatarArtSeed } from "@/lib/avatar";
import { comboFromStored } from "@/lib/avatarParts";
import { avatarSvgFromCombo } from "@/lib/avatarRender";
import { AVATAR_SEED_PATTERN } from "@/lib/avatarUrl";

const NO_STORE = { "Cache-Control": "private, no-store" };

const SVG_TYPE = "image/svg+xml; charset=utf-8";

// A arte fixa nunca muda para a mesma URL (o `v2` do caminho muda se ela mudar): cache longo e privado.
const ART_HEADERS = {
  "Content-Type": SVG_TYPE,
  "Cache-Control": "private, max-age=31536000, immutable",
};

// O avatar de uma pessoa muda quando ela edita o perfil: o navegador guarda a resposta, mas pergunta
// a cada uso (`no-cache` + ETag) e recebe 304 sem corpo quando nada mudou.
const USER_CACHE_CONTROL = "private, no-cache";

async function findUserAvatar(id: string): Promise<{
  name: string;
  avatarFace: string | null;
  avatarBg: string | null;
} | null> {
  const [found] = await db
    .select({
      name: user.name,
      avatarFace: user.avatarFace,
      avatarBg: user.avatarBg,
    })
    .from(user)
    .where(eq(user.id, id))
    .limit(1);
  return found ?? null;
}

function etagOf(svg: string): string {
  return `"${createHash("sha256").update(svg).digest("hex").slice(0, 32)}"`;
}

// `If-None-Match` aceita `*` e uma lista de etags, com ou sem o prefixo de etag fraco (`W/`).
function matchesEtag(header: string | null, etag: string): boolean {
  if (header === null) return false;
  return header
    .split(",")
    .map((candidate) => candidate.trim().replace(/^W\//, ""))
    .some((candidate) => candidate === "*" || candidate === etag);
}

export async function GET(
  req: Request,
  ctx: RouteContext<"/api/avatar/v2/[seed]">,
): Promise<Response> {
  const authz = await getAuthz();
  if (!authz) return new Response(null, { status: 401, headers: NO_STORE });

  const { seed } = await ctx.params;
  if (!AVATAR_SEED_PATTERN.test(seed)) {
    return new Response(null, { status: 400, headers: NO_STORE });
  }
  if (isAvatarArtSeed(seed)) {
    return new Response(avatarArtSvg(seed), {
      status: 200,
      headers: ART_HEADERS,
    });
  }

  const found = await findUserAvatar(seed);
  if (!found) return new Response(null, { status: 404, headers: NO_STORE });

  // Com avatar montado, as partes; sem avatar (ou com valor fora do catálogo), as iniciais.
  const combo =
    found.avatarFace !== null && found.avatarBg !== null
      ? comboFromStored(found.avatarFace, found.avatarBg)
      : null;
  const svg =
    combo === null ? initialsSvg(found.name) : avatarSvgFromCombo(combo);

  const etag = etagOf(svg);
  const headers = { "Cache-Control": USER_CACHE_CONTROL, ETag: etag };
  if (matchesEtag(req.headers.get("If-None-Match"), etag)) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(svg, {
    status: 200,
    headers: { ...headers, "Content-Type": SVG_TYPE },
  });
}
