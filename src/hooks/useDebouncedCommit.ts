import { useCallback, useEffect, useMemo, useRef } from "react";

/**
 * Agenda `commit` `delayMs` depois da última mudança de `key`, enquanto
 * `enabled`; cancela ao desmontar, ao desligar o `enabled` e a cada nova
 * `key` (só vale a última). O `commit` fica numa ref: a pausa sempre chama a
 * versão mais nova, sem reiniciar a cada render. `flush` cancela o timer e
 * chama o commit agora (sair do campo, Enter); `cancel` só descarta.
 * Só roda no cliente (efeito e timer).
 */
export function useDebouncedCommit(
  key: unknown,
  commit: () => void,
  delayMs: number,
  enabled = true,
): { flush: () => void; cancel: () => void } {
  const commitRef = useRef(commit);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    commitRef.current = commit;
  });

  const cancel = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const flush = useCallback(() => {
    cancel();
    commitRef.current();
  }, [cancel]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` não é lida no efeito; mudar a chave é o que reinicia a contagem.
  useEffect(() => {
    if (!enabled) return;
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      commitRef.current();
    }, delayMs);
    return cancel;
  }, [key, enabled, delayMs, cancel]);

  return useMemo(() => ({ flush, cancel }), [flush, cancel]);
}
