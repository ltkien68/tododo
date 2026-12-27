"use client";

import { useState } from "react";
import { CycleCalendar } from "@/components/health/calendar";
import { dmy, EmptyResult, HealthPage, HistoryCard, RESULT_IN } from "@/components/health/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { parse } from "@/lib/date";
import { cycleSummary, LIMITS, parseEntry, type CycleInput, type HealthLog, type Range } from "@/lib/health";
import { useHealth } from "@/lib/health-store";

type CycleLog = Extract<HealthLog, { kind: "cycle" }>;

const DEFAULTS = { start: "", cycle: 28, period: 5 };
const span = (r: Range) => (r.from === r.to ? dmy(r.from) : `${dmy(r.from)} - ${dmy(r.to)}`);
const weekday = (s: string) => parse(s).toLocaleDateString("vi-VN", { timeZone: "UTC", weekday: "long" });

function Result({ input }: { input: CycleInput }) {
  const { ovulation, fertile, period, safe } = cycleSummary(input);
  const facts = [
    ["Ngày rụng trứng dự kiến", `${weekday(ovulation)}, ${dmy(ovulation)}`],
    ["Khoảng dễ thụ thai", span(fertile)],
    ["Ngày có kinh", span(period)],
    ["Ngày an toàn hơn", safe.map(span).join(" và ") || "Không có"],
  ];
  return (
    <Card className={RESULT_IN}>
      <CardHeader>
        <CardTitle>Kết quả ước tính</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p>
          Chu kỳ bắt đầu từ {dmy(input.start)}, rụng trứng dự kiến vào khoảng {dmy(ovulation)}. Nếu đang mong con, hãy ưu tiên giai đoạn {span(fertile)}.
        </p>
        <dl className="grid gap-2 sm:grid-cols-2">
          {facts.map(([label, value]) => (
            <div key={label} className="rounded-lg border p-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="mt-0.5 font-medium first-letter:uppercase">{value}</dd>
            </div>
          ))}
        </dl>
        <CycleCalendar input={input} />
      </CardContent>
    </Card>
  );
}

export function CycleView() {
  const { logs, addLog } = useHealth();
  const [shown, setShown] = useState<CycleInput | null>(null);
  const [round, setRound] = useState(0); // remounts the form and the result so they pick up new values

  const show = (input: CycleInput | null) => {
    setShown(input);
    setRound((n) => n + 1);
  };
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const input = { start: String(form.get("start")), cycle: Number(form.get("cycle")), period: Number(form.get("period")) };
    const entry = parseEntry({ kind: "cycle", input }); // the inputs' required/min/max already block bad values
    addLog(entry);
    show(input);
  };
  const values = shown ?? DEFAULTS;

  return (
    <HealthPage title="Chu kỳ rụng trứng" hint="Phù hợp hơn khi chu kỳ tương đối đều. Kết quả chỉ để tham khảo, không dùng để tránh thai.">
      <div className="contents lg:flex lg:flex-col lg:gap-4">
        <Card>
          <CardContent>
            <form key={round} onSubmit={submit}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="start">Ngày đầu kỳ kinh gần nhất</FieldLabel>
                  <Input id="start" name="start" type="date" required min="2000-01-01" max="2100-12-31" defaultValue={values.start} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="cycle">Độ dài chu kỳ (ngày)</FieldLabel>
                  <Input id="cycle" name="cycle" type="number" required min={LIMITS.cycle[0]} max={LIMITS.cycle[1]} defaultValue={values.cycle} />
                  <FieldDescription>Thường từ 26 đến 32 ngày.</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="period">Số ngày hành kinh</FieldLabel>
                  <Input id="period" name="period" type="number" required min={LIMITS.period[0]} max={LIMITS.period[1]} defaultValue={values.period} />
                  <FieldDescription>Thường từ 3 đến 7 ngày.</FieldDescription>
                </Field>
                <div className="flex flex-col gap-2">
                  <Button type="submit" size="lg">Tính chu kỳ rụng trứng</Button>
                  <Button type="button" size="lg" variant="outline" onClick={() => show(null)}>Nhập lại</Button>
                </div>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
        <HistoryCard
          logs={logs.filter((l): l is CycleLog => l.kind === "cycle")}
          describe={(l) => `Từ ${dmy(l.input.start)}, chu kỳ ${l.input.cycle}, kinh ${l.input.period} ngày`}
          onOpen={(l) => show(l.input)}
        />
      </div>
      {shown ? <Result key={round} input={shown} /> : <EmptyResult title="Chưa có kết quả" hint="Nhập ngày đầu kỳ kinh gần nhất rồi bấm tính." />}
    </HealthPage>
  );
}
