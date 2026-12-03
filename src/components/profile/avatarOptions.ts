import type { AdminFailure } from "@/features/admin/result";
import {
  AVATAR_BG_PALETTE,
  AVATAR_PARTS,
  type AvatarCombo,
  type AvatarPartKey,
  faceKey,
  isTaken,
  type StoredAvatar,
} from "@/lib/avatarParts";

/** As abas do editor: as oito partes do rosto, na ordem do catálogo, e o fundo. */
export type AvatarTab = AvatarPartKey | "bg";

export const AVATAR_TABS: readonly { key: AvatarTab; label: string }[] = [
  ...AVATAR_PARTS.map(({ key, label }) => ({ key, label })),
  { key: "bg", label: "Fundo" },
];

/** Uma escolha da grade: o avatar inteiro com esta variante (ou este fundo) no lugar da atual. */
export type AvatarOption = {
  /** Estável entre renderizações (a chave do React). */
  id: string;
  /** O avatar que fica se a pessoa escolher esta. */
  combo: AvatarCombo;
  checked: boolean;
  /** Só o fundo bloqueia: o rosto atual com esta cor já é de outra pessoa. */
  taken: boolean;
  /** A opção "Sem" de barba e óculos. */
  none: boolean;
  /** O nome que o leitor de tela fala ("Cabelo 3", "Barba sem", "Fundo cor 4, em uso por outra pessoa"). */
  label: string;
};

export function tabLabel(tab: AvatarTab): string {
  return AVATAR_TABS.find((candidate) => candidate.key === tab)?.label ?? "";
}

/** As escolhas da aba, a partir do rascunho e das combinações das outras pessoas. */
export function avatarOptions(
  tab: AvatarTab,
  draft: AvatarCombo,
  taken: readonly StoredAvatar[],
): AvatarOption[] {
  if (tab === "bg") {
    return AVATAR_BG_PALETTE.map((bg, index) => {
      const combo: AvatarCombo = { ...draft, bg };
      const blocked = isTaken(combo, taken);
      return {
        id: `fundo-${bg}`,
        combo,
        checked: draft.bg === bg,
        taken: blocked,
        none: false,
        label: `Fundo cor ${index + 1}${blocked ? ", em uso por outra pessoa" : ""}`,
      };
    });
  }

  const part = AVATAR_PARTS.find((candidate) => candidate.key === tab);
  if (!part) return [];
  const values = Array.from({ length: part.count }, (_, index) => index + 1);
  if (part.optional) values.unshift(0);
  return values.map((value) => ({
    id: `${part.key}-${value}`,
    combo: { ...draft, [part.key]: value },
    checked: draft[part.key] === value,
    taken: false,
    none: value === 0,
    label: `${part.label} ${value === 0 ? "sem" : value}`,
  }));
}

/** A dica abaixo da grade (13px): por parte do rosto ou, no fundo, quantas cores estão bloqueadas. */
export function avatarHint(tab: AvatarTab, blockedCount: number): string {
  if (tab !== "bg") {
    return "Escolha à vontade. Se o rosto ficar igual ao de outra pessoa, só o fundo precisa ser diferente.";
  }
  if (blockedCount === 0) return "Todas as cores estão livres para esse rosto.";
  return `${blockedCount === 1 ? "1 cor bloqueada" : `${blockedCount} cores bloqueadas`}: outras pessoas já usam esse mesmo rosto com elas.`;
}

/**
 * A combinação que o servidor recusou por já ser de outra pessoa (`AVATAR_TAKEN`, a pré-checagem, ou
 * `AVATAR_RACE`, o índice único numa corrida), para a tela pô-la entre as "em uso" desta sessão: a cor passa a
 * aparecer bloqueada e a aba Fundo ganha o aviso. `null` para qualquer outra falha ou sem avatar enviado.
 * É do Configurar perfil e do diálogo da Conta: a recusa é a mesma nos dois.
 */
export function refusedCombo(
  failure: AdminFailure,
  sent: AvatarCombo | null,
): StoredAvatar | null {
  if (sent === null) return null;
  if (failure.code !== "AVATAR_TAKEN" && failure.code !== "AVATAR_RACE") {
    return null;
  }
  return { face: faceKey(sent), bg: sent.bg };
}
