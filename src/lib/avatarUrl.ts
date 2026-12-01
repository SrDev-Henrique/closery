// Sementes fixas de arte (não são usuários): a figura de cada vazio. `vazio-lilac` é a das listas de
// Passagens; `vazio-itens` e `vazio-turnos` são as da passagem de turno (sem itens, sem turnos).
export const AVATAR_ART_SEEDS = [
  "vazio-lilac",
  "vazio-itens",
  "vazio-turnos",
] as const;

// Formato aceito pela rota. Ids de usuário (uuid ou 32 caracteres) e as
// sementes de arte cabem; o resto é 400 e nunca chega ao banco.
export const AVATAR_SEED_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

// Caminho versionado: o `v1` muda se o estilo do avatar mudar.
export function avatarUrl(seed: string): string {
  if (seed.trim() === "") {
    throw new Error("avatarUrl: a semente não pode ser vazia");
  }
  return `/api/avatar/v1/${encodeURIComponent(seed)}`;
}
