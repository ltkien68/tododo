"use client";

import { Logo } from "@/components/logo";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BookHeart, BookOpen, Bug, ChevronRight, HeartPulse, House, ListTodo, NotebookPen, PanelLeftClose, Plus, Repeat, Search, UserRound, Wallet, type LucideIcon } from "lucide-react";
import { AccountMenu, type User } from "@/components/account-menu";
import { SlidingHighlight } from "@/components/sliding-highlight";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";
import { usePages } from "@/lib/pages-store";
import { PageIcon } from "@/components/notes/page-icon";
import { cn, COLLAPSE_SLIDE } from "@/lib/utils";

export type Item = { href: string; label: string; color: string; match?: string; icon?: string | null };
export type Sec = { key: string; label: string; icon: LucideIcon; soon: string; items: Item[] };

// Apple system colors for the dots
export const SECTIONS: Sec[] = [
  {
    key: "task",
    label: "Công việc",
    icon: ListTodo,
    soon: "#007aff",
    items: [
      { href: "/hom-nay", label: "Hôm nay", color: "#007aff" },
      { href: "/len-lich", label: "Lên lịch", color: "#ff9500" },
      { href: "/lich", label: "Lịch", color: "#ff3b30", match: "/lich" },
      { href: "/ma-tran", label: "Ma trận", color: "#34c759" },
    ],
  },
  { key: "habits", label: "Thói quen", icon: Repeat, soon: "#af52de", items: [{ href: "/habits", label: "Thói quen", color: "#ff9500" }] },
  {
    key: "health",
    label: "Sức khoẻ",
    icon: HeartPulse,
    soon: "#ff2d55",
    items: [
      { href: "/suc-khoe", label: "Chu kỳ", color: "#ff2d55" },
      { href: "/suc-khoe/bmi", label: "BMI", color: "#30b0c7" },
      { href: "/suc-khoe/tap-gym", label: "Gym", color: "#22a855", match: "/suc-khoe/tap-gym" },
    ],
  },
  { key: "books", label: "Sách", icon: BookOpen, soon: "#ff2d55", items: [] },
  { key: "notes", label: "Ghi chú", icon: NotebookPen, soon: "#ffcc00", items: [] },
  { key: "diary", label: "Nhật ký", icon: BookHeart, soon: "#5ac8fa",
    items: [
      { href: "/nhat-ky", label: "Nhật ký", color: "#5ac8fa" },
      { href: "/nhat-ky/thu-tay", label: "Thư tay", color: "#ff9500" },
      { href: "/nhat-ky/biet-on", label: "Biết ơn", color: "#ff2d55" },
      { href: "/nhat-ky/chep-kinh", label: "Chép kinh", color: "#af52de" },
      { href: "/nhat-ky/nhin-lai", label: "Nhìn lại", color: "#34c759" },
    ],
  },
  {
    key: "finance",
    label: "Tài chính",
    icon: Wallet,
    soon: "#30b0c7",
    items: [
      { href: "/tai-chinh", label: "Tổng quan", color: "#30b0c7" },
      { href: "/tai-chinh/giao-dich", label: "Giao dịch", color: "#ff9500" },
      { href: "/tai-chinh/thong-ke", label: "Thống kê", color: "#5856d6" },
      { href: "/tai-chinh/no", label: "Nợ", color: "#ff3b30" },
      { href: "/tai-chinh/tiet-kiem", label: "Tiết kiệm", color: "#34c759" },
    ],
  },
];

const NOTE_LINKS = [
  { href: "/ghi-chu", label: "Tất cả ghi chú", icon: Plus },
  { href: "/log-loi", label: "Log lỗi", icon: Bug },
];

const LAST_PAGE_KEY = "tododo.sidebar.lastPage";

const row = "flex h-9 w-full items-center rounded-lg text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50";

