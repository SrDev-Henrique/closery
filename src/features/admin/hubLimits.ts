// O limite do hub de /admin que a consulta (`hub.ts`, `server-only`) e o cartão da Equipe (`AdminHubAsides`, um
// componente de tela, sem código de banco) leem: mora num módulo sem `server-only`, que os dois lados importam.
export const HUB_TEAM_AVATARS = 6;
