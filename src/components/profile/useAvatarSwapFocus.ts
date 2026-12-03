"use client";

import { useEffect, useRef, useState } from "react";

// Onde o foco vai quando o editor troca "sem avatar" por "com avatar" e de volta. Criar troca o convite pelo
// seletor e Remover faz o caminho inverso, e o botão apertado desmonta: o foco cairia no <body> (num
// diálogo, fora dele). Criar leva o foco à primeira aba do seletor (`focusTabOnMount`, que o `AvatarPicker`
// lê ao montar: só vale para o seletor que nasce depois de um Criar, nunca para o que já abriu com um
// avatar); Remover deixa marcado que o foco vai para o botão "Criar avatar" (`createRef`) assim que o convite
// volta à tela. Escolher uma opção não passa por aqui: não move o foco. É do `AvatarEditor` (Configurar
// perfil) e do diálogo da Conta.
export function useAvatarSwapFocus(empty: boolean) {
  const createRef = useRef<HTMLButtonElement>(null);
  const [focusTabOnMount, setFocusTabOnMount] = useState(false);
  const focusCreateAfterRemove = useRef(false);

  useEffect(() => {
    if (focusCreateAfterRemove.current && empty) {
      focusCreateAfterRemove.current = false;
      createRef.current?.focus();
    }
  }, [empty]);

  return {
    createRef,
    focusTabOnMount,
    /** Chame ao trocar "sem avatar" por "com avatar" (Criar avatar, Desfazer que volta a um avatar). */
    created() {
      setFocusTabOnMount(true);
    },
    /** Chame ao trocar "com avatar" por "sem avatar" (Remover). */
    removed() {
      setFocusTabOnMount(false);
      focusCreateAfterRemove.current = true;
    },
  };
}
