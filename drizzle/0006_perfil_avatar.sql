ALTER TABLE "user" ADD COLUMN "avatar_face" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "avatar_bg" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "profile_completed_at" timestamp;--> statement-breakpoint
WITH "faces" AS (
	SELECT
		"user"."id",
		"user"."created_at",
		(
			lpad((1 + get_byte("hash"."h", 0) % 30)::text, 2, '0') || '-' ||
			lpad((1 + get_byte("hash"."h", 1) % 5)::text, 2, '0') || '-' ||
			lpad((1 + get_byte("hash"."h", 2) % 13)::text, 2, '0') || '-' ||
			lpad((1 + get_byte("hash"."h", 3) % 20)::text, 2, '0') || '-' ||
			lpad((1 + get_byte("hash"."h", 4) % 30)::text, 2, '0') || '-' ||
			lpad((CASE WHEN get_byte("hash"."h", 5) % 2 = 0 THEN 0 ELSE 1 + get_byte("hash"."h", 6) % 12 END)::text, 2, '0') || '-' ||
			lpad((CASE WHEN get_byte("hash"."h", 7) % 2 = 0 THEN 0 ELSE 1 + get_byte("hash"."h", 8) % 11 END)::text, 2, '0') || '-' ||
			lpad((1 + get_byte("hash"."h", 9) % 25)::text, 2, '0')
		) AS "face"
	FROM "user"
	CROSS JOIN LATERAL (SELECT decode(md5("user"."id"), 'hex') AS "h") AS "hash"
), "ranked" AS (
	SELECT
		"id",
		"face",
		row_number() OVER (PARTITION BY "face" ORDER BY "created_at", "id") - 1 AS "pos"
	FROM "faces"
)
UPDATE "user" SET
	"avatar_face" = "ranked"."face",
	"avatar_bg" = (ARRAY['b6e3f4', 'c0aede', 'd1d4f9', 'ffd5dc', 'ffdfbf', 'c7e9c0', 'f6e3a1', 'e8e4dc', '8ecae6', 'b3a6e6', 'f2a7c3', 'f6b48f', 'a7d49b', '9fd8cb', 'e6ccb2', 'cfd8dc'])[(((get_byte(decode(md5("ranked"."face"), 'hex'), 0) % 16) + "ranked"."pos") % 16) + 1]
FROM "ranked"
WHERE "user"."id" = "ranked"."id";--> statement-breakpoint
UPDATE "user" SET "profile_completed_at" = (now() AT TIME ZONE 'UTC');--> statement-breakpoint
CREATE UNIQUE INDEX "user_avatar_combo_unique" ON "user" USING btree ("avatar_face","avatar_bg");--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_avatar_both_or_none" CHECK (("user"."avatar_face" is null) = ("user"."avatar_bg" is null));--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_avatar_face_format" CHECK ("user"."avatar_face" is null or "user"."avatar_face" ~ '^[0-9]{2}(-[0-9]{2}){7}$');--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_avatar_bg_format" CHECK ("user"."avatar_bg" is null or "user"."avatar_bg" ~ '^[0-9a-f]{6}$');
-- Editada à mão depois do db:generate: o SQL gerado só criava as colunas, o índice e os CHECKs. Passos:
-- (1) colunas anuláveis; (2) preenchimento ÚNICO de rosto e fundo para quem já existe: o rosto sai dos bytes
-- do md5(id) (cabelo, olhos, sobrancelhas, nariz, boca, barba, óculos e roupa, na ordem de src/lib/avatarParts.ts;
-- `00` = sem barba/óculos) e o fundo é o da paleta de 16 cores, partindo de uma base que depende só do rosto e
-- somando a posição da pessoa entre as que caíram no mesmo rosto (por created_at, id), o que garante a unicidade
-- do par; (3) profile_completed_at = agora para todos (quem já usa o app não passa pela tela de primeiro acesso);
-- (4) índice único e CHECKs, depois do preenchimento. Só falha, e a transação desfaz tudo, se 17 pessoas
-- caírem no mesmo rosto (há bilhões de rostos possíveis). O estado final é o do schema, então
-- drizzle/meta/0006_snapshot.json (gerado do schema) continua correto sem edição.
