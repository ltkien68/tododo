import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { getSession } from "@/lib/auth";
import { loadPages } from "@/lib/pages";
import { loadTasks } from "@/lib/tasks";
import { SIDEBAR_COOKIE } from "@/lib/utils";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) redirect("/dang-nhap");
  const [tasks, pages] = await Promise.all([loadTasks(s.user.id), loadPages(s.user.id)]);
  const sidebarOpen = (await cookies()).get(SIDEBAR_COOKIE)?.value !== "0";
  return (
    <Shell sidebarOpen={sidebarOpen} initial={tasks} pages={pages} user={{ name: s.user.name, email: s.user.email }}>
      {children}
    </Shell>
  );
}
