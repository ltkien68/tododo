"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

export function PasswordDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const bad = next.length < 8 ? "Mật khẩu mới tối thiểu 8 ký tự" : next !== again ? "Mật khẩu nhập lại không khớp" : next === cur ? "Mật khẩu mới phải khác mật khẩu cũ" : "";

  const close = (o: boolean) => {
    if (!o) {
      setCur("");
      setNext("");
      setAgain("");
      setErr("");
    }
    onOpenChange(o);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bad || !cur || busy) return;
    setBusy(true);
    const { error } = await authClient.changePassword({ currentPassword: cur, newPassword: next, revokeOtherSessions: true });
    setBusy(false);
    if (error) return setErr(error.code === "INVALID_PASSWORD" ? "Mật khẩu hiện tại không đúng" : "Không đổi được mật khẩu, thử lại sau");
    toast.success("Đã đổi mật khẩu, các thiết bị khác bị đăng xuất");
    close(false);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-sm">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Đổi mật khẩu</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <Input type="password" value={cur} onChange={(e) => (setCur(e.target.value), setErr(""))} placeholder="Mật khẩu hiện tại" autoComplete="current-password" aria-label="Mật khẩu hiện tại" className="h-11" />
            <Input type="password" value={next} onChange={(e) => setNext(e.target.value)} placeholder="Mật khẩu mới (tối thiểu 8 ký tự)" autoComplete="new-password" aria-label="Mật khẩu mới" className="h-11" />
            <Input type="password" value={again} onChange={(e) => setAgain(e.target.value)} placeholder="Nhập lại mật khẩu mới" autoComplete="new-password" aria-label="Nhập lại mật khẩu mới" className="h-11" />
          </div>
          {(err || (bad && again)) && <p role="alert" className="text-sm text-destructive">{err || bad}</p>}
          <DialogFooter>
            <Button type="submit" disabled={!!bad || !cur || busy}>
              Đổi mật khẩu
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
