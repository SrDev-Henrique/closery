import { NextResponse } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { authzOf } from "../../../test/authz";
import { DEMO_TOUR_COOKIE } from "./constants";
import { TOUR_UNAVAILABLE_MESSAGE } from "./messages";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  getSessionId: vi.fn(),
  revalidatePath: vi.fn(),
  cookiesRead: vi.fn(),
  jar: { current: undefined as unknown },
  touchedDb: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  requireAdmin: mocks.requireAdmin,
  getSessionId: mocks.getSessionId,
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/db", () => ({
  get db() {
    mocks.touchedDb();
    return {};
  },
}));
vi.mock("next/headers", () => ({
  cookies: async () => {
    mocks.cookiesRead();
    return mocks.jar.current;
  },
  headers: async () => new Headers(),
}));

import { completeTourAction, skipTourAction } from "./actions";

const NOT_FOUND = "NEXT_HTTP_ERROR_FALLBACK;404";
const SESSION_ID = "sessao-do-admin-1";

let response: NextResponse;

beforeEach(() => {
  mocks.requireAdmin.mockReset();
  mocks.getSessionId.mockReset();
  mocks.revalidatePath.mockReset();
  mocks.cookiesRead.mockReset();
  mocks.requireAdmin.mockResolvedValue(authzOf({ role: "admin" }));
  mocks.getSessionId.mockResolvedValue(SESSION_ID);
  response = new NextResponse();
  mocks.jar.current = response.cookies;
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function demoOn(): void {
  vi.stubEnv("CLOSERY_DEMO", "1");
}

describe.each([
  ["completeTourAction", completeTourAction],
  ["skipTourAction", skipTourAction],
])("%s", (_name, action) => {
  it("na demonstração grava o cookie com o id da sessão atual e devolve o destino /", async () => {
    demoOn();

    const result = await action();

    expect(result).toEqual({ ok: true, destination: "/" });
    const [line] = response.headers.getSetCookie();
    expect(line).toContain(`${DEMO_TOUR_COOKIE}=${SESSION_ID}`);
    expect(line).toMatch(/HttpOnly/i);
    expect(line).toMatch(/SameSite=lax/i);
    expect(line).toMatch(/Path=\//);
    expect(line).not.toMatch(/Max-Age|Expires/i);
  });

  it("começa pelo portão de administrador e não revalida nada (o cliente navega)", async () => {
    demoOn();

    await action();

    expect(mocks.requireAdmin).toHaveBeenCalledTimes(1);
    expect(mocks.requireAdmin).toHaveBeenCalledWith();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("operador: o portão dá o 404 e nada é gravado", async () => {
    demoOn();
    mocks.requireAdmin.mockRejectedValue(new Error(NOT_FOUND));

    await expect(action()).rejects.toThrow(NOT_FOUND);

    expect(response.headers.getSetCookie()).toEqual([]);
    expect(mocks.getSessionId).not.toHaveBeenCalled();
  });

  it("sem sessão: o portão redireciona e nada é gravado", async () => {
    demoOn();
    mocks.requireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT /entrar"));

    await expect(action()).rejects.toThrow("NEXT_REDIRECT /entrar");

    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it("sem o id da sessão (não deveria acontecer depois do portão): recusa e não grava", async () => {
    demoOn();
    mocks.getSessionId.mockResolvedValue(null);

    const result = await action();

    expect(result).toMatchObject({
      ok: false,
      code: "FORBIDDEN",
      message: TOUR_UNAVAILABLE_MESSAGE,
    });
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it.each([
    ["ausente", undefined],
    ["0", "0"],
    ["vazia", ""],
    ["true", "true"],
  ])("sem a variável CLOSERY_DEMO (%s): recusa e não grava cookie nem lê a sessão", async (_label, value) => {
    vi.stubEnv("CLOSERY_DEMO", value);

    const result = await action();

    expect(result).toEqual({
      ok: false,
      code: "FORBIDDEN",
      message: TOUR_UNAVAILABLE_MESSAGE,
    });
    expect(response.headers.getSetCookie()).toEqual([]);
    expect(mocks.cookiesRead).not.toHaveBeenCalled();
    expect(mocks.getSessionId).not.toHaveBeenCalled();
  });
});

describe("as duas fazem a mesma coisa", () => {
  it("concluir e pular gravam o mesmo cookie", async () => {
    demoOn();
    await completeTourAction();
    const afterComplete = response.headers.getSetCookie();

    response = new NextResponse();
    mocks.jar.current = response.cookies;
    await skipTourAction();

    expect(response.headers.getSetCookie()).toEqual(afterComplete);
  });
});
