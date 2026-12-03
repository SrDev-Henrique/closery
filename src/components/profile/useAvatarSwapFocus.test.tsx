import { act, render, renderHook, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { useAvatarSwapFocus } from "./useAvatarSwapFocus";

describe("useAvatarSwapFocus", () => {
  it("nasce sem pedir o foco na aba: o seletor que já abriu com avatar não o rouba", () => {
    const { result } = renderHook(() => useAvatarSwapFocus(false));

    expect(result.current.focusTabOnMount).toBe(false);
  });

  it("criar liga o foco na aba do seletor que nasce; remover o desliga", () => {
    const { result } = renderHook(() => useAvatarSwapFocus(false));

    act(() => result.current.created());
    expect(result.current.focusTabOnMount).toBe(true);

    act(() => result.current.removed());
    expect(result.current.focusTabOnMount).toBe(false);
  });
});

// O hook num editor de brinquedo: com avatar mostra "Remover", sem avatar mostra "Criar".
function Toy() {
  const [empty, setEmpty] = useState(false);
  const swap = useAvatarSwapFocus(empty);
  return empty ? (
    <button
      ref={swap.createRef}
      type="button"
      onClick={() => {
        swap.created();
        setEmpty(false);
      }}
    >
      Criar
    </button>
  ) : (
    <button
      type="button"
      onClick={() => {
        swap.removed();
        setEmpty(true);
      }}
    >
      Remover
    </button>
  );
}

describe("useAvatarSwapFocus: o foco depois de Remover", () => {
  it("vai para o botão que volta à tela (o apertado desmontou)", () => {
    render(<Toy />);

    act(() => screen.getByRole("button", { name: "Remover" }).click());

    expect(screen.getByRole("button", { name: "Criar" })).toHaveFocus();
  });

  it("não acontece quando o convite aparece por outro caminho (só Remover pede)", () => {
    // Sem passar por `removed()`, o foco não é puxado: o hook não decide sozinho.
    function Passive() {
      const [empty, setEmpty] = useState(false);
      const swap = useAvatarSwapFocus(empty);
      return (
        <>
          <button type="button" onClick={() => setEmpty(true)}>
            Esvaziar
          </button>
          {empty ? (
            <button ref={swap.createRef} type="button">
              Criar
            </button>
          ) : null}
        </>
      );
    }
    render(<Passive />);

    act(() => screen.getByRole("button", { name: "Esvaziar" }).click());

    expect(screen.getByRole("button", { name: "Criar" })).not.toHaveFocus();
  });
});
