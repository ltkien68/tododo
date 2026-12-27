"use client";

import { useState } from "react";
import { History, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { HoldToDelete } from "@/components/hold-to-delete";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { TZ } from "@/lib/date";
import type { HealthLog } from "@/lib/health";
import { useHealth } from "@/lib/health-store";

export const RESULT_IN = "animate-in fade-in slide-in-from-bottom-1 duration-200 ease-out motion-reduce:slide-in-from-bottom-0";

/** "2026-12-13" -> "13/12/2026" */
export const dmy = (s: string) => s.split("-").reverse().join("/");

const savedAt = new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function HealthPage({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
      <div className="mt-6 grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">{children}</div>
    </div>
  );
}

export function EmptyResult({ title, hint }: { title: string; hint: string }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{hint}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

export function HistoryCard<L extends HealthLog>({ logs, describe, onOpen }: { logs: L[]; describe: (log: L) => string; onOpen: (log: L) => void }) {
  const { removeLog } = useHealth();
  const [ask, setAsk] = useState<L | null>(null);
  return (
    <Card className="order-last lg:order-none">
      <CardHeader>
        <CardTitle>Lịch sử</CardTitle>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <Empty className="p-4">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <History />
              </EmptyMedia>
              <EmptyDescription>Mỗi lần tính sẽ được lưu ở đây.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex max-h-80 flex-col gap-0.5 overflow-y-auto">
            {logs.map((log) => (
              <li key={log.id} className="flex items-center gap-1">
                <Button variant="ghost" className="h-auto min-w-0 flex-1 flex-col items-start gap-0 py-1.5 whitespace-normal" onClick={() => onOpen(log)}>
                  <span className="text-left">{describe(log)}</span>
                  <span className="text-xs font-normal text-muted-foreground">{savedAt.format(new Date(log.at))}</span>
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Xoá lần tính ${describe(log)}`} onClick={() => setAsk(log)}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      <AlertDialog open={!!ask} onOpenChange={(o) => !o && setAsk(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá lần tính này?</AlertDialogTitle>
            <AlertDialogDescription>{ask && describe(ask)}. Không hoàn tác được.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <HoldToDelete onConfirm={() => (ask && removeLog(ask.id), setAsk(null))} />
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
