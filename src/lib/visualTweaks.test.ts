import { describe, expect, it } from "vitest";

import {
  VISUAL_TWEAKS_EMAIL,
  VISUAL_TWEAKS_URL,
  visualTweaksConfig,
  visualTweaksEnvConfig,
} from "@/lib/visualTweaks";

const TOKEN = "0123456789abcdef0123456789abcdef";
const VISUAL_DB = "postgres://postgres:postgres@127.0.0.1:54332/postgres";

type Env = Record<string, string | undefined>;

// O ambiente que o scripts/visual/env.sh monta: o único em que o painel existe.
function visualEnv(overrides: Env = {}): Env {
  return {
    VISUAL_TWEAKS: "1",
    VISUAL_TWEAKS_URL: VISUAL_TWEAKS_URL,
    VISUAL_TWEAKS_TOKEN: TOKEN,
    DATABASE_URL: VISUAL_DB,
    DATABASE_URL_POOLED: VISUAL_DB,
    ...overrides,
  };
}

describe("visualTweaksConfig — o ambiente do app visual e a sessão da Ana", () => {
  it("com tudo certo devolve só a URL do processo local e o token", () => {
    expect(visualTweaksConfig(visualEnv(), VISUAL_TWEAKS_EMAIL)).toEqual({
      url: "http://127.0.0.1:3203",
      token: TOKEN,
    });
  });

  it("aceita o e-mail da Ana com outra caixa e espaços em volta", () => {
    expect(
      visualTweaksConfig(visualEnv(), "  Ana.Teste@Example.com "),
    ).not.toBeNull();
  });

  it("sem a variável VISUAL_TWEAKS: nada (o dev com o Neon e a produção)", () => {
    expect(
      visualTweaksConfig(
        visualEnv({ VISUAL_TWEAKS: undefined }),
        VISUAL_TWEAKS_EMAIL,
      ),
    ).toBeNull();
  });

  it.each([
    "0",
    "",
    "true",
    "yes",
    "11",
  ])("VISUAL_TWEAKS=%j não liga (só o '1' exato)", (value) => {
    expect(
      visualTweaksConfig(
        visualEnv({ VISUAL_TWEAKS: value }),
        VISUAL_TWEAKS_EMAIL,
      ),
    ).toBeNull();
  });

  it.each([
    undefined,
    "",
    "http://localhost:3203",
    "http://127.0.0.1:3204",
    "https://127.0.0.1:3203",
    "http://127.0.0.1:3203/",
    "http://exemplo.com:3203",
  ])("URL do processo local %j: nada", (value) => {
    expect(
      visualTweaksConfig(
        visualEnv({ VISUAL_TWEAKS_URL: value }),
        VISUAL_TWEAKS_EMAIL,
      ),
    ).toBeNull();
  });

  it.each([
    undefined,
    "",
    "   ",
    "0123456789abcdef", // curto
    "0123456789abcdef0123456789abcdef0", // longo
    "0123456789ABCDEF0123456789ABCDEF", // não é o hexadecimal minúsculo do sha256
    "0123456789abcdef0123456789abcdeg", // não é hexadecimal
  ])("token %j: nada", (value) => {
    expect(
      visualTweaksConfig(
        visualEnv({ VISUAL_TWEAKS_TOKEN: value }),
        VISUAL_TWEAKS_EMAIL,
      ),
    ).toBeNull();
  });

  it.each([
    ["host remoto", "postgres://usuario:segredo@db.exemplo.com/app"],
    [
      "host remoto com a porta do visual",
      "postgres://usuario:segredo@db.exemplo.com:54332/app",
    ],
    [
      "o Postgres local de verdade, na 5432",
      "postgres://postgres:postgres@127.0.0.1:5432/postgres",
    ],
    ["o banco do E2E", "postgres://postgres:postgres@127.0.0.1:54329/postgres"],
    [
      "localhost no lugar de 127.0.0.1",
      "postgres://postgres:postgres@localhost:54332/postgres",
    ],
    ["sem porta", "postgres://postgres:postgres@127.0.0.1/postgres"],
    ["protocolo errado", "mysql://postgres:postgres@127.0.0.1:54332/postgres"],
    ["texto que não é URL", "isto não é uma url"],
    ["vazia", ""],
    [
      "query que troca o host e a porta (o pg deixa a query vencer a autoridade)",
      "postgres://postgres:postgres@127.0.0.1:54332/postgres?host=db.exemplo.com&port=5432",
    ],
    [
      "query que troca só a porta",
      "postgres://postgres:postgres@127.0.0.1:54332/postgres?port=5432",
    ],
    [
      "query de outra opção (até ela recusa)",
      "postgres://postgres:postgres@127.0.0.1:54332/postgres?sslmode=disable",
    ],
    ["query vazia", "postgres://postgres:postgres@127.0.0.1:54332/postgres?"],
    [
      "fragmento",
      "postgres://postgres:postgres@127.0.0.1:54332/postgres#fragmento",
    ],
  ])("DATABASE_URL que não é o banco visual (%s): nada", (_name, value) => {
    expect(
      visualTweaksConfig(
        visualEnv({ DATABASE_URL: value, DATABASE_URL_POOLED: value }),
        VISUAL_TWEAKS_EMAIL,
      ),
    ).toBeNull();
  });

  it("sem DATABASE_URL: nada", () => {
    expect(
      visualTweaksConfig(
        visualEnv({ DATABASE_URL: undefined, DATABASE_URL_POOLED: undefined }),
        VISUAL_TWEAKS_EMAIL,
      ),
    ).toBeNull();
  });

  it("a conexão que o app de fato usa (a _POOLED vence) também tem de ser a do banco visual", () => {
    expect(
      visualTweaksConfig(
        visualEnv({
          DATABASE_URL_POOLED: "postgres://u:s@db.exemplo.com/app",
        }),
        VISUAL_TWEAKS_EMAIL,
      ),
    ).toBeNull();
    expect(
      visualTweaksConfig(
        visualEnv({
          DATABASE_URL: "postgres://u:s@db.exemplo.com/app",
          DATABASE_URL_POOLED: VISUAL_DB,
        }),
        VISUAL_TWEAKS_EMAIL,
      ),
    ).toBeNull();
  });

  it("a query na conexão que o app de fato usa (a _POOLED) também recusa, com a DATABASE_URL limpa", () => {
    expect(
      visualTweaksConfig(
        visualEnv({ DATABASE_URL_POOLED: `${VISUAL_DB}?host=db.exemplo.com` }),
        VISUAL_TWEAKS_EMAIL,
      ),
    ).toBeNull();
  });

  it("sem a _POOLED a própria DATABASE_URL vale", () => {
    expect(
      visualTweaksConfig(
        visualEnv({ DATABASE_URL_POOLED: undefined }),
        VISUAL_TWEAKS_EMAIL,
      ),
    ).not.toBeNull();
  });

  it.each([
    "1",
    "",
    "true",
  ])("com VERCEL=%j no ambiente: nada, mesmo com o resto certo", (value) => {
    expect(
      visualTweaksConfig(visualEnv({ VERCEL: value }), VISUAL_TWEAKS_EMAIL),
    ).toBeNull();
  });

  it.each([
    ["outra pessoa (Diego)", "diego.teste@example.com"],
    ["um e-mail parecido", "ana.teste@example.com.br"],
    ["outro domínio", "ana.teste@exemplo.com"],
    ["e-mail vazio", ""],
    ["sem sessão (null)", null],
    ["sem sessão (undefined)", undefined],
  ])("permissão negada para %s: nada", (_name, email) => {
    expect(visualTweaksConfig(visualEnv(), email)).toBeNull();
  });

  it("a mensagem de recusa e o retorno nunca carregam a senha do banco", () => {
    const withSecret = visualEnv({
      DATABASE_URL: "postgres://usuario:segredo-do-banco@db.exemplo.com/app",
      DATABASE_URL_POOLED: undefined,
    });
    const result = visualTweaksConfig(withSecret, VISUAL_TWEAKS_EMAIL);
    expect(JSON.stringify(result)).not.toContain("segredo-do-banco");
    const ok = visualTweaksConfig(visualEnv(), VISUAL_TWEAKS_EMAIL);
    expect(JSON.stringify(ok)).not.toContain("postgres");
  });
});

describe("visualTweaksEnvConfig — só o ambiente, antes de ler a sessão", () => {
  it("ambiente certo: devolve a configuração sem precisar de e-mail", () => {
    expect(visualTweaksEnvConfig(visualEnv())).toEqual({
      url: "http://127.0.0.1:3203",
      token: TOKEN,
    });
  });

  it("ambiente de produção (nenhuma variável do visual): null", () => {
    expect(
      visualTweaksEnvConfig({
        DATABASE_URL: "postgres://u:s@db.exemplo.com/app",
        VERCEL: "1",
      }),
    ).toBeNull();
    expect(visualTweaksEnvConfig({})).toBeNull();
  });
});
