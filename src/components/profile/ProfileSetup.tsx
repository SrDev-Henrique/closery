"use client";

import { ArrowRight, Lock } from "lucide-react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { type FormEvent, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import {
  AuthButton,
  AuthField,
  AuthFieldError,
} from "@/components/auth/AuthFields";
import { Card } from "@/components/ui/card";
import { INTERNAL_ERROR_MESSAGE } from "@/features/admin/result";
import { saveProfileAction } from "@/features/profile/actions";
import { AVATAR_TAKEN_MESSAGE } from "@/features/profile/messages";
import type { ProfileFormData } from "@/features/profile/profileView";
import {
  PROFILE_NAME_MAX_LENGTH,
  profileNameSchema,
} from "@/features/profile/schemas";
import {
  type AvatarCombo,
  faceKey,
  isTaken,
  type StoredAvatar,
} from "@/lib/avatarParts";

import { AvatarEditor } from "./AvatarEditor";
import { ProfilePreview } from "./ProfilePreview";
import { useAvatarRenderer } from "./useAvatarRenderer";

type ProfileSetupProps = {
  data: ProfileFormData;
  /**
   * `setup`: a tela de primeiro acesso (prévia ao lado, rodapé fixo, "Entrar no Closery").
   * `edit`: o cartão "Editar perfil" da Conta (sem prévia: o "Seu perfil" de cima já mostra a pessoa).
   */
  mode?: "setup" | "edit";
};

const HELP_TEXT = "Como a equipe vai ver você nas passagens e solicitações.";

// O formulário do perfil (nome + avatar). O mesmo componente serve ao primeiro acesso e à edição na
// Conta: o que muda é só a casca (`mode`). O rascunho mora aqui e alimenta a prévia e o editor.
//
// Salvar chama `saveProfileAction`, que no primeiro acesso termina em `redirect("/")`. No cliente isso
// chega como um erro que o Next trata sozinho; por isso o `catch` o devolve (`unstable_rethrow`) em vez de
// engolir, e a ação roda numa transição (um erro de uma transição assíncrona vai ao limite do Next, que
// navega). Se o perfil já tinha sido concluído em outra aba, a action devolve `ok` sem redirecionar: no
// modo `setup` isso leva ao Início pelo `router.replace`, em vez de deixar a pessoa numa tela sem saída.
export function ProfileSetup({ data, mode = "setup" }: ProfileSetupProps) {
  const setup = mode === "setup";
  const router = useRouter();
  const noteId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(data.name);
  const [draft, setDraft] = useState<AvatarCombo | null>(data.avatar);
  // O que o servidor recusou nesta sessão (uma corrida): a combinação passa a valer como "em uso".
  const [refused, setRefused] = useState<StoredAvatar[]>([]);
  const [nameError, setNameError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const renderer = useAvatarRenderer();

  const taken = refused.length > 0 ? [...data.taken, ...refused] : data.taken;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const parsedName = profileNameSchema.safeParse(name);
    if (!parsedName.success) {
      setNameError(parsedName.error.issues[0]?.message ?? "Informe seu nome.");
      nameRef.current?.focus();
      return;
    }
    if (draft !== null && isTaken(draft, taken)) {
      setFormError(AVATAR_TAKEN_MESSAGE);
      return;
    }

    setFormError(null);
    const sent = draft;
    startTransition(async () => {
      try {
        const result = await saveProfileAction({ name, avatar: sent });
        if (result.ok) {
          if (setup) router.replace("/");
          else toast.success("Perfil atualizado.");
          return;
        }
        const nameMessage = result.fieldErrors?.name;
        if (nameMessage) {
          setNameError(nameMessage);
          nameRef.current?.focus();
          return;
        }
        if (
          (result.code === "AVATAR_TAKEN" || result.code === "AVATAR_RACE") &&
          sent !== null
        ) {
          // A cor passa a aparecer bloqueada e a aba Fundo ganha o aviso.
          setRefused((current) => [
            ...current,
            { face: faceKey(sent), bg: sent.bg },
          ]);
        }
        setFormError(result.message);
      } catch (error) {
        unstable_rethrow(error);
        setFormError(INTERNAL_ERROR_MESSAGE);
      }
    });
  }

  const avatarSrc =
    draft !== null && renderer.status === "ready"
      ? renderer.render(draft)
      : null;
  const submitLabel = pending
    ? "Salvando…"
    : setup
      ? "Entrar no Closery"
      : "Salvar alterações";
  const note = setup
    ? draft
      ? "Dá para mudar tudo isso depois, em Conta."
      : "Sem avatar, a equipe vê suas iniciais. Dá para criar depois, em Conta."
    : draft
      ? "A equipe vê o avatar novo assim que você salvar."
      : "Sem avatar, a equipe vê suas iniciais.";

  const fields = (
    <div className="flex min-w-0 flex-col gap-4">
      <Card variant="panel" className="min-w-0 gap-5">
        <h2 className="font-heading text-2xl font-black tracking-[-0.02em]">
          Seus dados
        </h2>
        <AuthField
          ref={nameRef}
          label="Nome"
          name="name"
          type="text"
          autoComplete="name"
          maxLength={PROFILE_NAME_MAX_LENGTH}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setNameError(null);
          }}
          error={nameError}
          hint={nameError ? undefined : HELP_TEXT}
        />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-x-3 gap-y-4 max-md:grid-cols-1">
          <ReadOnlyField field="email" label="E-mail" value={data.email} />
          <ReadOnlyField
            field="role"
            label="Papel"
            value={
              data.role === "admin"
                ? "Administrador"
                : `Operador${data.sector ? ` · ${data.sector.name}` : ""}`
            }
          />
        </div>
        <p
          data-slot="profile-lock-note"
          className="-mt-1.5 text-[13.5px] leading-normal text-muted-foreground text-pretty"
        >
          {lockNote(data)}
        </p>
      </Card>
      <AvatarEditor
        draft={draft}
        onChange={(next) => {
          setDraft(next);
          setFormError(null);
        }}
        taken={taken}
        teamHasAvatars={data.taken.length > 0}
        renderer={renderer}
      />
    </div>
  );

  const submitButton = (
    <AuthButton
      type="submit"
      pending={pending}
      aria-describedby={noteId}
      className="mt-0 h-[52px] px-[22px] text-[15px] max-md:w-full"
    >
      {submitLabel}
      {pending ? null : (
        <ArrowRight
          aria-hidden="true"
          strokeWidth={2.4}
          className="size-[17px]"
        />
      )}
    </AuthButton>
  );

  if (!setup) {
    return (
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {fields}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
          {formError ? (
            <AuthFieldError className="basis-full">{formError}</AuthFieldError>
          ) : null}
          <p
            id={noteId}
            data-slot="profile-note"
            className="min-w-[260px] flex-1 text-[13.5px] leading-normal text-muted-foreground text-pretty max-md:min-w-0"
          >
            {note}
          </p>
          {submitButton}
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-[1080px] flex-1 px-10 pb-12 max-md:px-4">
        <div className="grid grid-cols-1 items-start gap-4 min-[980px]:grid-cols-[340px_minmax(0,1fr)]">
          <ProfilePreview
            name={name}
            fallbackName={data.name}
            email={data.email}
            role={data.role}
            sector={data.sector}
            avatarSrc={avatarSrc}
            avatarLoading={draft !== null && renderer.status === "loading"}
          />
          {fields}
        </div>
      </div>
      <footer className="sticky bottom-0 border-t border-border bg-background">
        <div className="mx-auto flex w-full max-w-[1080px] flex-wrap items-center gap-x-5 gap-y-2.5 px-10 py-4 max-md:px-4 max-md:pt-3 max-md:pb-4">
          {formError ? (
            <AuthFieldError className="basis-full">{formError}</AuthFieldError>
          ) : null}
          <p
            id={noteId}
            data-slot="profile-note"
            className="min-w-[260px] flex-1 text-[13.5px] leading-normal text-muted-foreground text-pretty max-md:min-w-0"
          >
            {note}
          </p>
          {submitButton}
        </div>
      </footer>
    </form>
  );
}

