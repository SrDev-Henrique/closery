import { spawnSync } from "node:child_process";
import { createServer, type Server } from "node:net";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { isPortBusy } from "../../scripts/visual/portBusy.mjs";

// A conferência da porta 3202 do app.sh: portátil, sem lsof nem netstat.

let server: Server | undefined;
afterEach(() => {
  server?.close();
  server = undefined;
});

function listen(): Promise<number> {
  return new Promise((done) => {
    server = createServer();
    server.listen(0, "localhost", () => {
      done((server?.address() as { port: number }).port);
    });
  });
}

const SCRIPT = resolve("scripts", "visual", "portBusy.mjs");
const cli = (arg: string) =>
  spawnSync(process.execPath, [SCRIPT, arg], { encoding: "utf8" });

describe("isPortBusy", () => {
  it("true quando alguém atende, false quando a porta é liberada", async () => {
    const port = await listen();
    expect(await isPortBusy(port)).toBe(true);
    await new Promise((done) => server?.close(done));
    server = undefined;
    expect(await isPortBusy(port)).toBe(false);
  });

  it("CLI: código 1 com a porta ocupada, 0 com ela livre, 2 com argumento ruim", async () => {
    const port = await listen();
    expect(cli(String(port)).status).toBe(1);
    await new Promise((done) => server?.close(done));
    server = undefined;
    expect(cli(String(port)).status).toBe(0);
    for (const bad of ["", "abc", "0", "70000", "1.5"]) {
      expect(cli(bad).status).toBe(2);
    }
  });
});
