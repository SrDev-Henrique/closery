import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  DEMO_ENV_FLAG,
  DEMO_VISITOR_PASSWORD_ENV,
} from "@/features/demo/constants";
import {
  DEMO_SEED_MIN_PASSWORD_LENGTH,
  DEV_DATABASE_HOST_PREFIXES,
  decideDemoSeed,
  formatDemoSeedError,
  formatDemoSeedOutput,
  formatDemoSeedTarget,
  isDevDatabaseHost,
  parseDemoSeedArgs,
} from "./seedCli";

const HOST = "ep-demo-1234.sa-east-1.aws.neon.tech";
const PASSWORD = "senha-secreta-da-demo";
const GOOD_ENV = {
  [DEMO_ENV_FLAG]: "1",
  [DEMO_VISITOR_PASSWORD_ENV]: PASSWORD,
};

function messageOf(decision: ReturnType<typeof decideDemoSeed>): string {
  if (decision.ok) throw new Error("teste: era para recusar");
  return decision.message;
}

describe("parseDemoSeedArgs", () => {
  it("aceita as duas formas da flag", () => {
    expect(parseDemoSeedArgs(["--confirmar-host=db.example.com"])).toEqual({
      confirmHost: "db.example.com",
    });
    expect(parseDemoSeedArgs(["--confirmar-host", "db.example.com"])).toEqual({
      confirmHost: "db.example.com",
    });
  });

  it("sem argumento ou com valor vazio, o host não foi confirmado", () => {
    expect(parseDemoSeedArgs([])).toEqual({ confirmHost: null });
    expect(parseDemoSeedArgs(["--confirmar-host=   "])).toEqual({
      confirmHost: null,
    });
  });

  it("falta de valor, flag repetida e argumento desconhecido lançam, com o uso na mensagem", () => {
    expect(() => parseDemoSeedArgs(["--confirmar-host"])).toThrow(
      "Falta o valor de --confirmar-host. Uso: bun run demo:seed",
    );
    expect(() =>
      parseDemoSeedArgs(["--confirmar-host=a", "--confirmar-host=b"]),
    ).toThrow("--confirmar-host foi informado mais de uma vez.");
    expect(() => parseDemoSeedArgs(["--forcar"])).toThrow(
      "Argumento desconhecido: --forcar.",
    );
    expect(() => parseDemoSeedArgs(["--confirmar-hostx=a"])).toThrow(
      "Argumento desconhecido: --confirmar-hostx=a.",
    );
  });
});

