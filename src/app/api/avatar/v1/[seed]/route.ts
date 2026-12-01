import { eq } from "drizzle-orm";

import { db } from "@/db";
import { user } from "@/db/schema/auth";
import { getAuthz } from "@/lib/auth/session";
import { avatarSvg } from "@/lib/avatar";
import { AVATAR_ART_SEEDS, AVATAR_SEED_PATTERN } from "@/lib/avatarUrl";

const NO_STORE = { "Cache-Control": "private, no-store" };

const SVG_HEADERS = {
  "Content-Type": "image/svg+xml; charset=utf-8",
  // A semente é o id do usuário e o caminho leva `v1`: a resposta nunca muda
  // para a mesma URL. Privado: só o navegador de quem entrou guarda.
  "Cache-Control": "private, max-age=31536000, immutable",
};

function isArtSeed(seed: string): boolean {
  return (AVATAR_ART_SEEDS as readonly string[]).includes(seed);
}

async function userExists(id: string): Promise<boolean> {
  const [found] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.id, id))
    .limit(1);
  return found !== undefined;
}

export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/avatar/v1/[seed]">,
): Promise<Response> {
  const authz = await getAuthz();
  if (!authz) return new Response(null, { status: 401, headers: NO_STORE });

  const { seed } = await ctx.params;
  if (!AVATAR_SEED_PATTERN.test(seed)) {
    return new Response(null, { status: 400, headers: NO_STORE });
  }
  if (!isArtSeed(seed) && !(await userExists(seed))) {
    return new Response(null, { status: 404, headers: NO_STORE });
  }
  return new Response(avatarSvg(seed), { status: 200, headers: SVG_HEADERS });
}
