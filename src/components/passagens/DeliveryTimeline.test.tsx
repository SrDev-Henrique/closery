import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { avatarUrl } from "@/lib/avatarUrl";
import { spDate } from "../../../test/clock";
import { DeliveryTimeline } from "./DeliveryTimeline";

const BRUNO = { name: "Bruno Teste", avatarSrc: avatarUrl("u-bruno") };
const CARLA = { name: "Carla Teste", avatarSrc: avatarUrl("u-carla") };
const DELIVERED_AT = spDate("2026-11-26", "21:52");
const CONFIRMED_AT = spDate("2026-11-26", "22:06");

function renderTimeline(
  props: Partial<Parameters<typeof DeliveryTimeline>[0]> = {},
) {
  return render(
    <DeliveryTimeline
      deliveredBy={BRUNO}
      deliveredAt={DELIVERED_AT}
      confirmedBy={null}
      confirmedAt={null}
      confirmationNote={null}
      {...props}
    />,
  );
}

const confirmed = {
  confirmedBy: CARLA,
  confirmedAt: CONFIRMED_AT,
} as const;

function avatars(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>('[data-slot="user-avatar"]'),
  );
}

describe("DeliveryTimeline", () => {
  it("aguardando: o passo de entrega com o texto e o recebimento tracejado com o texto de espera", () => {
    renderTimeline();

    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0] as HTMLElement).getByText("Entregue")).toHaveClass(
      "font-mono",
      "uppercase",
    );
    expect(
      within(rows[0] as HTMLElement).getByText(
        "Entregue por Bruno Teste em 26/11/2026 às 21:52.",
      ),
    ).toBeInTheDocument();
    expect(
      within(rows[1] as HTMLElement).getByText("Recebimento"),
    ).toBeInTheDocument();
    expect(
      within(rows[1] as HTMLElement).getByText("Aguardando recebimento."),
    ).toHaveClass("text-muted-foreground");
    expect(screen.queryByText(/Recebido por/)).not.toBeInTheDocument();
  });

  it("aguardando: só um avatar (quem entregou), inclinado −4°", () => {
    renderTimeline();

    expect(avatars()).toHaveLength(1);
    expect(avatars()[0]?.style.transform).toBe("rotate(-4deg)");
    expect(avatars()[0]?.querySelector("img")).toHaveAttribute(
      "src",
      "/api/avatar/v2/u-bruno",
    );
  });

  it("confirmada: 'Recebido por {nome} em {data} às {hora}.' e o avatar de quem recebeu, inclinado +3°", () => {
    renderTimeline(confirmed);

    expect(
      screen.getByText("Recebido por Carla Teste em 26/11/2026 às 22:06."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Aguardando recebimento."),
    ).not.toBeInTheDocument();
    expect(avatars()).toHaveLength(2);
    expect(avatars()[1]?.style.transform).toBe("rotate(3deg)");
    expect(avatars()[1]?.querySelector("img")).toHaveAttribute(
      "src",
      "/api/avatar/v2/u-carla",
    );
  });

  it("a observação do recebimento vai num bloco accent de raio 16, com o prefixo de sempre", () => {
    renderTimeline({
      ...confirmed,
      confirmationNote: "Conferido com a doca norte.",
    });

    expect(
      screen.getByText(
        "Observação do recebimento: Conferido com a doca norte.",
      ),
    ).toHaveClass("rounded-[16px]", "bg-accent", "whitespace-pre-wrap");
  });

  it("sem observação (nula ou vazia) não escreve o bloco", () => {
    const { unmount } = renderTimeline({
      ...confirmed,
      confirmationNote: null,
    });
    expect(
      screen.queryByText(/Observação do recebimento:/),
    ).not.toBeInTheDocument();
    unmount();

    renderTimeline({ ...confirmed, confirmationNote: "" });
    expect(
      screen.queryByText(/Observação do recebimento:/),
    ).not.toBeInTheDocument();
  });

  it("observação só existe com recebimento: aguardando ignora o texto", () => {
    renderTimeline({ confirmationNote: "Sobrou texto de uma passagem antiga" });

    expect(
      screen.queryByText(/Observação do recebimento:/),
    ).not.toBeInTheDocument();
  });

  it("pessoa sem avatar (sem id): o marcador é um tile neutro, nunca um avatar vazio", () => {
    renderTimeline({
      ...confirmed,
      deliveredBy: { name: "Bruno Teste", avatarSrc: null },
      confirmedBy: { name: "Carla Teste", avatarSrc: null },
    });

    expect(avatars()).toHaveLength(0);
    expect(
      document.querySelectorAll('[data-slot="timeline-marker-fallback"]'),
    ).toHaveLength(2);
    expect(
      screen.getByText("Entregue por Bruno Teste em 26/11/2026 às 21:52."),
    ).toBeInTheDocument();
  });

  it("recebimento sem pessoa (removida): 'Recebido por — em …' e o tile neutro", () => {
    renderTimeline({ confirmedBy: null, confirmedAt: CONFIRMED_AT });

    expect(
      screen.getByText("Recebido por — em 26/11/2026 às 22:06."),
    ).toBeInTheDocument();
    expect(avatars()).toHaveLength(1);
  });

  it("a hora é a de São Paulo mesmo depois da meia-noite UTC", () => {
    renderTimeline({ deliveredAt: spDate("2026-11-26", "23:30") });

    expect(
      screen.getByText("Entregue por Bruno Teste em 26/11/2026 às 23:30."),
    ).toBeInTheDocument();
  });

  it("limite: nome de pessoa muito longo quebra linha dentro do rail", () => {
    const name = "Pessoa Com Um Nome Extremamente Comprido Sem Espaços"
      .replace(/ /g, "")
      .repeat(3);
    renderTimeline({ deliveredBy: { name, avatarSrc: null } });

    expect(
      screen.getByText(`Entregue por ${name} em 26/11/2026 às 21:52.`),
    ).toHaveClass("break-words");
  });

  it("é uma lista ordenada de dois passos e usa só tokens de cor", () => {
    const { container } = renderTimeline(confirmed);

    expect(screen.getByRole("list").tagName).toBe("OL");
    expect(container.innerHTML).not.toMatch(
      /\b(?:text|bg|border)-(?:red|green|blue|yellow|orange|amber|slate|gray)-\d/,
    );
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