describe("decideDemoSeed", () => {
  it("com tudo certo, libera e devolve a senha", () => {
    expect(
      decideDemoSeed({ confirmHost: HOST, databaseHost: HOST, env: GOOD_ENV }),
    ).toEqual({ ok: true, password: PASSWORD });
  });

  it("confere o host sem diferença de caixa", () => {
    expect(
      decideDemoSeed({
        confirmHost: HOST.toUpperCase(),
        databaseHost: HOST,
        env: GOOD_ENV,
      }).ok,
    ).toBe(true);
  });

  it("recusa sem a confirmação do host e diz qual passar", () => {
    const message = messageOf(
      decideDemoSeed({ confirmHost: null, databaseHost: HOST, env: GOOD_ENV }),
    );
    expect(message).toBe(
      `Confirme o banco de destino: rode de novo com --confirmar-host=${HOST}`,
    );
  });

  it("recusa um host que não confere", () => {
    const message = messageOf(
      decideDemoSeed({
        confirmHost: "outro-host.example.com",
        databaseHost: HOST,
        env: GOOD_ENV,
      }),
    );
    expect(message).toContain("não confere com o banco de destino");
    expect(message).toContain("Nada foi alterado.");
  });

  it.each([
    ["ausente", undefined],
    ["0", "0"],
    ["true", "true"],
    ["vazia", ""],
    [" 1", " 1"],
  ])("recusa sem CLOSERY_DEMO=1 exato (%s)", (_label, value) => {
    const env = { ...GOOD_ENV, [DEMO_ENV_FLAG]: value };
    const message = messageOf(
      decideDemoSeed({ confirmHost: HOST, databaseHost: HOST, env }),
    );
    expect(message).toContain(`${DEMO_ENV_FLAG}=1`);
  });

  it("recusa sem a senha do visitante, nomeando a variável", () => {
    for (const value of [undefined, ""]) {
      const message = messageOf(
        decideDemoSeed({
          confirmHost: HOST,
          databaseHost: HOST,
          env: { ...GOOD_ENV, [DEMO_VISITOR_PASSWORD_ENV]: value },
        }),
      );
      expect(message).toContain(DEMO_VISITOR_PASSWORD_ENV);
    }
  });

  it("recusa senha curta e nunca a imprime; 8 caracteres é o mínimo que passa", () => {
    const short = "abc1234";
    expect(short).toHaveLength(DEMO_SEED_MIN_PASSWORD_LENGTH - 1);
    const message = messageOf(
      decideDemoSeed({
        confirmHost: HOST,
        databaseHost: HOST,
        env: { ...GOOD_ENV, [DEMO_VISITOR_PASSWORD_ENV]: short },
      }),
    );
    expect(message).toContain("ao menos 8 caracteres");
    expect(message).not.toContain(short);
    expect(
      decideDemoSeed({
        confirmHost: HOST,
        databaseHost: HOST,
        env: { ...GOOD_ENV, [DEMO_VISITOR_PASSWORD_ENV]: "abc12345" },
      }).ok,
    ).toBe(true);
  });

  it("recusa o banco de desenvolvimento mesmo com o host confirmado", () => {
    for (const host of [
      "ep-long-math-123456.sa-east-1.aws.neon.tech",
      "ep-long-math-123456-pooler.sa-east-1.aws.neon.tech",
      "EP-LONG-MATH-123456.SA-EAST-1.AWS.NEON.TECH",
    ]) {
      const message = messageOf(
        decideDemoSeed({
          confirmHost: host,
          databaseHost: host,
          env: GOOD_ENV,
        }),
      );
      expect(message).toContain("desenvolvimento");
      expect(message).toContain(host);
    }
  });

  it("a ordem das recusas: ambiente da demo, senha, banco de desenvolvimento, host", () => {
    const dev = "ep-long-math-1.sa-east-1.aws.neon.tech";
    // Sem a flag da demo, nem olha o resto.
    expect(
      messageOf(
        decideDemoSeed({ confirmHost: null, databaseHost: dev, env: {} }),
      ),
    ).toContain(`${DEMO_ENV_FLAG}=1`);
    // Com a flag e sem senha: a senha.
    expect(
      messageOf(
        decideDemoSeed({
          confirmHost: null,
          databaseHost: dev,
          env: { [DEMO_ENV_FLAG]: "1" },
        }),
      ),
    ).toContain(DEMO_VISITOR_PASSWORD_ENV);
    // Com os dois e o host de dev, sem confirmar: o banco de dev, não "confirme o host".
    expect(
      messageOf(
        decideDemoSeed({ confirmHost: null, databaseHost: dev, env: GOOD_ENV }),
      ),
    ).toContain("desenvolvimento");
  });

  it("nenhuma recusa carrega a senha", () => {
    const refusals = [
      decideDemoSeed({ confirmHost: null, databaseHost: HOST, env: GOOD_ENV }),
      decideDemoSeed({
        confirmHost: "x",
        databaseHost: HOST,
        env: GOOD_ENV,
      }),
      decideDemoSeed({
        confirmHost: HOST,
        databaseHost: "ep-long-math-1.example",
        env: GOOD_ENV,
      }),
      decideDemoSeed({
        confirmHost: HOST,
        databaseHost: HOST,
        env: { ...GOOD_ENV, [DEMO_ENV_FLAG]: "0" },
      }),
    ];
    for (const refusal of refusals) {
      expect(messageOf(refusal)).not.toContain(PASSWORD);
    }
  });
});

