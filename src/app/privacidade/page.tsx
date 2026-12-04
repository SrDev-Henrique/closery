import { FileWarning } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PublicHeader } from "@/components/app-shell/PublicHeader";
import { BackLink } from "@/components/privacy/BackLink";
import { DemoPrivacyNotice } from "@/components/privacy/DemoPrivacyNotice";
import { PrivacyIndex } from "@/components/privacy/PrivacyIndex";
import { PrivacySectionBlock } from "@/components/privacy/PrivacySectionBlock";
import {
  PRIVACY_DRAFT,
  PRIVACY_INTRO,
  PRIVACY_SECTIONS,
  PRIVACY_UPDATED_AT,
} from "@/features/privacy/privacyContent";

export const metadata: Metadata = { title: "Privacidade" };

// Página pública (fora de (app), liberada no proxy): quem ainda não entrou
// também precisa poder ler antes de aceitar um convite. Estática: sem sessão,
// sem banco; só o aviso da demonstração pública (`DemoPrivacyNotice`) lê o modo demo na requisição, atrás do
// próprio <Suspense>, e na produção não sai nada dele. Casco próprio (não há layout em /privacidade): o cabeçalho público com o "Voltar" e UM
// `<main>`, de 1120px.
//
// Cortes do VIEWPORT (a página está fora do shell): a partir de 1000px são duas colunas (a lateral de 380px
// fica fixa em `top-6`: o título, o aviso de rascunho, o índice e a data); de 760 a 999px uma coluna de até
// 680px, sem o índice; abaixo de 760px o celular (paddings e tamanhos menores).
export default function Page() {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <PublicHeader action={<BackLink variant="pill" />} />
      <main className="flex-1">
        <div className="mx-auto grid w-full max-w-[1120px] grid-cols-[minmax(0,680px)] items-start gap-7 px-4 pt-2 pb-10 min-[760px]:gap-9 min-[760px]:px-10 min-[760px]:pt-6 min-[760px]:pb-16 min-[1000px]:grid-cols-[minmax(0,380px)_minmax(0,1fr)] min-[1000px]:gap-18 min-[1000px]:pt-8 min-[1000px]:pb-20">
          <div className="flex min-w-0 flex-col gap-6 min-[1000px]:sticky min-[1000px]:top-6">
            <h1 className="font-heading text-[44px] leading-[0.95] font-black tracking-[-0.04em] text-balance min-[760px]:text-[60px] min-[1000px]:text-[64px]">
              Privacidade e seus dados
            </h1>

            <Suspense fallback={null}>
              <DemoPrivacyNotice />
            </Suspense>

            {PRIVACY_DRAFT && (
              <div
                role="note"
                className="flex items-start gap-3 rounded-[22px] bg-warning px-[18px] py-4 text-warning-foreground"
              >
                <FileWarning
                  className="mt-px size-[18px] shrink-0"
                  strokeWidth={2.2}
                  aria-hidden
                />
                <div className="flex flex-col gap-1">
                  <strong className="font-heading text-[15.5px] font-bold">
                    Rascunho aguardando aprovação
                  </strong>
                  <span className="text-sm leading-[1.45]">
                    Este texto ainda não foi aprovado pelo dono do produto nem
                    pela empresa.
                  </span>
                </div>
              </div>
            )}

            <PrivacyIndex
              items={PRIVACY_SECTIONS.map(({ id, title }) => ({ id, title }))}
            />

            <p className="font-mono text-xs leading-normal font-medium tracking-[0.04em] text-muted-foreground uppercase">
              Última atualização <span aria-hidden="true">·</span>{" "}
              {PRIVACY_UPDATED_AT}
            </p>
          </div>

          <article className="flex min-w-0 flex-col gap-7 text-base leading-[1.6] text-pretty min-[760px]:gap-9 min-[760px]:text-[17px]">
            <p className="text-[17px] leading-[1.45] text-muted-foreground min-[760px]:text-xl">
              {PRIVACY_INTRO}
            </p>

            {PRIVACY_SECTIONS.map((section, index) => (
              <PrivacySectionBlock
                key={section.id}
                section={section}
                number={String(index + 1).padStart(2, "0")}
                last={index === PRIVACY_SECTIONS.length - 1}
              />
            ))}

            <BackLink />
          </article>
        </div>
      </main>
    </div>
  );
}
