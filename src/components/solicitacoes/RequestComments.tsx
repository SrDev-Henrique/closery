import { ChevronUp } from "lucide-react";

import {
  UserAvatar,
  type UserAvatarSize,
} from "@/components/app-shell/UserAvatar";
import { buttonVariants } from "@/components/ui/button";
import { formatDateAtTimeBR } from "@/features/handovers/saoPaulo";
import type { RequestCommentsPage } from "@/features/requests/types";
import { avatarTilt } from "@/lib/avatarTilt";
import { avatarUrl } from "@/lib/avatarUrl";
import { formatDateTimeBR } from "@/lib/dateTime";
import { cn } from "@/lib/utils";

import { CommentComposer } from "./CommentComposer";
import { DeleteCommentButton } from "./DeleteCommentButton";
import { ScrollToHash } from "./ScrollToHash";

type Style = {
  Heading: "h2" | "h3";
  avatarSize: UserAvatarSize;
  section: string;
  heading: string;
  empty: string;
  item: string;
  column: string;
  header: string;
  byline: string;
  author: string;
  time: string;
  eyebrow: string;
  body: string;
};

// A pele de cada tela (README #5 §3 e #4 §8.6), em classes inteiras. O texto que o protótipo deixa sem
// `line-height` usa `leading-[normal]` depois do `text-*`. O `time` e o nome ficam em nós próprios (o E2E
// e os testes procuram o texto de cada um).
const LAYOUT = {
  page: {
    Heading: "h2",
    avatarSize: 44,
    section: "flex scroll-mt-6 flex-col gap-3.5",
    heading:
      "font-heading text-[24px] leading-[normal] font-black tracking-[-0.02em] tabular-nums",
    empty: "text-[15px] text-muted-foreground",
    item: "flex gap-3.5 rounded-3xl bg-accent px-[18px] py-4",
    column: "flex min-w-0 flex-1 flex-col gap-[5px]",
    header:
      "flex min-h-7 flex-wrap items-center justify-between gap-x-2.5 gap-y-1",
    byline: "flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-1",
    author: "font-heading text-[15.5px] leading-[normal] font-bold",
    time: "font-mono text-[12px] leading-[normal] font-medium text-muted-foreground tabular-nums",
    eyebrow:
      "inline-flex h-[22px] w-fit items-center rounded-full bg-card px-[9px] font-mono text-[11px] leading-[normal] font-medium tracking-[0.04em] text-muted-foreground uppercase",
    body: "text-[15.5px] leading-[1.55] break-words whitespace-pre-wrap text-pretty",
  },
  sheet: {
    Heading: "h3",
    avatarSize: 36,
    section: "flex flex-col gap-3",
    heading:
      "font-heading text-[19px] leading-[normal] font-bold tracking-[-0.01em] tabular-nums",
    empty: "text-[14.5px] text-muted-foreground",
    item: "flex gap-3 rounded-[22px] bg-accent px-4 py-3.5",
    column: "flex min-w-0 flex-1 flex-col gap-1",
    header: "flex flex-wrap items-baseline justify-between gap-x-2.5 gap-y-1",
    byline: "min-w-0 text-[14px] leading-[normal]",
    author: "font-heading font-bold",
    time: "font-mono text-[12px] leading-[normal] font-medium text-muted-foreground tabular-nums",
    eyebrow:
      "font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase",
    body: "text-[14.5px] leading-[1.5] break-words whitespace-pre-wrap text-pretty",
  },
} as const satisfies Record<"page" | "sheet", Style>;

// Comentários (mais antigo primeiro, os últimos N). O motivo de cancelamento
// aparece aqui também, com o rótulo e sem "Apagar". `earlierHref` é um <a>
// comum (sai da interceptação de propósito): a página completa mostra os
// anteriores e a âncora #comentarios leva até esta seção.
export function RequestComments({
  requestId,
  comments,
  canComment,
  earlierHref,
  layout,
}: {
  requestId: string;
  comments: RequestCommentsPage;
  canComment: boolean;
  earlierHref: string | null;
  layout: "page" | "sheet";
}) {
  const style = LAYOUT[layout];
  const Heading = style.Heading;
  return (
    <section
      // O alvo da âncora `#comentarios` do `requestHref`: só a página tem; o preview nunca é alvo.
      id={layout === "page" ? "comentarios" : undefined}
      className={style.section}
    >
      {layout === "page" && <ScrollToHash id="comentarios" />}
      <Heading className={style.heading}>
        {comments.total > 0 ? `Comentários (${comments.total})` : "Comentários"}
      </Heading>
      {earlierHref && (
        <a
          href={earlierHref}
          className={cn(
            buttonVariants({ variant: "accent", size: "pill-sm" }),
            "h-10 w-fit gap-2 pr-4 pl-3 max-md:h-11",
          )}
        >
          <ChevronUp aria-hidden="true" className="size-[15px]" />
          Ver comentários anteriores
        </a>
      )}
      {comments.rows.length === 0 ? (
        <p className={style.empty}>Nenhum comentário ainda.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {comments.rows.map((comment) => (
            <li key={comment.id} className={style.item}>
              <UserAvatar
                src={avatarUrl(comment.authorId)}
                size={style.avatarSize}
                tilt={Number.parseFloat(avatarTilt(comment.id))}
              />
              <div className={style.column}>
                <div className={style.header}>
                  <p className={style.byline}>
                    <span className={style.author}>{comment.authorName}</span>{" "}
                    <time
                      dateTime={comment.createdAt.toISOString()}
                      className={style.time}
                    >
                      {layout === "page"
                        ? formatDateAtTimeBR(comment.createdAt)
                        : formatDateTimeBR(comment.createdAt)}
                    </time>
                  </p>
                  {comment.canDelete && (
                    <DeleteCommentButton
                      commentId={comment.id}
                      createdAt={comment.createdAt}
                      layout={layout}
                    />
                  )}
                </div>
                {comment.isCancelReason && (
                  <span className={style.eyebrow}>Motivo do cancelamento</span>
                )}
                <p className={style.body}>{comment.body}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {canComment && <CommentComposer requestId={requestId} layout={layout} />}
    </section>
  );
}
