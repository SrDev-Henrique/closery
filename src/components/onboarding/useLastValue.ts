import { useState } from "react";

/**
 * O último valor que não era `null`: o conteúdo de um diálogo que fecha continua aparecendo durante a animação
 * de saída, em vez de sumir na hora em que o pai zera o alvo. (O "ajuste de estado durante a renderização" da
 * documentação do React: sem efeito e sem ref escrita no render.)
 */
export function useLastValue<T>(value: T | null): T | null {
  const [last, setLast] = useState<T | null>(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}
