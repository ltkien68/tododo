import { DiaryGate } from "@/components/diary/gate";

export default function DiaryLayout({ children }: { children: React.ReactNode }) {
  return <DiaryGate>{children}</DiaryGate>;
}