export function Sidebar({ user, onHide, className }: { user: User; onHide: () => void; className?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { q, setQ } = useStore();
  const { pages } = usePages();
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({}); // explicit choices; sections without items start collapsed

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
      setOpenMap(JSON.parse(localStorage.getItem("tododo.sidebar.v2") ?? "{}"));
    } catch {}
  }, []);
  // The Notes section lists only the page opened last, so it is remembered across visits.
  const visitedId = pathname.match(/^\/ghi-chu\/([^/]+)$/)?.[1];
  const [lastPageId, setLastPageId] = useState<string | null>(null);
  useEffect(() => {
    try {
      if (visitedId) localStorage.setItem(LAST_PAGE_KEY, visitedId);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
      setLastPageId(localStorage.getItem(LAST_PAGE_KEY));
    } catch {}
  }, [visitedId]);
  const lastPage = pages.find((p) => p.id === lastPageId);

  const toggle = (key: string, open: boolean) => {
    const next = { ...openMap, [key]: open };
    setOpenMap(next);
    localStorage.setItem("tododo.sidebar.v2", JSON.stringify(next));
  };

  return (
    <aside className={cn("hidden min-h-0 flex-col gap-5 overflow-hidden p-3 md:flex", className)}>
      <div className="flex items-center justify-between">
        <Link href="/" aria-label="Tododo, về trang chủ" className="flex items-baseline gap-1 rounded-lg px-3 pt-2 text-[17px] font-semibold tracking-tight outline-none transition-opacity hover:opacity-70 focus-visible:ring-3 focus-visible:ring-ring/50">
          <Logo className="size-6 translate-y-px" />
          Tododo
        </Link>
        <Button variant="ghost" size="icon" onClick={onHide} aria-label="Ẩn thanh bên" title="Ẩn thanh bên" className="text-muted-foreground">
          <PanelLeftClose />
        </Button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            if (pathname !== "/tim-kiem") router.push("/tim-kiem");
          }}
          placeholder="Tìm kiếm"
          aria-label="Tìm kiếm"
          autoComplete="off"
          className="h-9 pl-9"
        />
      </div>

      <nav className="relative isolate -mx-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-1 *:shrink-0">
        <SlidingHighlight />
        <Link href="/" data-active={pathname === "/" || undefined} className={cn(row, "shrink-0 gap-2.5 px-3 font-medium hover:bg-sidebar-accent/50", pathname === "/" && "hover:bg-transparent")}>
          <House className="size-[18px] text-muted-foreground" />
          Trang chủ
        </Link>
        {SECTIONS.map((sec) => {
          const isNotes = sec.key === "notes";
          const s: Sec = isNotes && lastPage ? { ...sec, items: [{ href: `/ghi-chu/${lastPage.id}`, label: lastPage.title || "Chưa đặt tên", color: sec.soon, icon: lastPage.icon }] } : sec;
          const open = openMap[s.key] ?? (isNotes ? pages.length > 0 : s.items.length > 0);
          return (
            <Collapsible key={s.key} open={open} onOpenChange={(o) => toggle(s.key, o)}>
              <CollapsibleTrigger className={cn(row, "cursor-pointer gap-2.5 px-3 font-medium hover:bg-sidebar-accent")}>
                <s.icon className="size-[18px] text-muted-foreground" />
                {s.label}
                <ChevronRight className={cn("ml-auto size-4 text-muted-foreground transition-transform duration-200 ease-out", open && "rotate-90")} />
              </CollapsibleTrigger>
              <CollapsibleContent className={COLLAPSE_SLIDE}>
                <div className="flex flex-col gap-0.5 pt-0.5 pb-1.5">
                  {s.items.map((i) => {
                    const active = i.match ? pathname.startsWith(i.match) : pathname === i.href;
                    return (
                      <Link
                        key={i.href}
                        href={i.href}
                        prefetch
                        data-active={active || undefined}
                        className={cn(row, "min-w-0 gap-3.5 pr-3 pl-10 text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground", active && "font-medium text-foreground hover:bg-transparent")}
                      >
                        {i.icon ? (
                          <PageIcon icon={i.icon} className="-mx-[3px] size-4 shrink-0" />
                        ) : (
                          <i className="size-2.5 shrink-0 rounded-full" style={{ background: i.color }} />
                        )}
                        <span className="line-clamp-1 break-all">{i.label}</span>
                      </Link>
                    );
                  })}
                  {s.key === "notes" &&
                    NOTE_LINKS.map((link) => (
                      <Link key={link.href} href={link.href} prefetch data-active={pathname === link.href || undefined} className={cn(row, "gap-3.5 pr-3 pl-10 text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground", pathname === link.href && "font-medium text-foreground hover:bg-transparent")}>
                        <link.icon className="size-2.5 shrink-0" />
                        {link.label}
                      </Link>
                    ))}
                  {s.items.length === 0 && s.key !== "notes" && (
                    <div className={cn(row, "gap-3.5 pr-3 pl-10 text-muted-foreground opacity-60")} aria-disabled>
                      <i className="size-2.5 shrink-0 rounded-full" style={{ background: s.soon }} />
                      Sắp có
                    </div>
                  )}
                </div>
              </CollapsibleContent>
            </Collapsible>
          );
        })}
      </nav>

      <AccountMenu user={user} side="top" className={cn(row, "mt-auto cursor-pointer gap-2.5 px-3 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground")}>
        <UserRound className="size-[18px] text-[#22a855]" />
        <span className="truncate">{user.name}</span>
      </AccountMenu>
    </aside>
  );
}
