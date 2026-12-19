"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { KeyRound, LogOut, Moon, Sun } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PasswordDialog } from "@/components/password-dialog";
import { authClient } from "@/lib/auth-client";

export type User = { name: string; email: string };

export function AccountMenu({ user, className, side, children }: { user: User; className?: string; side?: "top" | "bottom"; children: React.ReactNode }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [pw, setPw] = useState(false);
  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger className={className}>{children}</DropdownMenuTrigger>
      <DropdownMenuContent side={side} align="start" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col py-2">
          <span className="truncate text-sm font-medium text-foreground">{user.name}</span>
          <span className="truncate text-xs font-normal text-muted-foreground">{user.email}</span>
        </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="h-9 gap-2.5" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
          <Moon className="dark:hidden" />
          <Sun className="hidden dark:block" />
          <span className="dark:hidden">Giao diện tối</span>
          <span className="hidden dark:inline">Giao diện sáng</span>
        </DropdownMenuItem>
        <DropdownMenuItem className="h-9 gap-2.5" onClick={() => setPw(true)}>
          <KeyRound /> Đổi mật khẩu
        </DropdownMenuItem>
        <DropdownMenuItem
          className="h-9 gap-2.5"
          onClick={() => authClient.signOut({ fetchOptions: { onSuccess: () => router.push("/dang-nhap") } })}
        >
          <LogOut /> Đăng xuất
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <PasswordDialog open={pw} onOpenChange={setPw} />
    </>
  );
}
