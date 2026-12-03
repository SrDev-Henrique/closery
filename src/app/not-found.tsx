import { ErrorHomeLink, ErrorState } from "@/components/app-shell/ErrorState";
import { PublicHeader } from "@/components/app-shell/PublicHeader";

// URL sem rota (e o `notFound()` de quem está fora do shell): o cabeçalho público e o `<main>` da página.
// Dentro do shell o 404 é o de `(app)/not-found.tsx`, sem `<main>` próprio.
export default function NotFound() {
  return (
    <>
      <PublicHeader />
      <ErrorState
        placement="public"
        code="404"
        title="Página não encontrada"
        action={<ErrorHomeLink />}
      />
    </>
  );
}
