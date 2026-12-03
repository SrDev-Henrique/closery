/** "1 pessoa", "0 pessoas", "3 pessoas": só o 1 usa o singular. */
export function pluralize(
  count: number,
  singular: string,
  plural: string,
): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** "ULD", "ULD e Carga", "ULD, Carga e Doca": uma lista de nomes em português; vazia, devolve "". */
export function joinNames(names: readonly string[]): string {
  const last = names.at(-1);
  if (last === undefined) return "";
  if (names.length === 1) return last;
  return `${names.slice(0, -1).join(", ")} e ${last}`;
}
