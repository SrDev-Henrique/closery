import { randomUUID } from "node:crypto";

import { test as base, expect, type Page } from "@playwright/test";

import type { Db } from "@/db/types";
import { todayInSaoPaulo } from "@/features/handovers/saoPaulo";
import type { RequestStatus } from "@/lib/requestStatuses";

import {
  buildInviteUrl,
  E2E_BASE_URL,
  insertDestination,
  insertInvite,
  insertItem,
  insertRequest,
  insertRequestComment,
  insertRequestEvent,
  insertSector,
  insertShift,
} from "./db";

// Helpers do e2e/dashboard.spec.ts, copiados dos quatro specs antigos (que
// continuam com as cópias deles: migrá-los seria refatoração no commit de
// feature, vira pendência). Nada aqui abre conexão: quem precisa do banco
// recebe `db` por parâmetro e o spec abre e fecha o pool.

export const PASSWORD = "senha-de-teste-123";

// Mesma estratégia dos outros specs: o app roda em produção (`next start`) com
// rate limit, então cada teste usa um IP próprio (x-forwarded-for). A base
// aleatória evita colidir com os IPs dos outros specs.
const ipPrefix = `10.${Math.floor(Math.random() * 200) + 20}.${Math.floor(Math.random() * 250)}`;
let nextClientIp = 1;

export const test = base.extend<{ clientIp: string }>({
  // biome-ignore lint/correctness/noEmptyPattern: o Playwright exige o padrão de desestruturação.
  clientIp: async ({}, use) => {
    await use(`${ipPrefix}.${nextClientIp++}`);
  },
  extraHTTPHeaders: async ({ clientIp }, use) => {
    await use({ "x-forwarded-for": clientIp });
  },
});

// O Next mantém a página anterior escondida na navegação (Activity): getByText
// também casa texto escondido e o modo estrito reprova. Sempre só o visível.
export function text(page: Page, ...args: Parameters<Page["getByText"]>) {
  return page.getByText(...args).filter({ visible: true });
}

export function unique(): string {
  return randomUUID().slice(0, 8);
}

export function uniqueEmail(): string {
  return `e2e-${randomUUID()}@example.com`;
}

// Datas das fixtures sempre relativas a Date.now(): uma data fixa sairia da
// janela do período com o tempo e o teste passaria a depender do dia em que roda.
export function ago(milliseconds: number): Date {
  return new Date(Date.now() - milliseconds);
}

export async function signUpWithInviteToken(
  page: Page,
  token: string,
  person: { name: string; email: string },
) {
  await page.goto(buildInviteUrl(E2E_BASE_URL, token));
  await expect(
    page.getByRole("heading", { name: "Você foi convidado" }),
  ).toBeVisible();
  await page.getByLabel("Nome").fill(person.name);
  await page.getByLabel("E-mail").fill(person.email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/bem-vindo$/);
}

// Depois do "Agora não" do /bem-vindo, o Início manda quem ainda não concluiu o perfil para Configurar
// perfil. Conclui pelo caminho mais curto (sem avatar, o nome que veio do convite) e espera chegar ao
// Início. Os testes que não são do primeiro acesso passam por aqui e seguem como antes.
export async function completeFirstProfile(page: Page) {
  await expect(page).toHaveURL(/\/perfil\/configurar$/);
  await page.getByRole("button", { name: /Entrar no Closery/ }).click();
  await expect(page).toHaveURL(/\/$/);
}

// Cadastra um operador do setor pelo convite e deixa a sessão aberta no Início.
// Devolve o e-mail usado (o teste da redefinição de senha precisa dele).
export async function signUpOperator(
  page: Page,
  db: Db,
  sectorId: string,
  name: string,
): Promise<string> {
  const { token } = await insertInvite(db, { role: "operator", sectorId });
  const email = uniqueEmail();
  await signUpWithInviteToken(page, token, { name, email });
  await page.getByRole("link", { name: "Agora não" }).click();
  await completeFirstProfile(page);
  return email;
}

// Cadastra um administrador pelo convite. Devolve o e-mail usado.
export async function signUpAdmin(
  page: Page,
  db: Db,
  name: string,
): Promise<string> {
  const { token } = await insertInvite(db, { role: "admin" });
  const email = uniqueEmail();
  await signUpWithInviteToken(page, token, { name, email });
  await page.getByRole("link", { name: "Agora não" }).click();
  await completeFirstProfile(page);
  return email;
}

