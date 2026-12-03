import { openE2eDb, setSetupCompletedAt } from "./db";

// Roda uma vez, com o banco (PGlite) e o app já no ar, antes de qualquer spec.
//
// A configuração inicial da operação nasce por concluir no banco migrado e vazio (migração 0007), e todo
// administrador com ela por concluir é levado a /configuracao por qualquer rota. Os specs de antes dessa
// tela criam administradores esperando o Início (ou o painel), então partem de uma operação já configurada.
// Marcar aqui, num lugar só, é o que impede cada spec novo (e cada `signUpAdmin`) de esquecer disso; o
// e2e/onboarding.spec.ts reabre a configuração por conta própria, só durante os testes dele, e a devolve
// concluída no fim.
export default async function globalSetup() {
  const { pool, db } = openE2eDb();
  try {
    await setSetupCompletedAt(db, new Date());
  } finally {
    await pool.end();
  }
}
