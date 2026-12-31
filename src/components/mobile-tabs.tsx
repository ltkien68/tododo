"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BookHeart, Bug, CalendarCheck, CalendarHeart, Heart, Scale, Mail, ScrollText, CalendarDays, CalendarPlus, ChartColumn, ChartPie, Dumbbell, House, KeyRound, Landmark, LayoutGrid, ListTodo, LogOut, Menu, NotebookPen, PiggyBank, Receipt, Repeat, Search, type LucideIcon } from "lucide-react";
import type { User } from "@/components/account-menu";
import { PasswordDialog } from "@/components/password-dialog";
import { SECTIONS, type Item } from "@/components/sidebar";
import { ThemeIcon } from "@/components/theme-icon";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { authClient } from "@/lib/auth-client";
import { useThemeToggle } from "@/lib/use-theme-toggle";
import { cn } from "@/lib/utils";

// Các link đều đặt `prefetch`: trang là route động, không tải trước thì mỗi lần bấm phải chờ server
const tab = "flex h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] outline-none transition-[color,scale] duration-150 active:scale-95";
const link = "flex h-11 items-center gap-3 rounded-lg px-3 text-sm outline-none hover:bg-muted active:bg-muted";

const ICONS: Record<string, LucideIcon> = {
  "/hom-nay": ListTodo,
  "/len-lich": CalendarPlus,
  "/lich": CalendarDays,
  "/ma-tran": LayoutGrid,
  "/habits": Repeat,
  "/suc-khoe": CalendarHeart,
  "/suc-khoe/bmi": Scale,
  "/suc-khoe/tap-gym": Dumbbell,
  "/ghi-chu": NotebookPen,
  "/log-loi": Bug,
  "/nhat-ky": BookHeart,
  "/nhat-ky/thu-tay": Mail,
  "/nhat-ky/biet-on": Heart,
  "/nhat-ky/chep-kinh": ScrollText,
  "/nhat-ky/nhin-lai": CalendarCheck,
  "/tai-chinh": ChartPie,
  "/tai-chinh/giao-dich": Receipt,
  "/tai-chinh/thong-ke": ChartColumn,
  "/tai-chinh/no": Landmark,
  "/tai-chinh/tiet-kiem": PiggyBank,
};

// The bar shows the children of the section you are in; the parents (Task, Habits, Notes, Diary, Finance) live in the menu.
const NOTES: Item = { href: "/ghi-chu", label: "Ghi chú", color: "#ffcc00", match: "/ghi-chu" };
const BUG_LOG: Item = { href: "/log-loi", label: "Log lỗi", color: "#ffcc00" };
const sections = SECTIONS.map((s) => (s.key === "notes" ? { ...s, items: [NOTES, BUG_LOG] } : s)).filter((s) => s.items.length > 0);
const isActive = (i: Item, path: string) => (i.match ? path.startsWith(i.match) : path === i.href);

export function MobileTabs({ user }: { user: User }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isDark, toggleTheme } = useThemeToggle();
  const [menu, setMenu] = useState(false);
  const [pw, setPw] = useState(false);
  const current = sections.find((s) => s.items.some((i) => isActive(i, pathname))) ?? sections[0];
  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid gap-1 border-t bg-background px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:hidden" style={{ gridTemplateColumns: `repeat(${current.items.length + 1}, minmax(0, 1fr))` }}>
        {current.items.map((i) => {
          const Icon = ICONS[i.href];
          return (
            <Link key={i.href} href={i.href} prefetch className={cn(tab, isActive(i, pathname) ? "font-medium text-foreground" : "text-muted-foreground")}>
              <Icon className="size-5" />
              {i.label}
            </Link>
          );
        })}
        <button onClick={() => setMenu(true)} className={cn(tab, "text-muted-foreground")} aria-label="Menu">
          <Menu className="size-5" />
          Menu
        </button>
      </nav>

      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="bottom" className="max-h-[85dvh] gap-0 overflow-y-auto rounded-t-2xl p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden">
          <SheetTitle className="px-3 pt-1 pb-0.5">{user.name}</SheetTitle>
          <SheetDescription className="px-3 pb-2">{user.email}</SheetDescription>
          <Link href="/" prefetch onClick={() => setMenu(false)} className={cn(link, "font-medium", pathname === "/" && "bg-muted")}>
            <House className="size-[18px] text-muted-foreground" />
            Trang chủ
          </Link>
          {sections.map((s) => (
            <Link key={s.key} href={s.items[0].href} prefetch onClick={() => setMenu(false)} className={cn(link, "font-medium", pathname !== "/" && s.key === current.key && "bg-muted")}>
              <s.icon className="size-[18px] text-muted-foreground" />
              {s.label}
            </Link>
          ))}
          <Link href="/tim-kiem" prefetch onClick={() => setMenu(false)} className={cn(link, "font-medium", pathname === "/tim-kiem" && "bg-muted")}>
            <Search className="size-[18px] text-muted-foreground" />
            Tìm kiếm
          </Link>
          <div className="mt-3 border-t pt-2">
            <button className={cn(link, "w-full")} onClick={toggleTheme}>
              <ThemeIcon />
              {isDark ? "Giao diện sáng" : "Giao diện tối"}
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
