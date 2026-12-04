import { and, eq, or } from "drizzle-orm";

import { account, user } from "@/db/schema/auth";
import { destination, item, shift } from "@/db/schema/catalog";
import {
  handover,
  handoverCorrection,
  handoverItem,
} from "@/db/schema/handovers";
import {
  OPERATION_SETTINGS_ID,
  operationSettings,
} from "@/db/schema/operation";
import {
  request,
  requestComment,
  requestItem,
  requestStatusEvent,
} from "@/db/schema/requests";
import { sector } from "@/db/schema/sectors";
import type { Db } from "@/db/types";

import {
  DEMO_DESTINATIONS,
  DEMO_SECTORS,
  type DemoItem,
  demoItemByKey,
  demoSectorByKey,
} from "./catalog";
import { earliestOperationalDate, planHandovers } from "./handovers";
import {
  demoDestinationId,
  demoItemId,
  demoSectorId,
  demoShiftId,
  demoUuid,
} from "./ids";
import { DEMO_PEOPLE, DEMO_VISITOR, demoEmailOf, demoIdOf } from "./people";
import { planRequests } from "./requests";
import { DAY_MS, saoPauloInstant } from "./time";

// Há quantos dias a empresa inventada começou a usar o sistema: os cadastros e os perfis são dessa época.
const COMPANY_AGE_DAYS = 30;

export type SeedDemoWorldOptions = {
  /** O instante de referência: todas as datas do mundo são relativas a ele, e nenhuma fica depois dele. */
  now: Date;
  /**
   * O hash scrypt da senha do visitante, no formato que o Better Auth grava em `account.password`
   * (`hashPassword` de `better-auth/crypto`). Sem ele a conta de login do visitante não é tocada: a restauração diária
   * nunca regrava a senha.
   */
  visitorPasswordHash?: string;
};

export type DemoWorldSummary = {
  sectors: number;
  users: number;
  handovers: number;
  corrections: number;
  requests: number;
  comments: number;
};

function required<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`demo: ${what} inexistente`);
  return value;
}

// Tira o avatar de quem já usa a combinação (rosto + fundo) de uma pessoa da demo: o índice único do banco recusaria
// o upsert dela se, por exemplo, um visitante tivesse escolhido, no /conta, a combinação que a pessoa da demo deixou
// livre ao mudar a dela. A pessoa da demo volta a receber a sua logo em seguida.
async function releaseDemoAvatars(tx: Db): Promise<void> {
  const holders = or(
    ...DEMO_PEOPLE.map((person) =>
      and(
        eq(user.avatarFace, person.avatar.face),
        eq(user.avatarBg, person.avatar.bg),
      ),
    ),
  );
  await tx
    .update(user)
    .set({ avatarFace: null, avatarBg: null })
    .where(holders);
}

// A conta de login (e-mail e senha) do visitante: uma só, sem duplicar se o seed rodar de novo.
async function upsertVisitorAccount(
  tx: Db,
  userId: string,
  passwordHash: string,
  now: Date,
): Promise<void> {
  const [existing] = await tx
    .select({ id: account.id })
    .from(account)
    .where(
      and(eq(account.userId, userId), eq(account.providerId, "credential")),
    );
  if (existing) {
    await tx
      .update(account)
      .set({ password: passwordHash, updatedAt: now })
      .where(eq(account.id, existing.id));
    return;
  }
  await tx.insert(account).values({
    id: demoUuid("account", DEMO_VISITOR.slug),
    accountId: userId,
    providerId: "credential",
    userId,
    password: passwordHash,
    createdAt: now,
    updatedAt: now,
  });
}

/**
 * Grava o mundo inventado: a configuração concluída, 3 setores com turnos e itens, os destinos, 8 funcionários e o
 * visitante, cerca de 40 passagens em todos os status e 15 solicitações com comentários, tudo com datas relativas a
 * `now`. Os ids do catálogo, das passagens e das solicitações são determinísticos (mesmo `now`, mesmo banco), e as
 * contas do mundo (por e-mail) são um upsert: quem já existe é atualizado, nunca duplicado, e a conta de login do
 * visitante é preservada.
 *
 * Espera um banco SEM as linhas da operação (setores, passagens, solicitações…): quem limpa antes é
 * `restoreDemoWorld`. Roda numa transação (dentro de outra, vira um savepoint): falhou no meio, nada fica gravado.
 */
