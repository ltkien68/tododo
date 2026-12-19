"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, LayoutGrid, ListTodo, Search, UserRound } from "lucide-react";
import { AccountMenu, type User } from "@/components/account-menu";
import { cn } from "@/lib/utils";

const tab = "flex h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] outline-none transition-[color,scale] duration-150 active:scale-95";

export function MobileTabs({ user }: { user: User }) {
  const pathname = usePathname();
  const items = [
    { href: "/hom-nay", label: "Hôm nay", icon: ListTodo, active: pathname === "/hom-nay" },
    { href: "/lich", label: "Lịch", icon: CalendarDays, active: pathname.startsWith("/lich") },
    { href: "/ma-tran", label: "Ma trận", icon: LayoutGrid, active: pathname === "/ma-tran" },
    { href: "/tim-kiem", label: "Tìm kiếm", icon: Search, active: pathname === "/tim-kiem" },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 gap-1 border-t bg-background px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:hidden">
      {items.map(({ href, label, icon: Icon, active }) => (
        <Link key={href} href={href} className={cn(tab, active ? "font-medium text-foreground" : "text-muted-foreground")}>
          <Icon className="size-5" />
          {label}
        </Link>
      ))}
      <AccountMenu user={user} side="top" className={cn(tab, "text-muted-foreground")}>
        <UserRound className="size-5" />
        Tài khoản
      </AccountMenu>
    </nav>
  );
}
