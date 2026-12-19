"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useTheme } from "next-themes";
import { CalendarDays, KeyRound, LayoutGrid, ListTodo, LogOut, Menu, Moon, Search, Sun } from "lucide-react";
import type { User } from "@/components/account-menu";
import { PasswordDialog } from "@/components/password-dialog";
import { SECTIONS } from "@/components/sidebar";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { authClient } from "@/lib/auth-client";
import { usePages } from "@/lib/pages-store";
import { cn } from "@/lib/utils";

const tab = "flex h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] outline-none transition-[color,scale] duration-150 active:scale-95";
const link = "flex h-11 items-center gap-3 rounded-lg px-3 text-sm outline-none hover:bg-muted active:bg-muted";

export function MobileTabs({ user }: { user: User }) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { pages } = usePages();
  const [menu, setMenu] = useState(false);
  const [pw, setPw] = useState(false);
  const items = [
    { href: "/hom-nay", label: "Hôm nay", icon: ListTodo, active: pathname === "/hom-nay" },
    { href: "/lich", label: "Lịch", icon: CalendarDays, active: pathname.startsWith("/lich") },
    { href: "/ma-tran", label: "Ma trận", icon: LayoutGrid, active: pathname === "/ma-tran" },
    { href: "/tim-kiem", label: "Tìm kiếm", icon: Search, active: pathname === "/tim-kiem" },
  ];
  // everything the bottom bar has no room for: the rest of the sidebar plus the account actions
  const shown = new Set(items.map((i) => i.href));
  const sections = SECTIONS.map((s) => (s.key === "notes" ? { ...s, items: [{ href: "/ghi-chu", label: "Tất cả ghi chú", color: s.soon }, ...pages.filter((p) => !p.parentId).map((p) => ({ href: `/ghi-chu/${p.id}`, label: p.title || "Chưa đặt tên", color: s.soon }))] } : s))
    .map((s) => ({ ...s, items: s.items.filter((i) => !shown.has(i.href)) }))
    .filter((s) => s.items.length > 0);
  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 gap-1 border-t bg-background px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:hidden">
        {items.map(({ href, label, icon: Icon, active }) => (
          <Link key={href} href={href} className={cn(tab, active ? "font-medium text-foreground" : "text-muted-foreground")}>
            <Icon className="size-5" />
            {label}
          </Link>
        ))}
        <button onClick={() => setMenu(true)} className={cn(tab, "text-muted-foreground")} aria-label="Menu">
          <Menu className="size-5" />
          Menu
        </button>
      </nav>

      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="bottom" className="max-h-[85dvh] gap-0 overflow-y-auto rounded-t-2xl p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden">
          <SheetTitle className="px-3 pt-1 pb-0.5">{user.name}</SheetTitle>
          <SheetDescription className="px-3 pb-2">{user.email}</SheetDescription>
          {sections.map((s) => (
            <div key={s.key} className="pt-2">
              <div className="flex items-center gap-2 px-3 pb-1 text-xs font-medium text-muted-foreground">
                <s.icon className="size-3.5" />
                {s.label}
              </div>
              {s.items.map((i) => (
                <Link key={i.href} href={i.href} onClick={() => setMenu(false)} className={cn(link, pathname === i.href && "bg-muted font-medium")}>
                  <i className="size-2.5 shrink-0 rounded-full" style={{ background: i.color }} />
                  {i.label}
                </Link>
              ))}
            </div>
          ))}
          <div className="mt-3 border-t pt-2">
            <button className={cn(link, "w-full")} onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
              {resolvedTheme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              {resolvedTheme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
            </button>
            <button className={cn(link, "w-full")} onClick={() => (setMenu(false), setPw(true))}>
              <KeyRound className="size-4" />
              Đổi mật khẩu
            </button>
            <button className={cn(link, "w-full")} onClick={() => authClient.signOut({ fetchOptions: { onSuccess: () => router.push("/dang-nhap") } })}>
              <LogOut className="size-4" />
              Đăng xuất
            </button>
          </div>
        </SheetContent>
      </Sheet>
      <PasswordDialog open={pw} onOpenChange={setPw} />
    </>
  );
}
