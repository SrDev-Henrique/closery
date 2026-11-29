import Link from "next/link";

import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { buttonVariants } from "@/components/ui/button";

export function EmptyState({
  title,
  description,
  action,
  visual = "default",
  avatarSrc,
}: {
  title: string;
  description?: string;
  action?: { label: string; href: string };
  // `card` é o vazio do histórico de Passagens: cartão grande com avatar genérico.
  visual?: "default" | "card";
  // Gerado no servidor por quem chama: este componente também é usado em client.
  avatarSrc?: string;
}) {
  if (visual === "card") {
    return (
      <div className="flex flex-col items-start gap-3 rounded-[32px] bg-card p-8 max-md:p-5.5">
        {avatarSrc !== undefined && (
          <UserAvatar src={avatarSrc} size={84} tilt={-5} />
        )}
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-[28px] leading-[1.1] font-black tracking-[-0.02em]">
            {title}
          </h2>
          {description && (
            <p className="text-[15px] leading-[normal] text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {action && (
          <Link
            href={action.href}
            className="inline-flex h-12 items-center justify-center rounded-full bg-primary px-5 font-heading text-base leading-[normal] font-bold text-primary-foreground outline-none focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {action.label}
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-medium">{title}</h2>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action && (
        <Link
          href={action.href}
          className={buttonVariants({ variant: "outline" })}
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
