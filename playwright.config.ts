import { defineConfig, devices } from "@playwright/test";

import {
  E2E_APP_PORT,
  E2E_DATABASE_URL,
  E2E_DB_PORT,
  E2E_DEMO_CRON_SECRET,
  E2E_DEMO_PORT,
  E2E_DEMO_URL,
  E2E_DEMO_VISITOR_PASSWORD,
} from "./e2e/db";

const APP_URL = `http://localhost:${E2E_APP_PORT}`;

// O ambiente do app do E2E. O Next não sobrescreve variável que já existe no ambiente, então estas valem mais que o
// .env.local (que aponta para o Neon de dev). O servidor da demonstração (porta 3201) parte do mesmo bloco.
const APP_ENV = {
  DATABASE_URL: E2E_DATABASE_URL,
  DATABASE_URL_POOLED: E2E_DATABASE_URL,
  BETTER_AUTH_URL: APP_URL,
  BETTER_AUTH_SECRET: "e2e-segredo-de-teste-nao-usar-em-producao-0123456789",
  // Só o app do E2E: o pglite-socket intercala as mensagens de várias
  // conexões e o dashboard lê em paralelo (P49). Nunca na Vercel.
  DATABASE_POOL_MAX: "1",
  GOOGLE_CLIENT_ID: "",
  GOOGLE_CLIENT_SECRET: "",
  FACEBOOK_CLIENT_ID: "",
  FACEBOOK_CLIENT_SECRET: "",
  // Sentry desligado no E2E (sem DSN nada é iniciado nem enviado) e sem
  // token de upload de source maps, mesmo que o shell do dev tenha um.
  NEXT_PUBLIC_SENTRY_DSN: "",
  SENTRY_AUTH_TOKEN: "",
};

// No CI o trace (que vai no artefato do relatório) fica com prints, passos e console, sem
// snapshots do DOM nem fontes do código: os snapshots guardam os recursos da página, e o
// .woff2 da Satoshi não pode ir para artefato público (licença ITF FFL). Fora do CI, completo.
const TRACE = process.env.CI
  ? ({
      mode: "retain-on-failure",
      snapshots: false,
      screenshots: true,
      sources: false,
    } as const)
  : ("retain-on-failure" as const);

export default defineConfig({
  testDir: "./e2e",
  // Marca a configuração inicial da operação como concluída antes de qualquer spec (sem isso todo
  // administrador criado pelos specs cairia em /configuracao). O e2e/onboarding.spec.ts a reabre só durante
  // os testes dele. O Playwright sobe os `webServer` (o banco entre eles) antes de rodar o globalSetup.
  globalSetup: "./e2e/global-setup.ts",
  // Um único PGlite serializa tudo: testes em paralelo só se atrapalhariam.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: APP_URL, trace: TRACE },
  // O servidor normal (3200) atende os specs de `e2e/*.spec.ts`. A demonstração (3201, mesmo build e mesmo banco) tem
  // a pasta `e2e/demo/` e roda DEPOIS de todos eles: `demo-restore` espera o `chromium` terminar e só então apaga a
  // operação do banco e recria o mundo inventado, que os specs de antes não podem ver. Para rodar só a demo:
  // `bunx playwright test --project=demo --no-deps` (o banco precisa do mundo: rode o `demo-restore` antes).
  projects: [
    {
      name: "chromium",
      testIgnore: /[\\/]demo[\\/]/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "demo-restore",
      testDir: "./e2e/demo",
      testMatch: /restore\.setup\.ts$/,
      dependencies: ["chromium"],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "demo",
      testDir: "./e2e/demo",
      testMatch: /\.spec\.ts$/,
      dependencies: ["demo-restore"],
      use: { ...devices["Desktop Chrome"], baseURL: E2E_DEMO_URL },
    },
  ],
  // Em array os servidores sobem em ordem e cada um espera o anterior ficar
  // pronto: primeiro o banco, depois o app (o build já precisa do banco).
  webServer: [
    {
      name: "banco",
      command: "bun e2e/start-db.ts",
      // O banco fala o protocolo do Postgres, não HTTP: só dá para esperar a
      // porta TCP. (`port` consta como obsoleto na doc, mas é o único modo.)
      port: E2E_DB_PORT,
      reuseExistingServer: false,
      timeout: 60_000,
      stdout: "pipe",
    },
    {
      name: "app",
      command: "bun run build && bun run start -p 3200",
      url: `${APP_URL}/api/health`,
      reuseExistingServer: false,
      timeout: 300_000,
      stdout: "pipe",
      env: APP_ENV,
    },
    {
      name: "app-demo",
      // Sem `build`: sobe depois do `app`, que já construiu. O mesmo build serve a produção e a demonstração (a
      // variável é lida em tempo de execução), então só o ambiente muda.
      command: `bun run start -p ${E2E_DEMO_PORT}`,
      url: `${E2E_DEMO_URL}/api/health`,
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: "pipe",
      env: {
        ...APP_ENV,
        BETTER_AUTH_URL: E2E_DEMO_URL,
        CLOSERY_DEMO: "1",
        DEMO_VISITOR_PASSWORD: E2E_DEMO_VISITOR_PASSWORD,
        CRON_SECRET: E2E_DEMO_CRON_SECRET,
      },
    },
  ],
});