// A nota abaixo dos campos só de leitura: diz por que não dá para mudar e a quem pedir.
function lockNote(data: ProfileFormData): string {
  if (data.role === "operator") {
    return "O e-mail é o da sua conta, e o papel e o setor vêm do convite. Para mudar, fale com um administrador.";
  }
  return data.firstAdmin
    ? "Você é o primeiro administrador. O e-mail muda pelo suporte, e o papel não muda."
    : "O e-mail é o da sua conta, e o papel vem do convite. Para mudar, fale com outro administrador.";
}

// Campo que a pessoa vê mas não muda (e-mail, papel e setor): borda tracejada, cadeado e texto apagado.
// Não é um `<input disabled>`: não entra na ordem de Tab nem promete edição; o leitor de tela lê rótulo
// e valor em sequência. O valor longo vira reticências, com o texto inteiro no `title`.
function ReadOnlyField({
  field,
  label,
  value,
}: {
  field: "email" | "role";
  label: string;
  value: string;
}) {
  return (
    <div
      data-slot="readonly-field"
      data-field={field}
      className="flex min-w-0 flex-col gap-2"
    >
      <span className="text-sm leading-[normal] font-semibold">{label}</span>
      <p
        title={value}
        className="flex h-[52px] items-center gap-2.5 rounded-2xl border-[1.5px] border-dashed border-input px-4 text-muted-foreground"
      >
        <Lock
          aria-hidden="true"
          strokeWidth={2.2}
          className="size-[15px] flex-none"
        />
        <span className="min-w-0 truncate text-[15.5px]">{value}</span>
      </p>
    </div>
  );
}
