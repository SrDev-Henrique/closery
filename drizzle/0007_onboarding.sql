CREATE TABLE "operation_settings" (
	"id" text PRIMARY KEY DEFAULT 'operation' NOT NULL,
	"setup_completed_at" timestamp,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "operation_settings_singleton" CHECK ("operation_settings"."id" = 'operation')
);--> statement-breakpoint
INSERT INTO "operation_settings" ("id", "setup_completed_at", "updated_at")
SELECT
	'operation',
	CASE WHEN EXISTS (SELECT 1 FROM "sector") THEN (now() AT TIME ZONE 'UTC') ELSE NULL END,
	(now() AT TIME ZONE 'UTC');
-- Editada à mão depois do db:generate: o SQL gerado só criava a tabela. Passos: (1) a tabela da configuração da
-- operação, de uma linha só (o CHECK recusa qualquer id que não seja 'operation'); (2) a linha única, no mesmo
-- instante da migração: nos bancos que já têm algum setor (a operação já estava configurada à mão, pelo painel de
-- administração) o `setup_completed_at` vale agora, em UTC como `user.profile_completed_at` (0006), e nenhum
-- administrador é levado à configuração inicial; num banco vazio (a produção nasce assim) fica nulo, e o primeiro
-- administrador a conclui em /configuracao. O estado final é o do schema, então drizzle/meta/0007_snapshot.json
-- (gerado do schema) continua correto sem edição.
