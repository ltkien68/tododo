"use client";

import { useState } from "react";
import { EmptyResult, HealthPage, HistoryCard, RESULT_IN } from "@/components/health/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ACE_CLASSES, aceClass, ADULT_AGE, bodyResult, CDC_AVERAGES, LIMITS, parseEntry, type BodyInput, type HealthLog, type Sex } from "@/lib/health";
import { useHealth } from "@/lib/health-store";
import { cn } from "@/lib/utils";

type BodyLog = Extract<HealthLog, { kind: "body" }>;

const SEX_LABEL: Record<Sex, string> = { female: "Nữ", male: "Nam" };
const SEX_OPTION =
  "z-10 h-9 rounded-md! bg-transparent transition-[color,scale] duration-200 hover:bg-transparent active:scale-95 aria-pressed:bg-transparent aria-pressed:text-black aria-pressed:hover:text-black";
const decimal = (n: number) => n.toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function Result({ input }: { input: BodyInput }) {
  const { bmi, fat } = bodyResult(input);
  const adult = input.age >= ADULT_AGE;
  return (
    <Card className={RESULT_IN}>
      <CardHeader>
        <CardTitle>Kết quả</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <dl className="grid grid-cols-2 gap-2">
          {[["BMI", decimal(bmi)], ["Mỡ cơ thể", `${decimal(fat)}%`]].map(([label, value]) => (
            <div key={label} className="rounded-lg border p-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="mt-0.5 text-3xl font-semibold tracking-tight tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-muted-foreground">
          {adult ? `Theo phân loại ACE, bạn thuộc nhóm ${aceClass(input.sex, fat).name}.` : "Tính theo công thức cho trẻ 5-17 tuổi. Phân loại ACE chỉ dành cho người lớn."}
        </p>
      </CardContent>
    </Card>
  );
}

function References({ shown }: { shown: BodyInput | null }) {
  const own = shown && shown.age >= ADULT_AGE ? aceClass(shown.sex, bodyResult(shown).fat) : null;
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Phân loại % mỡ cơ thể (theo ACE)</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nhóm</TableHead>
                <TableHead>Nữ</TableHead>
                <TableHead>Nam</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ACE_CLASSES.map((c) => (
                <TableRow key={c.name} data-state={c === own ? "selected" : undefined}>
                  <TableCell className={c === own ? "font-medium" : undefined}>{c.name}</TableCell>
                  <TableCell>{c.female}</TableCell>
                  <TableCell>{c.male}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Tỷ lệ mỡ trung bình theo tuổi (theo CDC)</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tuổi</TableHead>
                <TableHead>Nữ</TableHead>
                <TableHead>Nam</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {CDC_AVERAGES.map((row) => (
                <TableRow key={row.ages}>
                  <TableCell>{row.ages}</TableCell>
                  <TableCell>{row.female}</TableCell>
                  <TableCell>{row.male}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}

export function BodyView() {
  const { logs, addLog } = useHealth();
  const [shown, setShown] = useState<BodyInput | null>(null);
  const [sex, setSex] = useState<Sex>("female");
  const [round, setRound] = useState(0); // remounts the form and the result so they pick up new values

  const show = (input: BodyInput | null) => {
    setShown(input);
    setSex(input?.sex ?? "female");
    setRound((n) => n + 1);
  };
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const input = { sex, age: Number(form.get("age")), height: Number(form.get("height")), weight: Number(form.get("weight")) };
    const entry = parseEntry({ kind: "body", input }); // the inputs' required/min/max already block bad values
    addLog(entry);
    show(input);
  };
  const numbers = [
    { name: "age", label: "Tuổi", step: 1, hint: "Từ 18 tuổi dùng công thức người lớn, 5-17 tuổi dùng công thức trẻ em." },
    { name: "height", label: "Chiều cao (cm)", step: 0.1 },
    { name: "weight", label: "Cân nặng (kg)", step: 0.1 },
  ] as const;

  return (
    <HealthPage title="BMI và mỡ cơ thể" hint="Ước tính % mỡ cơ thể từ BMI, tuổi và giới tính. Kết quả chỉ để tham khảo.">
      <div className="contents lg:flex lg:flex-col lg:gap-4">
        <Card>
          <CardContent>
            <form key={round} onSubmit={submit}>
              <FieldGroup>
                <FieldSet>
                  <FieldLegend variant="label">Giới tính</FieldLegend>
                  <ToggleGroup spacing={0} value={[sex]} onValueChange={([next]) => next && setSex(next as Sex)} className="relative grid w-44 grid-cols-2 bg-muted p-0.5">
                    {/* iOS segmented control: one thumb slides under the labels. */}
                    <span
                      aria-hidden
                      className={cn(
                        "absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-[#34c759] shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
                        sex === "female" && "translate-x-full",
                      )}
                    />
                    <ToggleGroupItem value="male" className={SEX_OPTION}>Nam</ToggleGroupItem>
                    <ToggleGroupItem value="female" className={SEX_OPTION}>Nữ</ToggleGroupItem>
                  </ToggleGroup>
                </FieldSet>
                {numbers.map((n) => (
                  <Field key={n.name}>
                    <FieldLabel htmlFor={n.name}>{n.label}</FieldLabel>
                    <Input id={n.name} name={n.name} type="number" inputMode="decimal" required min={LIMITS[n.name][0]} max={LIMITS[n.name][1]} step={n.step} defaultValue={shown?.[n.name]} />
                    {"hint" in n && <FieldDescription>{n.hint}</FieldDescription>}
                  </Field>
                ))}
                <div className="flex flex-col gap-2">
                  <Button type="submit" size="lg">Tính BMI và % mỡ</Button>
                  <Button type="button" size="lg" variant="outline" onClick={() => show(null)}>Đặt lại</Button>
                </div>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
        <HistoryCard
          logs={logs.filter((l): l is BodyLog => l.kind === "body")}
          describe={({ input }) => {
            const { bmi, fat } = bodyResult(input);
            return `BMI ${decimal(bmi)}, mỡ ${decimal(fat)}% (${SEX_LABEL[input.sex]}, ${input.age} tuổi, ${input.height} cm, ${input.weight} kg)`;
          }}
          onOpen={(l) => show(l.input)}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        {shown ? <Result key={round} input={shown} /> : <EmptyResult title="Chưa có kết quả" hint="Nhập đủ thông tin rồi bấm tính." />}
        <References shown={shown} />
      </div>
    </HealthPage>
  );
}
