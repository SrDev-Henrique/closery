// Navegação por setas num grupo de abas ou de opções (a "tabindex itinerante" do WAI-ARIA): devolve o
// índice que recebe o foco, pulando o que está desabilitado, ou `null` se a tecla não é de navegação ou
// não sobrou nada habilitado. As setas dão a volta nas pontas; Home e End vão às pontas.
//
// `axis`: nas abas (uma fila) só valem esquerda e direita; no grupo de opções (uma grade que o leitor de
// tela trata como uma lista) as quatro setas andam de um em um.
export function rovingTarget(
  key: string,
  current: number,
  disabled: readonly boolean[],
  axis: "horizontal" | "both" = "both",
): number | null {
  const count = disabled.length;
  if (count === 0) return null;

  let start = current;
  let step: 1 | -1;
  switch (key) {
    case "ArrowRight":
      step = 1;
      break;
    case "ArrowLeft":
      step = -1;
      break;
    case "ArrowDown":
      if (axis === "horizontal") return null;
      step = 1;
      break;
    case "ArrowUp":
      if (axis === "horizontal") return null;
      step = -1;
      break;
    case "Home":
      start = -1;
      step = 1;
      break;
    case "End":
      start = count;
      step = -1;
      break;
    default:
      return null;
  }

  for (let offset = 1; offset <= count; offset++) {
    const index = (((start + step * offset) % count) + count) % count;
    if (!disabled[index]) return index;
  }
  return null;
}
