import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { getSession } from "@/lib/auth";
import { loadTasks } from "@/lib/tasks";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) redirect("/dang-nhap");
  const tasks = await loadTasks(s.user.id);
  return (
    <Shell initial={tasks} user={{ name: s.user.name, email: s.user.email }}>
      {children}
    </Shell>
  );
}