describe("isDevDatabaseHost", () => {
  it("reconhece o prefixo de desenvolvimento e só ele", () => {
    expect(DEV_DATABASE_HOST_PREFIXES).toContain("ep-long-math");
    expect(isDevDatabaseHost("ep-long-math-9.sa-east-1.aws.neon.tech")).toBe(
      true,
    );
    expect(isDevDatabaseHost(HOST)).toBe(false);
    expect(isDevDatabaseHost("localhost")).toBe(false);
    expect(isDevDatabaseHost("meu-ep-long-math.example")).toBe(false);
  });
});

describe("mensagens do script", () => {
  it("o alvo mostra só o host", () => {
    expect(formatDemoSeedTarget(HOST)).toBe(`Banco de destino: ${HOST}`);
  });

  it("o resumo traz as contagens e nunca a senha", () => {
    const text = formatDemoSeedOutput({
      sectors: 3,
      users: 9,
      handovers: 40,
      corrections: 7,
      requests: 15,
      comments: 24,
    });
    expect(text).toContain("Setores: 3");
    expect(text).toContain("Passagens: 40 (7 correções do administrador)");
    expect(text).toContain("Solicitações: 15 (24 comentários)");
    expect(text).toContain("Pessoas: 9 (8 funcionários e o visitante)");
    expect(text).toContain("visitante@closery-demo.example");
    expect(text).not.toContain(PASSWORD);
  });

  it("o erro do próprio script mostra a mensagem; qualquer outro vira uma linha sem conteúdo", () => {
    expect(formatDemoSeedError(new Error("Recusado: algo"))).toBe(
      "Erro: Recusado: algo",
    );
    class DriverError extends Error {
      code = "23505";
    }
    const leaked = formatDemoSeedError(
      new DriverError(`insert into account (password) values ('${PASSWORD}')`),
    );
    expect(leaked).toContain("DriverError, código 23505");
    expect(leaked).not.toContain(PASSWORD);
    expect(leaked).toContain("o banco ficou como estava");
    expect(formatDemoSeedError("texto solto")).toContain("NonError");
  });
});

describe("a fronteira entre o script e o Next", () => {
  const read = (path: string) => readFileSync(path, "utf8");

  it("o script e tudo o que ele importa de world/ rodam fora do Next (sem `server-only`)", () => {
    for (const file of [
      "scripts/demoSeed.ts",
      "src/features/demo/world/seedCli.ts",
      "src/features/demo/world/restore.ts",
      "src/features/demo/world/seed.ts",
      "src/features/demo/world/handovers.ts",
      "src/features/demo/world/requests.ts",
      "src/features/demo/world/people.ts",
      "src/features/demo/world/catalog.ts",
    ]) {
      expect(read(file), file).not.toContain('"server-only"');
    }
  });

  it("a porta da rota (reset.ts) é só do servidor e a assinatura é a do contrato", () => {
    const source = read("src/features/demo/world/reset.ts");
    expect(source).toContain('import "server-only"');
    expect(source).toContain(
      "export async function resetDemoWorld(db: Db, now: Date): Promise<void>",
    );
  });

  it("o atalho `demo:seed` está no package.json e o script nunca imprime a senha nem o hash", () => {
    const manifest: { scripts: Record<string, string> } = JSON.parse(
      read("package.json"),
    );
    expect(manifest.scripts["demo:seed"]).toBe("bun scripts/demoSeed.ts");
    const script = read("scripts/demoSeed.ts");
    // Os únicos `console.*` do script imprimem o alvo, o resumo e o erro já formatado.
    const logs = script
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.startsWith("console."));
    expect(logs).toEqual([
      "console.log(formatDemoSeedTarget(databaseHost));",
      "console.log(formatDemoSeedOutput(summary));",
      "console.error(formatDemoSeedError(error));",
    ]);
    expect(script).not.toMatch(/console\.\w+\([^)]*(password|Hash)/i);
  });
});
