import { ErrorHomeLink, ErrorState } from "@/components/app-shell/ErrorState";

// notFound() de uma página de (app) (inclusive o requireAdmin do operador)
// renderiza aqui, dentro do shell. O not-found da raiz já aparecia ali, mas com
// o <main> dele dentro do <main> do SidebarInset; este não tem <main> (o
// `ErrorState` de `placement="app"` é um <div>). URL sem rota continua no
// not-found da raiz, com status 404.
export default function AppNotFound() {
  return (
    <ErrorState
      code="404"
      title="Página não encontrada"
      action={<ErrorHomeLink />}
    />
  );
}
