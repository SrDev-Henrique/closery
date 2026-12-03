"use client";

import { useEffect, useState } from "react";

import type { AvatarCombo } from "@/lib/avatarParts";

/** Desenha uma combinação como data URI de SVG (o `<img>` de cada prévia). */
export type AvatarRenderer = (combo: AvatarCombo) => string;

export type AvatarRendererState =
  | { status: "loading" }
  | { status: "ready"; render: AvatarRenderer }
  | { status: "error" };

// O desenho vem do DiceBear com o JSON do estilo (grande): `import()` dinâmico põe tudo num pedaço à
// parte, que só o editor baixa, e depois da hidratação (o efeito), nunca no HTML da carga. A promessa
// fica no módulo: o editor da Conta e a tela de primeiro acesso não baixam o pedaço duas vezes.
let loading: Promise<AvatarRenderer> | null = null;

function loadRenderer(): Promise<AvatarRenderer> {
  loading ??= import("@/lib/avatarRender").then(
    (mod) => mod.avatarDataUriFromCombo,
  );
  return loading;
}

export function useAvatarRenderer(): AvatarRendererState {
  const [state, setState] = useState<AvatarRendererState>({
    status: "loading",
  });

  useEffect(() => {
    let active = true;
    loadRenderer().then(
      (render) => {
        if (active) setState({ status: "ready", render });
      },
      () => {
        // Pedaço que não baixou (rede caiu): a próxima tentativa começa do zero.
        loading = null;
        if (active) setState({ status: "error" });
      },
    );
    return () => {
      active = false;
    };
  }, []);

  return state;
}
