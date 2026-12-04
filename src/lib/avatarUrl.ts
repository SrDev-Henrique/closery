import { initialsOf } from "./names";

// Sementes fixas de arte (não são usuários): a figura de cada vazio. `vazio-lilac` é a das listas de
// Passagens; `vazio-itens` e `vazio-turnos` são as da passagem de turno (sem itens, sem turnos).
export const AVATAR_ART_SEEDS = [
  "vazio-lilac",
  "vazio-itens",
  "vazio-turnos",
] as const;

// Formato aceito pela rota. Ids de usuário (uuid ou 32 caracteres), as
// sementes de arte e os ids das pessoas da demo (`demo-nome.sobrenome`) cabem;
// o resto é 400 e nunca chega ao banco. O ponto só vale no meio e sozinho:
// nada de ponto no começo nem `..`, que lembraria um caminho.
export const AVATAR_SEED_PATTERN =
  /^[A-Za-z0-9_-](?:[A-Za-z0-9_-]|\.(?!\.)){0,63}$/;

// Caminho versionado: o `v2` muda se o estilo ou o jeito de desenhar o avatar mudar. O `v1` desenhava
// o avatar pela semente (o id) e saía com cache imutável nos navegadores: a v2 desenha pela combinação
// que a pessoa montou (ou pelas iniciais) e revalida a cada uso.
//
// `version` é opcional: vira `?v=<versão>`, que a rota ignora. Serve só para trocar o `src` de quem já
// está na tela quando o avatar muda (a sidebar e o "Seu perfil" depois de salvar na Conta): com a mesma
// URL o navegador não pede a imagem de novo e ela ficaria velha até recarregar.
export function avatarUrl(seed: string, version?: string): string {
  if (seed.trim() === "") {
    throw new Error("avatarUrl: a semente não pode ser vazia");
  }
  const path = `/api/avatar/v2/${encodeURIComponent(seed)}`;
  return version === undefined || version === ""
    ? path
    : `${path}?v=${encodeURIComponent(version)}`;
}

// O que identifica a IMAGEM de uma pessoa, para o `?v=` do `avatarUrl`: a combinação montada (rosto +
// fundo) ou, sem avatar, as iniciais do nome (o SVG de iniciais só depende delas). Muda quando a imagem
// muda e só então: salvar o mesmo avatar não troca o `src` nem refaz o pedido.
export function avatarVersionOf(
  name: string,
  avatarFace: unknown,
  avatarBg: unknown,
): string {
  if (typeof avatarFace === "string" && typeof avatarBg === "string") {
    return `${avatarFace}-${avatarBg}`;
  }
  return `i-${initialsOf(name)}`;
}
