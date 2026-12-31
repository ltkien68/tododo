import { notFound } from "next/navigation";
import { DayView } from "@/components/gym/day-view";
import { isRealDate } from "@/lib/gym";

export default async function Page({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!isRealDate(date)) notFound();
  return <DayView key={date} date={date} />;
}
