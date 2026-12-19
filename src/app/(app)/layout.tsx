import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { getSession } from "@/lib/auth";
import { loadPages } from "@/lib/pages";
import { loadFinance } from "@/lib/finance-load";
import { loadHabits } from "@/lib/habits-load";
import { loadTasks } from "@/lib/tasks";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) redirect("/dang-nhap");
  const [tasks, pages, finance, habits] = await Promise.all([loadTasks(s.user.id), loadPages(s.user.id), loadFinance(s.user.id), loadHabits(s.user.id)]);
  return (
    <Shell initial={tasks} pages={pages} finance={finance} habits={habits} user={{ name: s.user.name, email: s.user.email }}>
      {children}
    </Shell>
  );
}
