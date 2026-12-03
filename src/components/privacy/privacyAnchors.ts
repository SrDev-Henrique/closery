// O `id` do elemento de cada seção da página de privacidade: o destino do índice ("Nesta página") e o
// prefixo do `id` do título (`<section aria-labelledby>`). Um arquivo só para a página (servidor) e o
// índice (cliente) não divergirem.
export function privacySectionId(sectionId: string): string {
  return `privacidade-${sectionId}`;
}

export function privacyTitleId(sectionId: string): string {
  return `${privacySectionId(sectionId)}-titulo`;
}
