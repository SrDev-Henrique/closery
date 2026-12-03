import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

/**
 * Escolhe uma opção de um `Select` do app (o gatilho é um `combobox`, a lista abre em popover): abre pelo
 * gatilho e clica na opção pelo nome. Fica no lugar do `userEvent.selectOptions`, que só serve ao `<select>`
 * nativo. Devolve depois de o clique acontecer; a lista sai do DOM quando a saída termina.
 */
export async function pickOption(
  trigger: HTMLElement,
  optionName: string | RegExp,
): Promise<void> {
  await userEvent.click(trigger);
  await userEvent.click(
    await screen.findByRole("option", { name: optionName }),
  );
}
