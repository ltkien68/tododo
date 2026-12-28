"use client";

import { Logo } from "@/components/logo";
import { PasswordInput } from "@/components/password-input";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

const ERRORS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email hoặc mật khẩu không đúng",
  USER_ALREADY_EXISTS: "Email này đã được đăng ký",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Email này đã được đăng ký",
  PASSWORD_TOO_SHORT: "Mật khẩu tối thiểu 8 ký tự",
  INVALID_EMAIL: "Email không hợp lệ",
};

export function AuthForm({ mode }: { mode: "in" | "up" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const up = mode === "up";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    setBusy(true);
    setError("");
    const res = up ? await authClient.signUp.email({ email, password, name: String(f.get("name")).trim() || email.split("@")[0] }) : await authClient.signIn.email({ email, password });
    if (res.error) {
      setError(ERRORS[res.error.code ?? ""] ?? "Có lỗi xảy ra, thử lại sau");
      setBusy(false);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <div className="w-full max-w-sm">
      <Logo className="mx-auto mb-4 size-20" />
      <h1 className="text-3xl font-semibold tracking-tight">{up ? "Tạo tài khoản" : "Đăng nhập"}</h1>
      <p className="mt-1 text-muted-foreground">Tododo</p>
      <form onSubmit={submit} className="mt-8 flex flex-col gap-3">
        {up && <Input name="name" placeholder="Tên" autoComplete="name" className="h-11" />}
        <Input name="email" type="email" required placeholder="Email" autoComplete="email" className="h-11" />
        <PasswordInput name="password" required minLength={8} placeholder="Mật khẩu (tối thiểu 8 ký tự)" autoComplete={up ? "new-password" : "current-password"} className="h-11" />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={busy} className="mt-2 h-11">
          {up ? "Đăng ký" : "Đăng nhập"}
        </Button>
      </form>
      <p className="mt-6 text-sm text-muted-foreground">
        {up ? "Đã có tài khoản? " : "Chưa có tài khoản? "}
        <Link href={up ? "/dang-nhap" : "/dang-ky"} className="text-foreground underline underline-offset-4">
          {up ? "Đăng nhập" : "Đăng ký"}
        </Link>
      </p>
    </div>
  );
}
