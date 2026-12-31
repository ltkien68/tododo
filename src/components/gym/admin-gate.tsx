"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { unlockGymAdmin } from "@/app/gym-admin-actions";
import { AdminView } from "@/components/gym/admin-view";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export function AdminGate({ unlocked }: { unlocked: boolean }) {
  const [password, setPassword] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  if (unlocked) return <AdminView />;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      try {
        if (await unlockGymAdmin(password)) router.refresh();
        else toast.error("Sai mật khẩu");
      } catch {
        toast.error("Không kiểm tra được mật khẩu, hãy thử lại");
      }
    });
  };

  return (
    <form onSubmit={submit} className="mx-auto grid max-w-xs gap-3 py-10">
      <LockKeyhole className="size-8 justify-self-center text-muted-foreground" />
      <Label htmlFor="gym-password">Mật khẩu quản lý</Label>
      <PasswordInput id="gym-password" autoFocus required value={password} onChange={(event) => setPassword(event.target.value)} />
      <Button type="submit" disabled={isPending}>
        {isPending ? "Đang kiểm tra" : "Mở trang quản lý"}
      </Button>
    </form>
  );
}
