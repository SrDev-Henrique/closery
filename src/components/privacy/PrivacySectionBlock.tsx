import { cn } from "cn";

import {
  privacySectionId,
  privacyTitleId,
} from "@/components/privacy/privacyAnchors";
import type { PrivacySection } from "@/features/privacy/privacyContent";

// Uma seção do artigo da Privacidade: o `h2` com o número em mono ("01"…) e o título em Satoshi 900, os
// parágrafos e a lista com ponto de 6px. As seções se separam por um filete de cima (`border-t`) e 36px de
// folga (28px no celular, o mesmo espaço entre elas); a ÚLTIMA ("Seus direitos e contato", `last`) fica num
// cartão `card` de raio 34, sem o filete. O texto vem de `privacyContent.ts` como está: aqui só se escolhe
// o desenho. `scroll-mt-6` é a folga de 24px do índice. O número é decorativo (`aria-hidden`): o nome da
// região e do título é só o título da seção.
//
// Nas listas "Quem vê" e "Onde ficam" os itens são "Rótulo: texto" e o rótulo vai em negrito (600); o corte é
// no primeiro ": ". As outras listas têm frases soltas (o "Como você entra: …" da primeira não é rótulo).
const LABELLED_LISTS: ReadonlySet<string> = new Set(["quem-ve", "onde"]);

function ItemText({ sectionId, text }: { sectionId: string; text: string }) {
  const cut = LABELLED_LISTS.has(sectionId) ? text.indexOf(": ") : -1;
  if (cut <= 0) return text;
  return (
    <>
      <strong className="font-semibold">{text.slice(0, cut + 1)}</strong>
      {text.slice(cut + 1)}
    </>
  );
}

export function PrivacySectionBlock({
  section,
  number,
  last = false,
}: {
  section: PrivacySection;
  number: string;
  last?: boolean;
}) {
  return (
    <section
      id={privacySectionId(section.id)}
      aria-labelledby={privacyTitleId(section.id)}
      className={cn(
        "flex scroll-mt-6 flex-col gap-3.5",
        last
          ? "rounded-[34px] bg-card px-5 py-6 min-[760px]:px-8 min-[760px]:py-[30px]"
          : "border-t border-border pt-7 min-[760px]:pt-9",
      )}
    >
      <h2
        id={privacyTitleId(section.id)}
        className="flex items-baseline gap-3.5 font-heading text-2xl leading-[1.05] font-black tracking-[-0.03em] min-[760px]:text-[28px]"
      >
        <span
          aria-hidden="true"
          className="font-mono text-[13px] font-medium tracking-[0.04em] text-muted-foreground"
        >
          {number}
        </span>
        {section.title}
      </h2>
      {section.paragraphs?.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      {section.items && (
        <ul className="flex flex-col gap-2.5">
          {section.items.map((item) => (
            <li key={item} className="flex gap-3.5">
              <span
                aria-hidden="true"
                className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-foreground"
              />
              <span>
                <ItemText sectionId={section.id} text={item} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
