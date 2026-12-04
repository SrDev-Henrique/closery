import { NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  jar: { current: undefined as unknown },
  cookiesRead: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => {
    mocks.cookiesRead();
    return mocks.jar.current;
  },
}));

import { forwardAuthCookies } from "./sessionCookies";

let response: NextResponse;

beforeEach(() => {
  mocks.cookiesRead.mockReset();
  response = new NextResponse();
  mocks.jar.current = response.cookies;
});

describe("forwardAuthCookies", () => {
  it("sem set-cookie não devolve nome nenhum e nem abre o cookies()", async () => {
    const result = await forwardAuthCookies(new Headers());

    expect(result).toEqual({ names: [] });
    expect(mocks.cookiesRead).not.toHaveBeenCalled();
  });

  it("repassa cada cookie com o valor decodificado e os atributos (o Next codifica de novo ao gravar)", async () => {
    const headers = new Headers();
    headers.append(
      "set-cookie",
      "better-auth.session_token=abc.def%2Bghi%3D; Max-Age=604800; Path=/; HttpOnly; SameSite=Lax",
    );
    headers.append("set-cookie", "outro=valor; Path=/; Secure");

    const { names } = await forwardAuthCookies(headers);

    expect(names).toEqual(["better-auth.session_token", "outro"]);
    const [session, other] = response.headers.getSetCookie();
    // O valor sai igual ao que o Better Auth mandou (decodificou e o Next codificou de novo).
    expect(session).toContain("better-auth.session_token=abc.def%2Bghi%3D");
    expect(session).toMatch(/Max-Age=604800/i);
    expect(session).toMatch(/HttpOnly/i);
    expect(session).toMatch(/SameSite=lax/i);
    expect(other).toMatch(/Secure/i);
  });
});
