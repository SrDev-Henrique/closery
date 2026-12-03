import type { InviteDetails } from "./inviteQueries";

const ROLE_LABEL = { admin: "Administrador", operator: "Operador" } as const;

type SentenceInput = Pick<InviteDetails, "role" | "sectorName" | "inviterName">;

// A frase do convite em três pedaços: o texto antes do setor, o nome do setor e o texto depois. A tela
// põe o setor num chip entre os dois textos; `inviteSentence` junta tudo de volta numa string só.
// Sem setor (administrador, ou operador sem nome de setor), a frase inteira vai em `before`.
export type InviteSentenceParts = {
  before: string;
  sector: string | null;
  after: string;
};

export function inviteSentenceParts(
  details: SentenceInput,
): InviteSentenceParts {
  const role = ROLE_LABEL[details.role];
  const subject = details.inviterName
    ? `${details.inviterName} te convidou`
    : "Você foi convidado";
  // Só operador pertence a um setor; para administrador o setor é ignorado.
  if (details.role === "operator" && details.sectorName) {
    return {
      before: `${subject} para o setor`,
      sector: details.sectorName,
      after: `como ${role}.`,
    };
  }
  return { before: `${subject} como ${role}.`, sector: null, after: "" };
}

export function inviteSentence(details: SentenceInput): string {
  const { before, sector, after } = inviteSentenceParts(details);
  return sector ? `${before} ${sector} ${after}` : before;
}
