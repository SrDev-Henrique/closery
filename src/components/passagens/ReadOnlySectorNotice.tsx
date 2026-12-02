import { Lock } from "lucide-react";

// Setor inativo é só leitura: quem abre o resumo (ou o detalhe da solicitação) de um
// setor desativado lê tudo, mas nenhuma ação de escrita é oferecida. Cartão do handoff #3
// (raio 24, contorno de 1px em `--border`, tile de 36 em `--accent` com o cadeado). Sem
// props: quem usa decide quando mostrar. A Solicitação reaproveita este mesmo aviso.
export function ReadOnlySectorNotice() {
  return (
    <div
      role="alert"
      className="flex items-start gap-3.5 rounded-[24px] bg-card px-5 py-[18px] shadow-[inset_0_0_0_1px_var(--border)]"
    >
      <span className="grid size-9 flex-none place-items-center rounded-[12px] bg-accent">
        <Lock aria-hidden="true" strokeWidth={2.2} className="size-4" />
      </span>
      <div className="flex min-w-0 flex-col gap-[3px]">
        <p className="font-heading text-base leading-[normal] font-bold">
          Setor inativo: só leitura.
        </p>
        <p className="text-sm leading-[normal] text-muted-foreground">
          Peça a um administrador para reativá-lo.
        </p>
      </div>
    </div>
  );
}
