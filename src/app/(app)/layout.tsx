import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { getSession } from "@/lib/auth";
import { loadPages } from "@/lib/pages";
import { loadTasks } from "@/lib/tasks";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) redirect("/dang-nhap");
  const [tasks, pages] = await Promise.all([loadTasks(s.user.id), loadPages(s.user.id)]);
  return (
    <Shell initial={tasks} pages={pages} user={{ name: s.user.name, email: s.user.email }}>
      {children}
    </Shell>
  );
}
