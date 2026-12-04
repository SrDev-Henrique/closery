import { describe, expect, it } from "vitest";

import {
  DEMO_EMAIL_DOMAIN,
  DEMO_VISITOR_EMAIL,
  DEMO_VISITOR_NAME,
  isDemoEmail,
} from "@/features/demo/constants";
import { comboFromStored } from "@/lib/avatarParts";
import { DEMO_SECTORS } from "./catalog";
import {
  DEMO_EMPLOYEES,
  DEMO_PEOPLE,
  DEMO_VISITOR,
  demoEmailOf,
  demoIdOf,
  demoPersonBySlug,
} from "./people";

describe("as pessoas do mundo inventado", () => {
  it("são 8 funcionários e o visitante", () => {
    expect(DEMO_EMPLOYEES).toHaveLength(8);
    expect(DEMO_PEOPLE).toHaveLength(9);
    expect(DEMO_PEOPLE.at(-1)).toBe(DEMO_VISITOR);
  });

  it("todos os e-mails estão no domínio reservado e nenhum é um domínio real", () => {
    for (const person of DEMO_PEOPLE) {
      const email = demoEmailOf(person);
      expect(email.endsWith(`@${DEMO_EMAIL_DOMAIN}`)).toBe(true);
      expect(isDemoEmail(email)).toBe(true);
      expect(email.split("@")[1]).toBe("closery-demo.example");
    }
    expect(DEMO_EMAIL_DOMAIN.endsWith(".example")).toBe(true);
  });

  it("o visitante usa o e-mail e o nome fixos, é administrador sem setor", () => {
    expect(demoEmailOf(DEMO_VISITOR)).toBe(DEMO_VISITOR_EMAIL);
    expect(DEMO_VISITOR.name).toBe(DEMO_VISITOR_NAME);
    expect(DEMO_VISITOR.role).toBe("admin");
    expect(DEMO_VISITOR.sectorKey).toBeNull();
  });

  it("e-mails, slugs, ids e nomes não se repetem", () => {
    for (const pick of [
      demoEmailOf,
      demoIdOf,
      (person: (typeof DEMO_PEOPLE)[number]) => person.slug,
      (person: (typeof DEMO_PEOPLE)[number]) => person.name,
    ]) {
      const values = DEMO_PEOPLE.map(pick);
      expect(new Set(values).size).toBe(values.length);
    }
  });

  it("um ou dois funcionários são administradores; operador sempre tem setor, administrador nunca", () => {
    const admins = DEMO_EMPLOYEES.filter((person) => person.role === "admin");
    expect(admins.length).toBeGreaterThanOrEqual(1);
    expect(admins.length).toBeLessThanOrEqual(2);
    const sectorKeys = new Set(DEMO_SECTORS.map((sector) => sector.key));
    for (const person of DEMO_PEOPLE) {
      if (person.role === "operator") {
        expect(sectorKeys.has(person.sectorKey ?? "")).toBe(true);
      } else {
        expect(person.sectorKey).toBeNull();
      }
    }
    // Cada setor tem ao menos dois operadores: um entrega e o outro recebe.
    for (const sector of DEMO_SECTORS) {
      const operators = DEMO_EMPLOYEES.filter(
        (person) => person.sectorKey === sector.key,
      );
      expect(operators.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("cada avatar é válido no catálogo do app e a combinação (rosto + fundo) é única", () => {
    for (const person of DEMO_PEOPLE) {
      expect(
        comboFromStored(person.avatar.face, person.avatar.bg),
        person.slug,
      ).not.toBeNull();
    }
    const combos = DEMO_PEOPLE.map(
      (person) => `${person.avatar.face}/${person.avatar.bg}`,
    );
    expect(new Set(combos).size).toBe(combos.length);
  });

  it("demoPersonBySlug acha pelo slug e lança num slug que não existe", () => {
    expect(demoPersonBySlug("helena.marques").role).toBe("admin");
    expect(() => demoPersonBySlug("ninguem")).toThrow(
      "pessoa da demo inexistente",
    );
  });
});
