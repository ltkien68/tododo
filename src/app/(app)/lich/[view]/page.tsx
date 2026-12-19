import { notFound } from "next/navigation";
import { CalendarView } from "@/components/views/calendar";

export default async function Page({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  if (view !== "ngay" && view !== "tuan" && view !== "thang") notFound();
  return <CalendarView view={view} />;
}
