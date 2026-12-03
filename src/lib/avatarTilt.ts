/** Inclinação estável por linha (−4° a 4°), derivada da chave: nunca `Math.random()`. */
export function avatarTilt(key: string): string {
  let hash = 0;
  for (let index = 0; index < key.length; index++) {
    hash = (hash * 31 + key.charCodeAt(index)) | 0;
  }
  const tenths = (hash >>> 0) % 81;
  return `${(tenths - 40) / 10}deg`;
}
