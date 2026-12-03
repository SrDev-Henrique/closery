import { describe, expect, it } from "vitest";

import { type Authz, canAccessSector, isAdmin, toAuthz } from "./authz";

const SECTOR_A = "11111111-1111-4111-8111-111111111111";
const SECTOR_B = "22222222-2222-4222-8222-222222222222";

const BASE = { id: "u1", name: "Pessoa Um", email: "um@example.com" };

describe("toAuthz", () => {
  it("admin vira Authz com sectorId null", () => {
    expect(toAuthz({ ...BASE, role: "admin", sectorId: null })).toEqual({
      userId: "u1",
      name: "Pessoa Um",
      email: "um@example.com",
      role: "admin",
      sectorId: null,
    });
  });

  it("admin com setor gravado no banco continua sem setor (admin vê todos)", () => {
    expect(
      toAuthz({ ...BASE, role: "admin", sectorId: SECTOR_A })?.sectorId,
    ).toBe(null);
  });

  it("operador com setor mantém o setor", () => {
    expect(toAuthz({ ...BASE, role: "operator", sectorId: SECTOR_A })).toEqual({
      userId: "u1",
      name: "Pessoa Um",
      email: "um@example.com",
      role: "operator",
      sectorId: SECTOR_A,
    });
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["string vazia", ""],
  ])("operador com sectorId %s → null", (_label, sectorId) => {
    expect(toAuthz({ ...BASE, role: "operator", sectorId })).toBeNull();
  });

  it("operador com sectorId que não é string → null", () => {
    expect(toAuthz({ ...BASE, role: "operator", sectorId: 42 })).toBeNull();
  });

  it("desativado (Date) → null, mesmo sendo admin", () => {
    expect(
      toAuthz({
        ...BASE,
        role: "admin",
        sectorId: null,
        deactivatedAt: new Date(0),
      }),
    ).toBeNull();
  });

  it("desativado (string ISO) → null", () => {
    expect(
      toAuthz({
        ...BASE,
        role: "operator",
        sectorId: SECTOR_A,
        deactivatedAt: "2026-11-20T00:00:00.000Z",
      }),
    ).toBeNull();
  });

  it("deactivatedAt null ou ausente não desativa", () => {
    expect(
      toAuthz({ ...BASE, role: "admin", sectorId: null, deactivatedAt: null }),
    ).not.toBeNull();
    expect(toAuthz({ ...BASE, role: "admin", sectorId: null })).not.toBeNull();
  });

  it.each([
    ["superuser"],
    ["ADMIN"],
    [""],
    [null],
    [undefined],
    [1],
    [{ toString: () => "admin" }],
  ])("role desconhecido (%j) → null", (role) => {
    expect(toAuthz({ ...BASE, role, sectorId: SECTOR_A })).toBeNull();
  });

  it("sem role → null", () => {
    expect(toAuthz({ ...BASE, sectorId: SECTOR_A })).toBeNull();
  });

  it.each([null, undefined])("user %s → null", (user) => {
    expect(toAuthz(user)).toBeNull();
  });

  describe("perfil por completar (profileCompletedAt)", () => {
    it("sem o campo na sessão, o Authz não ganha profileCompleted (ausente = completo)", () => {
      const authz = toAuthz({ ...BASE, role: "admin", sectorId: null });
      expect(authz).not.toBeNull();
      expect(authz).not.toHaveProperty("profileCompleted");
    });

    it("nulo = perfil por completar (false), para admin e para operador", () => {
      expect(
        toAuthz({
          ...BASE,
          role: "admin",
          sectorId: null,
          profileCompletedAt: null,
        })?.profileCompleted,
      ).toBe(false);
      expect(
        toAuthz({
          ...BASE,
          role: "operator",
          sectorId: SECTOR_A,
          profileCompletedAt: null,
        })?.profileCompleted,
      ).toBe(false);
    });

    it.each([
      ["Date", new Date("2026-12-03T10:00:00Z")],
      ["string ISO", "2026-12-03T10:00:00.000Z"],
    ])("data (%s) = perfil completo (true)", (_label, profileCompletedAt) => {
      expect(
        toAuthz({
          ...BASE,
          role: "operator",
          sectorId: SECTOR_A,
          profileCompletedAt,
        })?.profileCompleted,
      ).toBe(true);
    });

    it("o campo não muda o resto do Authz nem libera quem seria recusado", () => {
      expect(
        toAuthz({
          ...BASE,
          role: "operator",
          sectorId: SECTOR_A,
          profileCompletedAt: null,
        }),
      ).toEqual({
        userId: "u1",
        name: "Pessoa Um",
        email: "um@example.com",
        role: "operator",
        sectorId: SECTOR_A,
        profileCompleted: false,
      });
      // Desativado e operador sem setor continuam recusados, completo ou não.
      expect(
        toAuthz({
          ...BASE,
          role: "admin",
          sectorId: null,
          deactivatedAt: new Date(0),
          profileCompletedAt: new Date(),
        }),
      ).toBeNull();
      expect(
        toAuthz({
          ...BASE,
          role: "operator",
          sectorId: null,
          profileCompletedAt: new Date(),
        }),
      ).toBeNull();
    });
  });
});