export async function seedDemoWorld(
  db: Db,
  options: SeedDemoWorldOptions,
): Promise<DemoWorldSummary> {
  const { now } = options;
  return db.transaction(async (tx) => {
    const companyStart = new Date(now.getTime() - COMPANY_AGE_DAYS * DAY_MS);
    const handovers = planHandovers(now);
    const requests = planRequests(now, handovers);
    // O histórico só cobra passagem de um turno a partir do dia em que ele foi cadastrado: o dos turnos é o dia da
    // passagem mais antiga, para a demo não nascer cheia de "sem passagem" de antes de existir.
    const shiftsCreatedAt = saoPauloInstant(
      earliestOperationalDate(handovers, now),
      "00:00",
    );

    await tx
      .insert(operationSettings)
      .values({
        id: OPERATION_SETTINGS_ID,
        setupCompletedAt: companyStart,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: operationSettings.id,
        set: { setupCompletedAt: companyStart, updatedAt: now },
      });

    await tx.insert(sector).values(
      DEMO_SECTORS.map((entry, index) => ({
        id: demoSectorId(entry.key),
        name: entry.name,
        color: entry.color,
        active: true,
        // A lista de setores ordena pela criação: um segundo de diferença mantém a ordem do catálogo.
        createdAt: new Date(companyStart.getTime() + index * 1000),
      })),
    );
    await tx.insert(shift).values(
      DEMO_SECTORS.flatMap((entry) =>
        entry.shifts.map((turn, index) => ({
          id: demoShiftId(entry.key, turn.key),
          sectorId: demoSectorId(entry.key),
          name: turn.name,
          startsAt: turn.startsAt,
          endsAt: turn.endsAt,
          sortOrder: index + 1,
          active: true,
          createdAt: shiftsCreatedAt,
        })),
      ),
    );
    await tx.insert(item).values(
      DEMO_SECTORS.flatMap((entry) =>
        entry.items.map((entryItem, index) => ({
          id: demoItemId(entry.key, entryItem.key),
          sectorId: demoSectorId(entry.key),
          name: entryItem.name,
          unit: entryItem.unit,
          kind: entryItem.kind,
          sortOrder: index + 1,
          active: true,
          createdAt: companyStart,
        })),
      ),
    );
    await tx.insert(destination).values(
      DEMO_DESTINATIONS.map((entry) => ({
        id: demoDestinationId(entry.key),
        name: entry.name,
        active: true,
        createdAt: companyStart,
      })),
    );

    // Pessoas: upsert pelo e-mail. Se a linha já existe (de uma restauração anterior), mantém o id e a conta de
    // login dela e só devolve o perfil ao do mundo: nome, papel, setor, avatar, ativa.
    await releaseDemoAvatars(tx);
    const userIds = new Map<string, string>();
    for (const person of DEMO_PEOPLE) {
      const profile = {
        name: person.name,
        image: null,
        role: person.role,
        sectorId: person.sectorKey ? demoSectorId(person.sectorKey) : null,
        deactivatedAt: null,
        avatarFace: person.avatar.face,
        avatarBg: person.avatar.bg,
        profileCompletedAt: new Date(companyStart.getTime() + DAY_MS),
      };
      const [row] = await tx
        .insert(user)
        .values({
          id: demoIdOf(person),
          email: demoEmailOf(person),
          createdAt: companyStart,
          ...profile,
        })
        .onConflictDoUpdate({
          target: user.email,
          set: { ...profile, updatedAt: now },
        })
        .returning({ id: user.id });
      userIds.set(person.slug, required(row?.id, `usuário ${person.slug}`));
    }
    const userId = (slug: string) =>
      required(userIds.get(slug), `usuário ${slug}`);

    if (options.visitorPasswordHash) {
      await upsertVisitorAccount(
        tx,
        userId(DEMO_VISITOR.slug),
        options.visitorPasswordHash,
        now,
      );
    }

    // Passagens.
    const handoverItemRows = handovers.flatMap((planned) => {
      const entry = demoSectorByKey(planned.sectorKey);
      return planned.items.map((line) => {
        const catalogItem: DemoItem = demoItemByKey(entry, line.itemKey);
        const frozen = planned.status !== "draft";
        return {
          handoverId: planned.id,
          itemId: demoItemId(planned.sectorKey, line.itemKey),
          quantity: line.quantity,
          note: line.note,
          // O nome, a unidade e o tipo só são congelados na entrega: o rascunho ainda não os tem.
          itemNameSnapshot: frozen ? catalogItem.name : null,
          itemUnitSnapshot: frozen ? catalogItem.unit : null,
          itemKindSnapshot: frozen ? catalogItem.kind : null,
        };
      });
    });
    await tx.insert(handover).values(
      handovers.map((planned) => ({
        id: planned.id,
        sectorId: demoSectorId(planned.sectorKey),
        shiftId: demoShiftId(planned.sectorKey, planned.shiftKey),
        operationalDate: planned.operationalDate,
        status: planned.status,
        shiftNameSnapshot: planned.shiftNameSnapshot,
        occurrencesText: planned.occurrencesText,
        nextShiftText: planned.nextShiftText,
        deliveredBy: planned.deliveredBy ? userId(planned.deliveredBy) : null,
        deliveredAt: planned.deliveredAt,
        confirmedBy: planned.confirmedBy ? userId(planned.confirmedBy) : null,
        confirmedAt: planned.confirmedAt,
        confirmationNote: planned.confirmationNote,
        updatedBy: userId(planned.updatedBy),
        createdAt: planned.createdAt,
        updatedAt: planned.updatedAt,
      })),
    );
    await tx.insert(handoverItem).values(handoverItemRows);

    const correctionRows = handovers.flatMap((planned) =>
      planned.corrections.map((correction) => ({
        id: correction.id,
        handoverId: planned.id,
        field: correction.field,
        itemId: correction.itemKey
          ? demoItemId(planned.sectorKey, correction.itemKey)
          : null,
        oldValue: correction.oldValue,
        newValue: correction.newValue,
        reason: correction.reason,
        correctedBy: userId(correction.correctedBy),
        correctedAt: correction.correctedAt,
      })),
    );
    if (correctionRows.length > 0) {
      await tx.insert(handoverCorrection).values(correctionRows);
    }

    // Solicitações: a solicitação, os itens, o histórico de status e, por último, os comentários (o do cancelamento
    // aponta para o evento).
    await tx.insert(request).values(
      requests.map((planned) => ({
        id: planned.id,
        sectorId: demoSectorId(planned.sectorKey),
        destinationId: planned.destinationKey
          ? demoDestinationId(planned.destinationKey)
          : null,
        destinationOther: planned.destinationOther,
        description: planned.description,
        status: planned.status,
        createdBy: userId(planned.createdBy),
        createdAt: planned.createdAt,
        statusChangedAt: planned.statusChangedAt,
        originHandoverId: planned.originHandoverId,
      })),
    );
    const requestItemRows = requests.flatMap((planned) => {
      const entry = demoSectorByKey(planned.sectorKey);
      return planned.items.map((line) => {
        const catalogItem = demoItemByKey(entry, line.itemKey);
        return {
          requestId: planned.id,
          itemId: demoItemId(planned.sectorKey, line.itemKey),
          itemNameSnapshot: catalogItem.name,
          itemUnitSnapshot: catalogItem.unit,
          quantity: line.quantity,
        };
      });
    });
    if (requestItemRows.length > 0) {
      await tx.insert(requestItem).values(requestItemRows);
    }
    await tx.insert(requestStatusEvent).values(
      requests.flatMap((planned) =>
        planned.events.map((event) => ({
          id: event.id,
          requestId: planned.id,
          fromStatus: event.fromStatus,
          toStatus: event.toStatus,
          changedBy: userId(event.changedBy),
          changedAt: event.changedAt,
        })),
      ),
    );
    const commentRows = requests.flatMap((planned) =>
      planned.comments.map((comment) => ({
        id: comment.id,
        requestId: planned.id,
        authorId: userId(comment.authorSlug),
        body: comment.body,
        createdAt: comment.createdAt,
        statusEventId: comment.statusEventId,
      })),
    );
    if (commentRows.length > 0) {
      await tx.insert(requestComment).values(commentRows);
    }

    return {
      sectors: DEMO_SECTORS.length,
      users: DEMO_PEOPLE.length,
      handovers: handovers.length,
      corrections: correctionRows.length,
      requests: requests.length,
      comments: commentRows.length,
    };
  });
}
