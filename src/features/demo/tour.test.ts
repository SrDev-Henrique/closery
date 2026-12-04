import { NextResponse } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEMO_TOUR_COOKIE } from "./constants";

const mocks = vi.hoisted(() => ({
  jar: { current: undefined as unknown },
  requestHeaders: { current: undefined as unknown as Headers },
}));

vi.mock("next/headers", () => ({
  cookies: async () => mocks.jar.current,
  headers: async () => mocks.requestHeaders.current,
}));

import {
  isServerActionRequest,
  isTourPending,
  readTourCookie,
  tourCookieOptions,
  writeTourCookie,
} from "./tour";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isTourPending", () => {
  it("sem cookie, pendente", () => {
    expect(isTourPending("sessao-1", undefined)).toBe(true);
  });

  it("cookie de outra sessão, pendente (login novo traz o tour de volta)", () => {
    expect(isTourPending("sessao-2", "sessao-1")).toBe(true);
  });

  it("cookie vazio ou lixo, pendente", () => {
    expect(isTourPending("sessao-1", "")).toBe(true);
    expect(isTourPending("sessao-1", "SESSAO-1")).toBe(true);
    expect(isTourPending("sessao-1", "sessao-1 ")).toBe(true);
  });

  it("o cookie é o id da sessão atual: não pendente", () => {
    expect(isTourPending("sessao-1", "sessao-1")).toBe(false);
  });

  it("sem sessão não há o que pendenciar", () => {
    expect(isTourPending(null, undefined)).toBe(false);
    expect(isTourPending(null, "sessao-1")).toBe(false);
  });
});

describe("tourCookieOptions", () => {
  it("httpOnly, SameSite=Lax, path / e SEM expiração: é cookie de sessão do navegador", () => {
    const options = tourCookieOptions(false);

    expect(options).toEqual({
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
    });
    expect("maxAge" in options).toBe(false);
    expect("expires" in options).toBe(false);
  });

  it("Secure só em produção", () => {
    expect(tourCookieOptions(true).secure).toBe(true);
    expect(tourCookieOptions(false).secure).toBe(false);
  });
});

describe("writeTourCookie e readTourCookie", () => {
  let response: NextResponse;

  beforeEach(() => {
    response = new NextResponse();
    mocks.jar.current = response.cookies;
  });

  it("grava o id da sessão no cookie do tour, httpOnly, Lax, path / e sem Max-Age nem Expires", async () => {
    await writeTourCookie("sessao-abc");

    const [line] = response.headers.getSetCookie();
    expect(line).toContain(`${DEMO_TOUR_COOKIE}=sessao-abc`);
    expect(line).toMatch(/HttpOnly/i);
    expect(line).toMatch(/SameSite=lax/i);
    expect(line).toMatch(/Path=\//);
    expect(line).not.toMatch(/Max-Age/i);
    expect(line).not.toMatch(/Expires/i);
    expect(line).not.toMatch(/Secure/i);
  });

  it("em produção o cookie leva Secure", async () => {
    vi.stubEnv("NODE_ENV", "production");

    await writeTourCookie("sessao-abc");

    expect(response.headers.getSetCookie()[0]).toMatch(/Secure/i);
  });

  it("lê de volta o valor do cookie, ou nada quando não existe", async () => {
    mocks.jar.current = {
      get: (name: string) =>
        name === DEMO_TOUR_COOKIE ? { name, value: "sessao-abc" } : undefined,
    };
    expect(await readTourCookie()).toBe("sessao-abc");

    mocks.jar.current = { get: () => undefined };
    expect(await readTourCookie()).toBeUndefined();
  });
});

describe("isServerActionRequest", () => {
  it("o cabeçalho next-action marca a Server Action", async () => {
    mocks.requestHeaders.current = new Headers({ "next-action": "40abc" });
    expect(await isServerActionRequest()).toBe(true);
  });

  it("página e route handler não o têm", async () => {
    mocks.requestHeaders.current = new Headers({
      rsc: "1",
      accept: "text/html",
    });
    expect(await isServerActionRequest()).toBe(false);
  });
});