describe("toAuthz: versão do avatar (avatarVersion)", () => {
  it("sem os campos do avatar na sessão, o Authz não ganha avatarVersion", () => {
    const authz = toAuthz({ ...BASE, role: "admin", sectorId: null });
    expect(authz).not.toHaveProperty("avatarVersion");
    // Só um dos dois campos também não conta: a versão precisa dos dois.
    expect(
      toAuthz({ ...BASE, role: "admin", sectorId: null, avatarFace: null }),
    ).not.toHaveProperty("avatarVersion");
  });

  it("com avatar, a versão é o rosto e o fundo; sem avatar, as iniciais", () => {
    expect(
      toAuthz({
        ...BASE,
        role: "operator",
        sectorId: SECTOR_A,
        avatarFace: "11-03-08-02-20-00-00-06",
        avatarBg: "ffd5dc",
      })?.avatarVersion,
    ).toBe("11-03-08-02-20-00-00-06-ffd5dc");
    expect(
      toAuthz({
        ...BASE,
        role: "operator",
        sectorId: SECTOR_A,
        avatarFace: null,
        avatarBg: null,
      })?.avatarVersion,
    ).toBe("i-PU");
  });

  it("a versão muda quando a combinação muda e não muda quando só o nome muda (com avatar)", () => {
    const of = (name: string, avatarBg: string) =>
      toAuthz({
        ...BASE,
        name,
        role: "admin",
        sectorId: null,
        avatarFace: "11-03-08-02-20-00-00-06",
        avatarBg,
      })?.avatarVersion;
    expect(of("Pessoa Um", "ffd5dc")).toBe(of("Outro Nome", "ffd5dc"));
    expect(of("Pessoa Um", "ffd5dc")).not.toBe(of("Pessoa Um", "c0aede"));
  });

  it("a versão não libera quem seria recusado", () => {
    expect(
      toAuthz({
        ...BASE,
        role: "admin",
        sectorId: null,
        deactivatedAt: new Date(0),
        avatarFace: null,
        avatarBg: null,
      }),
    ).toBeNull();
  });
});

describe("isAdmin", () => {
  const admin: Authz = {
    userId: "a",
    name: "A",
    email: "a@example.com",
    role: "admin",
    sectorId: null,
  };
  const operator: Authz = { ...admin, role: "operator", sectorId: SECTOR_A };

  it("é true só para admin", () => {
    expect(isAdmin(admin)).toBe(true);
    expect(isAdmin(operator)).toBe(false);
  });

  describe("canAccessSector", () => {
    it("admin acessa qualquer setor", () => {
      expect(canAccessSector(admin, SECTOR_A)).toBe(true);
      expect(canAccessSector(admin, SECTOR_B)).toBe(true);
    });

    it("operador acessa só o próprio setor", () => {
      expect(canAccessSector(operator, SECTOR_A)).toBe(true);
      expect(canAccessSector(operator, SECTOR_B)).toBe(false);
    });

    it("operador não acessa setor vazio", () => {
      expect(canAccessSector(operator, "")).toBe(false);
    });

    it("operador sem setor (estado inválido) não acessa nada", () => {
      const broken: Authz = { ...operator, sectorId: null };
      expect(canAccessSector(broken, SECTOR_A)).toBe(false);
      expect(canAccessSector(broken, "")).toBe(false);
    });
  });
});
