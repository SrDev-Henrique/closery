import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDebouncedCommit } from "./useDebouncedCommit";

type Props = {
  value: unknown;
  commit: () => void;
  delay?: number;
  enabled?: boolean;
};

function setup(initial: Props) {
  return renderHook(
    (props: Props) =>
      useDebouncedCommit(
        props.value,
        props.commit,
        props.delay ?? 700,
        props.enabled,
      ),
    { initialProps: initial },
  );
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useDebouncedCommit", () => {
  it("chama o commit uma vez, só depois do atraso", () => {
    const commit = vi.fn();
    setup({ value: "a", commit });

    advance(699);
    expect(commit).not.toHaveBeenCalled();
    advance(1);
    expect(commit).toHaveBeenCalledTimes(1);
    advance(5000);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("mudar a chave reinicia a contagem (só vale a última mudança)", () => {
    const commit = vi.fn();
    const { rerender } = setup({ value: "a", commit });

    advance(500);
    rerender({ value: "b", commit });
    advance(500);
    expect(commit).not.toHaveBeenCalled();
    advance(200);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("renderizar de novo com a mesma chave não reinicia a contagem", () => {
    const commit = vi.fn();
    const { rerender } = setup({ value: "a", commit });

    advance(500);
    rerender({ value: "a", commit });
    advance(200);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("chama sempre a versão mais nova do commit, sem reiniciar", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = setup({ value: "a", commit: first });

    advance(400);
    rerender({ value: "a", commit: second });
    advance(300);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("com enabled false nunca agenda", () => {
    const commit = vi.fn();
    setup({ value: "a", commit, enabled: false });

    expect(vi.getTimerCount()).toBe(0);
    advance(5000);
    expect(commit).not.toHaveBeenCalled();
  });

  it("desligar o enabled cancela o que estava agendado", () => {
    const commit = vi.fn();
    const { rerender } = setup({ value: "a", commit, enabled: true });

    advance(300);
    rerender({ value: "a", commit, enabled: false });
    advance(5000);

    expect(commit).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("ligar o enabled agenda a partir daquele momento", () => {
    const commit = vi.fn();
    const { rerender } = setup({ value: "a", commit, enabled: false });

    advance(1000);
    rerender({ value: "a", commit, enabled: true });
    advance(699);
    expect(commit).not.toHaveBeenCalled();
    advance(1);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("enabled omitido vale true", () => {
    const commit = vi.fn();
    setup({ value: "a", commit });
    expect(vi.getTimerCount()).toBe(1);
  });

  it("cancel descarta o que estava agendado", () => {
    const commit = vi.fn();
    const { result } = setup({ value: "a", commit });

    act(() => result.current.cancel());
    advance(5000);

    expect(commit).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancel sem nada agendado não faz nada", () => {
    const commit = vi.fn();
    const { result } = setup({ value: "a", commit, enabled: false });

    expect(() => act(() => result.current.cancel())).not.toThrow();
    expect(commit).not.toHaveBeenCalled();
  });

  it("depois do cancel, uma chave nova agenda de novo", () => {
    const commit = vi.fn();
    const { result, rerender } = setup({ value: "a", commit });

    act(() => result.current.cancel());
    rerender({ value: "b", commit });
    advance(700);

    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("flush chama o commit agora e o timer não chama de novo", () => {
    const commit = vi.fn();
    const { result } = setup({ value: "a", commit });

    advance(200);
    act(() => result.current.flush());
    expect(commit).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
    advance(5000);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("flush sem nada agendado também chama o commit (uma vez)", () => {
    const commit = vi.fn();
    const { result } = setup({ value: "a", commit, enabled: false });

    act(() => result.current.flush());

    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("flush usa a versão mais nova do commit", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { result, rerender } = setup({ value: "a", commit: first });

    rerender({ value: "a", commit: second });
    act(() => result.current.flush());

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("desmontar cancela o commit agendado", () => {
    const commit = vi.fn();
    const { unmount } = setup({ value: "a", commit });

    advance(300);
    unmount();

    expect(vi.getTimerCount()).toBe(0);
    advance(5000);
    expect(commit).not.toHaveBeenCalled();
  });

  it("atraso 0 chama no próximo tique, não durante o render", () => {
    const commit = vi.fn();
    setup({ value: "a", commit, delay: 0 });

    expect(commit).not.toHaveBeenCalled();
    advance(1);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("flush e cancel são estáveis entre renders", () => {
    const commit = vi.fn();
    const { result, rerender } = setup({ value: "a", commit });
    const { flush, cancel } = result.current;

    rerender({ value: "b", commit });

    expect(result.current.flush).toBe(flush);
    expect(result.current.cancel).toBe(cancel);
  });
});