// Setor com o turno "Turno Dia" 00:00–23:59, um item de estoque (Stretch, em
// rolo), um de controle (Rede de proteção, em rolo) e um destino de nome único
// (o destino é global). `shiftCreatedAt` põe a criação do turno no passado: o
// histórico só gera "Sem passagem" a partir do dia em que o turno existe.
export async function seedSector(
  db: Db,
  options: { shiftCreatedAt?: Date } = {},
) {
  const sector = await insertSector(db, `Setor ${unique()}`);
  const shift = await insertShift(db, {
    sectorId: sector.id,
    name: "Turno Dia",
    startsAt: "00:00",
    endsAt: "23:59",
    ...(options.shiftCreatedAt ? { createdAt: options.shiftCreatedAt } : {}),
  });
  const stretch = await insertItem(db, {
    sectorId: sector.id,
    name: "Stretch",
    unit: "rolo",
    kind: "stock",
  });
  const net = await insertItem(db, {
    sectorId: sector.id,
    name: "Rede de proteção",
    unit: "rolo",
    kind: "control",
  });
  const destination = await insertDestination(db, {
    name: `Doca ${unique()}`,
  });
  return {
    sector,
    shift,
    stretch,
    net,
    destination,
    today: todayInSaoPaulo(new Date()),
  };
}

// Um lote de solicitações do mesmo status (a Tabela paginada e o "Carregar mais" do Quadro): a descrição é "{prefixo} 01",
// "{prefixo} 02"…, a 01 é a mais nova (criada há 1 h) e a última tem `count` horas: nunca passa de 72 h, então não vira "parada".
export async function seedRequestBatch(
  db: Db,
  world: { sector: { id: string }; destination: { id: string } },
  input: {
    createdBy: string;
    count: number;
    prefix: string;
    status?: RequestStatus;
  },
): Promise<string[]> {
  const descriptions: string[] = [];
  for (let index = 1; index <= input.count; index++) {
    const description = `${input.prefix} ${String(index).padStart(2, "0")}`;
    await insertRequest(db, {
      sectorId: world.sector.id,
      createdBy: input.createdBy,
      destinationId: world.destination.id,
      description,
      status: input.status ?? "requested",
      createdAt: ago(index * 3_600_000),
    });
    descriptions.push(description);
  }
  return descriptions;
}

// `count` comentários do mesmo autor, do mais antigo ao mais novo: "{prefixo} 01", "{prefixo} 02"… O primeiro foi escrito há `count`
// minutos e o último há 1 minuto (nunca antes da criação da solicitação: crie-a com mais de `count` minutos de idade). Devolve os textos
// na ordem em que foram escritos. A página mostra os 50 mais novos; o 51º em diante entra em "Ver comentários anteriores".
export async function seedComments(
  db: Db,
  input: { requestId: string; authorId: string; count: number; prefix: string },
): Promise<string[]> {
  const bodies: string[] = [];
  for (let index = 1; index <= input.count; index++) {
    const body = `${input.prefix} ${String(index).padStart(2, "0")}`;
    await insertRequestComment(db, {
      requestId: input.requestId,
      authorId: input.authorId,
      body,
      createdAt: ago((input.count - index + 1) * 60_000),
    });
    bodies.push(body);
  }
  return bodies;
}

// `extra` eventos de status além do de criação (a linha do tempo tem 1 + `extra` passos), alternando Solicitada e Em separação, a um
// minuto um do outro; o último foi há 1 minuto. Não muda `request.status` (o evento é avulso): serve para encher a linha do tempo.
// A solicitação precisa ter sido criada há mais de `extra` minutos.
export async function seedTimelineEvents(
  db: Db,
  input: { requestId: string; changedBy: string; extra: number },
): Promise<void> {
  let from: RequestStatus = "requested";
  for (let index = 1; index <= input.extra; index++) {
    const to: RequestStatus = from === "requested" ? "in_transit" : "requested";
    await insertRequestEvent(db, {
      requestId: input.requestId,
      fromStatus: from,
      toStatus: to,
      changedBy: input.changedBy,
      changedAt: ago((input.extra - index + 1) * 60_000),
    });
    from = to;
  }
}
