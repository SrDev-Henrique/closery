import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useNoteDrafts } from "./useNoteDrafts";

describe("useNoteDrafts", () => {
  it("começa sem nenhuma observação aberta", () => {
    const { result } = renderHook(() => useNoteDrafts());

    expect(result.current.drafts).toEqual({});
    expect(result.current.hasOpen).toBe(false);
    expect(result.current.isOpen("a")).toBe(false);
  });

  it("abrir guarda o texto inicial e marca só aquele item como aberto", () => {
    const { result } = renderHook(() => useNoteDrafts());

    act(() => result.current.open("a", "box 4"));

    expect(result.current.drafts).toEqual({ a: "box 4" });
    expect(result.current.isOpen("a")).toBe(true);
    expect(result.current.isOpen("b")).toBe(false);
    expect(result.current.hasOpen).toBe(true);
  });

  it("abrir com texto vazio também conta como aberto", () => {
    const { result } = renderHook(() => useNoteDrafts());

    act(() => result.current.open("a", ""));

    expect(result.current.isOpen("a")).toBe(true);
    expect(result.current.drafts).toEqual({ a: "" });
  });

  it("digitar troca o texto do item aberto e não toca nos outros", () => {
    const { result } = renderHook(() => useNoteDrafts());

    act(() => {
      result.current.open("a", "x");
      result.current.open("b", "y");
    });
    act(() => result.current.change("a", "xy"));

    expect(result.current.drafts).toEqual({ a: "xy", b: "y" });
  });

  it("digitar num item fechado não abre nada", () => {
    const { result } = renderHook(() => useNoteDrafts());

    act(() => result.current.change("a", "texto"));

    expect(result.current.drafts).toEqual({});
    expect(result.current.hasOpen).toBe(false);
  });

  it("cancelar fecha só aquele item e não devolve texto nenhum", () => {
    const { result } = renderHook(() => useNoteDrafts());

    act(() => {
      result.current.open("a", "x");
      result.current.open("b", "y");
    });
    act(() => result.current.cancel("a"));

    expect(result.current.drafts).toEqual({ b: "y" });
    expect(result.current.isOpen("a")).toBe(false);
  });

  it("cancelar um item fechado não faz nada", () => {
    const { result } = renderHook(() => useNoteDrafts());

    act(() => result.current.cancel("a"));

    expect(result.current.drafts).toEqual({});
  });

  it("confirmar devolve o texto sem espaços nas pontas e fecha o item", () => {
    const { result } = renderHook(() => useNoteDrafts());
    let confirmed: string | undefined;

    act(() => result.current.open("a", "  box 4  "));
    act(() => {
      confirmed = result.current.confirm("a");
    });

    expect(confirmed).toBe("box 4");
    expect(result.current.isOpen("a")).toBe(false);
    expect(result.current.hasOpen).toBe(false);
  });

  it("confirmar de novo (o blur que sobra depois do Enter) devolve undefined", () => {
    const { result } = renderHook(() => useNoteDrafts());
    let first: string | undefined;
    let second: string | undefined = "ainda não rodou";

    act(() => result.current.open("a", "abc"));
    act(() => {
      first = result.current.confirm("a");
      second = result.current.confirm("a");
    });

    expect(first).toBe("abc");
    expect(second).toBeUndefined();
  });

  it("confirmar um item que nunca abriu devolve undefined", () => {
    const { result } = renderHook(() => useNoteDrafts());
    let confirmed: string | undefined = "ainda não rodou";

    act(() => {
      confirmed = result.current.confirm("nunca-abriu");
    });

    expect(confirmed).toBeUndefined();
  });

  it("texto só de espaços vira vazio, nunca undefined (apagar é uma escolha)", () => {
    const { result } = renderHook(() => useNoteDrafts());
    let confirmed: string | undefined;

    act(() => result.current.open("a", "   "));
    act(() => {
      confirmed = result.current.confirm("a");
    });

    expect(confirmed).toBe("");
  });

  it("confirmar no mesmo evento da última tecla enxerga o texto novo", () => {
    const { result } = renderHook(() => useNoteDrafts());
    let confirmed: string | undefined;

    act(() => {
      result.current.open("a", "x");
      result.current.change("a", "  xy ");
      confirmed = result.current.confirm("a");
    });

    expect(confirmed).toBe("xy");
    expect(result.current.drafts).toEqual({});
  });

  it("confirmAll devolve todos com trim, fecha todos e zera o hasOpen", () => {
    const { result } = renderHook(() => useNoteDrafts());
    let confirmed: { itemId: string; value: string }[] = [];

    act(() => {
      result.current.open("a", " um ");
      result.current.open("b", "dois");
      result.current.open("c", "   ");
    });
    act(() => {
      confirmed = result.current.confirmAll();
    });

    expect(confirmed).toEqual([
      { itemId: "a", value: "um" },
      { itemId: "b", value: "dois" },
      { itemId: "c", value: "" },
    ]);
    expect(result.current.drafts).toEqual({});
    expect(result.current.hasOpen).toBe(false);
  });

  it("confirmAll sem nada aberto devolve lista vazia", () => {
    const { result } = renderHook(() => useNoteDrafts());
    let confirmed: { itemId: string; value: string }[] = [
      { itemId: "ainda não rodou", value: "" },
    ];

    act(() => {
      confirmed = result.current.confirmAll();
    });

    expect(confirmed).toEqual([]);
  });

  it("as funções mantêm a identidade entre renders (efeitos de quem usa não rodam à toa)", () => {
    const { result } = renderHook(() => useNoteDrafts());
    const first = result.current;

    act(() => first.open("a", "x"));

    expect(result.current.open).toBe(first.open);
    expect(result.current.change).toBe(first.change);
    expect(result.current.cancel).toBe(first.cancel);
    expect(result.current.confirm).toBe(first.confirm);
    expect(result.current.confirmAll).toBe(first.confirmAll);
  });
});
