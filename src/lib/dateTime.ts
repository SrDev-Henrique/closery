const formatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

/** "28/11/2026, 14:30" no fuso de São Paulo, qualquer que seja o fuso do servidor. */
export function formatDateTimeBR(date: Date): string {
  return formatter.format(date);
}

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeZone: "America/Sao_Paulo",
});
const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

/** "28/11/2026 às 14:30" no fuso de São Paulo: a data e a hora do protótipo da Solicitação completa. */
export function formatDateTimeAtBR(date: Date): string {
  return `${dateFormatter.format(date)} às ${timeFormatter.format(date)}`;
}
