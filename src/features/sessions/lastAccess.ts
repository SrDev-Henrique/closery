// Sem `server-only`: função pura. O texto nasce no servidor (o cliente só mostra), e o fuso é o da operação,
// qualquer que seja o do servidor ou o do navegador: sem diferença de hidratação.

const TIME_ZONE = "America/Sao_Paulo";
const DAY_MS = 24 * 60 * 60 * 1000;

// `hourCycle: "h23"`: com `hour12: false` alguns motores escrevem "24:05" à meia-noite.
const formatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

type Clock = {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
};

// O relógio de parede de São Paulo naquele instante (campos já com dois dígitos).
function clockOf(date: Date): Clock {
  const clock: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") clock[part.type] = part.value;
  }
  return {
    year: clock.year ?? "",
    month: clock.month ?? "",
    day: clock.day ?? "",
    hour: clock.hour ?? "",
    minute: clock.minute ?? "",
  };
}

// O dia do calendário como número de dias, para subtrair dois dias sem depender da hora.
function dayNumber(clock: Clock): number {
  return (
    Date.UTC(Number(clock.year), Number(clock.month) - 1, Number(clock.day)) /
    DAY_MS
  );
}

/**
 * "Ativa agora" (a sessão atual), "Último acesso hoje às 07:12", "ontem às 22:40" ou "24/11/2026 às 14:05",
 * com os dias contados no calendário de São Paulo. Data no futuro (relógio torto) conta como hoje.
 */
export function formatLastAccess(input: {
  updatedAt: Date;
  now: Date;
  current: boolean;
}): string {
  if (input.current) return "Ativa agora";
  const then = clockOf(input.updatedAt);
  const time = `${then.hour}:${then.minute}`;
  const daysAgo = dayNumber(clockOf(input.now)) - dayNumber(then);
  if (daysAgo <= 0) return `Último acesso hoje às ${time}`;
  if (daysAgo === 1) return `Último acesso ontem às ${time}`;
  return `Último acesso ${then.day}/${then.month}/${then.year} às ${time}`;
}
