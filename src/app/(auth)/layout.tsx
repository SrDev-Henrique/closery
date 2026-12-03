import { PublicHeader } from "@/components/app-shell/PublicHeader";

// Casco das telas de acesso (Entrar, Redefinir senha, Convite), fora do shell. O cabeçalho público em cima
// e UM `<main>` com a altura restante: as páginas e os componentes de `components/auth` NÃO têm `<main>`
// próprio. O `<main>` é uma coluna flex de no máximo 1120px, centrada: quem quer centralizar na vertical
// (`AuthColumns` a partir de 960px, `AuthSingleColumn` a partir de 760px) usa `my-auto` dentro dela.
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col">
        {children}
      </main>
    </div>
  );
}
