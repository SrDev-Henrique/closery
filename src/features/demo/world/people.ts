import {
  DEMO_EMAIL_DOMAIN,
  DEMO_VISITOR_EMAIL,
  DEMO_VISITOR_NAME,
} from "@/features/demo/constants";
import type { Role } from "@/lib/roles";

import { demoUserId } from "./ids";

// As pessoas do mundo inventado: nomes e e-mails 100% fictícios, no domínio reservado (`closery-demo.example`, que
// nunca resolve). Nenhuma tem conta de login (só o visitante, e só quando o script grava a senha dele): elas existem
// para assinar passagens, solicitações e comentários.
export type DemoPerson = {
  /** A parte do e-mail antes do `@` e a chave do id. */
  slug: string;
  name: string;
  role: Role;
  /** A chave do setor em `catalog.ts`; `null` para o administrador (vê todos os setores). */
  sectorKey: string | null;
  /** O avatar como o app o grava: a chave do rosto (`hair-eyes-brows-nose-lips-beard-glasses-body`) e o fundo. */
  avatar: { face: string; bg: string };
};

export const DEMO_EMPLOYEES: readonly DemoPerson[] = [
  {
    slug: "helena.marques",
    name: "Helena Marques",
    role: "admin",
    sectorKey: null,
    avatar: { face: "07-02-05-11-14-00-03-12", bg: "c0aede" },
  },
  {
    slug: "otavio.brandao",
    name: "Otávio Brandão",
    role: "admin",
    sectorKey: null,
    avatar: { face: "19-04-09-06-22-05-00-18", bg: "8ecae6" },
  },
  {
    slug: "marina.duarte",
    name: "Marina Duarte",
    role: "operator",
    sectorKey: "uld",
    avatar: { face: "03-01-02-15-08-00-00-04", bg: "ffd5dc" },
  },
  {
    slug: "lucas.farias",
    name: "Lucas Farias",
    role: "operator",
    sectorKey: "uld",
    avatar: { face: "25-03-11-04-27-08-00-21", bg: "c7e9c0" },
  },
  {
    slug: "thiago.pacheco",
    name: "Thiago Pacheco",
    role: "operator",
    sectorKey: "doca",
    avatar: { face: "12-05-07-18-03-00-07-09", bg: "f6e3a1" },
  },
  {
    slug: "larissa.moura",
    name: "Larissa Moura",
    role: "operator",
    sectorKey: "doca",
    avatar: { face: "28-02-13-09-19-00-00-15", bg: "b6e3f4" },
  },
  {
    slug: "gustavo.cardoso",
    name: "Gustavo Cardoso",
    role: "operator",
    sectorKey: "patio",
    avatar: { face: "16-04-03-13-25-11-02-07", bg: "f6b48f" },
  },
  {
    slug: "camila.rocha",
    name: "Camila Rocha",
    role: "operator",
    sectorKey: "patio",
    avatar: { face: "09-03-06-20-11-00-00-24", bg: "f2a7c3" },
  },
];

// O visitante: a conta fixa do "Entrar como visitante". Administrador, sem setor, com o perfil completo; a única do
// mundo inventado que ganha uma conta de login (e-mail e senha), gravada pelo `demo:seed`.
export const DEMO_VISITOR: DemoPerson = {
  slug: DEMO_VISITOR_EMAIL.slice(0, DEMO_VISITOR_EMAIL.indexOf("@")),
  name: DEMO_VISITOR_NAME,
  role: "admin",
  sectorKey: null,
  avatar: { face: "22-01-10-02-30-00-09-02", bg: "9fd8cb" },
};

/** Os funcionários e o visitante: todas as contas do mundo inventado. */
export const DEMO_PEOPLE: readonly DemoPerson[] = [
  ...DEMO_EMPLOYEES,
  DEMO_VISITOR,
];

export function demoEmailOf(person: DemoPerson): string {
  return `${person.slug}@${DEMO_EMAIL_DOMAIN}`;
}

export function demoIdOf(person: DemoPerson): string {
  return demoUserId(person.slug);
}

/** A pessoa pelo `slug`; lança se não existe (um erro de digitação nos dados nunca passa em silêncio). */
export function demoPersonBySlug(slug: string): DemoPerson {
  const found = DEMO_PEOPLE.find((person) => person.slug === slug);
  if (!found) throw new Error(`pessoa da demo inexistente: ${slug}`);
  return found;
}
