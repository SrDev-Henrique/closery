"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";
import { AuthFieldError } from "./AuthFields";
import { authFormError } from "./authFormError";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const { error: signOutError } = await authClient.signOut();
      if (signOutError) {
        setError(authFormError(null).message);
        setPending(false);
        return;
      }
      router.push("/entrar");
      router.refresh();
    } catch {
      setError(authFormError(null).message);
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="danger-soft"
        size="pill"
        className="w-full gap-2 pr-[22px] pl-[18px] text-[15px]"
        disabled={pending}
        onClick={handleSignOut}
      >
        <LogOut aria-hidden="true" className="size-[17px]" strokeWidth={2.2} />
        Sair
      </Button>
      {error && <AuthFieldError>{error}</AuthFieldError>}
    </div>
  );
}
