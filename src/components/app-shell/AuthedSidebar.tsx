import { AppSidebar } from "@/components/app-shell/AppSidebar";
import { requireUser } from "@/lib/auth/session";
import { avatarUrl } from "@/lib/avatarUrl";

// Lê a sessão no servidor, por isso vive atrás de <Suspense> no layout.
// O avatar é a URL da rota `/api/avatar/v2/<id>`: desenha o que a pessoa montou
// (ou as iniciais) e acompanha a edição do perfil. A semente é o id. O portão aceita o perfil por
// completar: quem acabou de criar a conta passa pelo /bem-vindo (passkey) dentro deste layout antes
// da tela de Configurar perfil; cada página decide por conta própria se redireciona. O `?v=` (versão do
// avatar) troca o `src` quando a pessoa edita o avatar na Conta: com a mesma URL a imagem da sidebar
// ficaria velha. O mesmo vale para a configuração inicial por concluir (o primeiro administrador passa pelo
// /bem-vindo antes da tela de Configuração): quem redireciona é a página, nunca o shell.
export async function AuthedSidebar() {
  const authz = await requireUser({
    allowIncompleteProfile: true,
    allowIncompleteSetup: true,
  });

  return (
    <AppSidebar
      isAdmin={authz.role === "admin"}
      userName={authz.name}
      userEmail={authz.email}
      avatarSrc={avatarUrl(authz.userId, authz.avatarVersion)}
    />
  );
}
