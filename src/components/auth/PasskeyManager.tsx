"use client";

import { KeyRound, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { authClient } from "@/lib/auth/client";
import { AuthFieldError } from "./AuthFields";
import { authFormError, errorCodeOf } from "./authFormError";
import { formatPasskeyDate } from "./passkeyDate";
import { passkeyErrorCode } from "./passkeyErrorCode";

export function PasskeyManager() {
  const {
    data,
    isPending: isLoading,
    error: loadError,
    refetch,
  } = authClient.useListPasskeys();
  const [creating, setCreating] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const busy = creating || removingId !== null;

  async function handleCreate() {
    if (busy) return;
    setCreating(true);
    setError(null);
    try {
      const { error: passkeyError } = await authClient.passkey.addPasskey();
      if (passkeyError) {
        setError(
          authFormError(passkeyErrorCode(errorCodeOf(passkeyError), "register"))
            .message,
        );
        return;
      }
      toast.success("Passkey criada.");
    } catch {
      setError(authFormError(null).message);
    } finally {
      setCreating(false);
    }
  }

  async function handleRemove(id: string) {
    if (busy) return;
    setRemovingId(id);
    setError(null);
    try {
      const { error: removeError } = await authClient.passkey.deletePasskey({
        id,
      });
      if (removeError) {
        setError(authFormError(errorCodeOf(removeError)).message);
        return;
      }
      toast.success("Passkey removida.");
    } catch {
      setError(authFormError(null).message);
    } finally {
      setRemovingId(null);
    }
  }

  const passkeys = data ?? [];

  return (
    <section aria-labelledby="passkeys-title">
      <Card variant="panel" className="min-w-0">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="passkeys-title"
            className="font-heading text-[24px] leading-[normal] font-black tracking-[-0.02em]"
          >
            Passkeys
          </h2>
          <Button
            type="button"
            variant="accent"
            size="pill-sm"
            className="gap-[7px] pr-4 pl-[13px]"
            disabled={busy}
            onClick={handleCreate}
          >
            <Plus aria-hidden="true" strokeWidth={2.4} />
            Criar passkey
          </Button>
        </div>

        {error && <AuthFieldError>{error}</AuthFieldError>}

        {loadError ? (
          <div className="flex flex-col items-start gap-2">
            <AuthFieldError>{authFormError(null).message}</AuthFieldError>
            <Button
              type="button"
              variant="accent"
              size="pill-sm"
              onClick={() => refetch()}
            >
              Tentar de novo
            </Button>
          </div>
        ) : isLoading ? (
          <div
            data-testid="passkeys-loading"
            aria-busy="true"
            className="flex flex-col gap-2"
          >
            <Skeleton className="h-16 w-full rounded-[22px]" />
          </div>
        ) : passkeys.length === 0 ? (
          <p className="text-[15px] leading-[normal] text-muted-foreground">
            Nenhuma passkey ainda.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {passkeys.map((passkey) => {
              const created = formatPasskeyDate(passkey.createdAt);
              return (
                <li
                  key={passkey.id}
                  className="flex items-center gap-3.5 rounded-[22px] bg-accent py-3 pr-2.5 pl-3.5"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-10 flex-none place-items-center rounded-full bg-card"
                  >
                    <KeyRound className="size-[18px]" strokeWidth={2.2} />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[15px] leading-[normal] font-semibold">
                      {passkey.name || "Passkey"}
                    </span>
                    {created && (
                      <span className="font-mono text-[12.5px] leading-[normal] font-medium text-muted-foreground">
                        Criada em {created}
                      </span>
                    )}
                  </div>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-pill"
                          aria-label="Remover passkey"
                          className="flex-none text-muted-foreground hover:bg-danger hover:text-danger-foreground dark:hover:bg-danger"
                          disabled={busy}
                          onClick={() => handleRemove(passkey.id)}
                        />
                      }
                    >
                      <Trash2
                        aria-hidden="true"
                        className="size-[17px]"
                        strokeWidth={2.2}
                      />
                    </TooltipTrigger>
                    <TooltipContent>Remover passkey</TooltipContent>
                  </Tooltip>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </section>
  );
}
