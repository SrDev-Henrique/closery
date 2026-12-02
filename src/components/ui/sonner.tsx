"use client";

import {
  CheckIcon,
  CircleAlertIcon,
  InfoIcon,
  Loader2Icon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

import { useTheme } from "@/lib/useTheme";

// Toast em pílula (D, PD-E5). A entrada, a saída e o arrasto continuam os do sonner; aqui só o visual.
// O CSS do sonner tem especificidade maior que a de uma classe (`[data-sonner-toast][data-styled=true]`),
// por isso as propriedades que ele também declara levam `!` (as que ele não declara, como `font-heading`, não). O `z-100!` da lista é o que põe o toast acima do
// véu e do painel do Dialog (`z-50`, SF-E15): o diálogo preso embaixo a 12px cobriria o toast a 24px do fundo.
// As cores vêm das variáveis `--normal-*` do próprio sonner, gravadas no `style` do Toaster (o `style` inline vence as regras por tema dele).
const BOTTOM_OFFSET = "var(--toast-offset, 24px)";
const TOAST_DURATION = 2600;

const TOAST_CLASS =
  "inset-x-0 mx-auto h-auto! min-h-12! w-fit! max-w-full! gap-2.5! rounded-[24px]! border-0! py-2! pr-5! pl-3.5! font-heading text-[15px]! shadow-toast!";
const TITLE_CLASS = "font-bold! leading-[normal]!";
const ICON_CLASS = "m-0! size-6! justify-center! [&_svg]:m-0!";
const ERROR_CLASS = "bg-danger! text-danger-foreground!";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme } = useTheme();

  return (
    <Sonner
      theme={theme}
      className="toaster group z-100!"
      position="bottom-center"
      offset={{ bottom: BOTTOM_OFFSET }}
      mobileOffset={{ bottom: BOTTOM_OFFSET }}
      duration={TOAST_DURATION}
      containerAriaLabel="Notificações"
      icons={{
        success: (
          <span className="grid size-6 place-items-center rounded-full bg-primary-foreground text-primary">
            <CheckIcon className="size-[13px]" strokeWidth={3} />
          </span>
        ),
        error: <CircleAlertIcon className="size-5" />,
        info: <InfoIcon className="size-5" />,
        warning: <TriangleAlertIcon className="size-5" />,
        loading: <Loader2Icon className="size-5 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--primary)",
          "--normal-text": "var(--primary-foreground)",
          "--normal-border": "transparent",
          "--border-radius": "24px",
          "--width": "min(560px, calc(100vw - 32px))",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: TOAST_CLASS,
          title: TITLE_CLASS,
          icon: ICON_CLASS,
          error: ERROR_CLASS,
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
