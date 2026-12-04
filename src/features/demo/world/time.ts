import { saoPauloParts } from "@/features/handovers/saoPaulo";

export const MINUTE_MS = 60_000;
export const HOUR_MS = 3_600_000;
export const DAY_MS = 86_400_000;

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const MINUTES_PER_DAY = 1440;

/**
 * O instante em que o relógio de parede de São Paulo marca `hhmm` no dia `date` ("YYYY-MM-DD"). O palpite é UTC−3; a
 * hora de parede que o `Intl` devolve corrige se o fuso mudar (o mesmo cuidado de `saoPaulo.ts`: nada de offset fixo).
 */
export function saoPauloInstant(date: string, hhmm: string): Date {
  const match = HHMM.exec(hhmm);
  if (!match) throw new RangeError(`horário inválido: "${hhmm}" (HH:MM)`);
  const target = Number(match[1]) * 60 + Number(match[2]);
  const guess = new Date(`${date}T${hhmm}:00-03:00`);
  const parts = saoPauloParts(guess);
  let dayShift = 0;
  if (parts.date < date) dayShift = -MINUTES_PER_DAY;
  if (parts.date > date) dayShift = MINUTES_PER_DAY;
  const delta = dayShift + parts.minutes - target;
  return delta === 0 ? guess : new Date(guess.getTime() - delta * MINUTE_MS);
}

/** `base` andado `minutes` minutos. */
export function plusMinutes(base: Date, minutes: number): Date {
  return new Date(base.getTime() + minutes * MINUTE_MS);
}

/** `base` andado `hours` horas (negativo volta no tempo). */
export function plusHours(base: Date, hours: number): Date {
  return new Date(base.getTime() + hours * HOUR_MS);
}

/** O menor dos dois instantes. */
export function earlier(a: Date, b: Date): Date {
  return a.getTime() <= b.getTime() ? a : b;
}

/** O maior dos dois instantes. */
export function later(a: Date, b: Date): Date {
  return a.getTime() >= b.getTime() ? a : b;
}
