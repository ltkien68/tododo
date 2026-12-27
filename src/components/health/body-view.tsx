"use client";

import { Fragment, useState } from "react";
import { CircleCheck } from "lucide-react";
import { SexToggle } from "@/components/health/sex-toggle";
import { EmptyResult, HealthPage, HistoryCard, RESULT_IN } from "@/components/health/shared";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ACE_CLASSES, aceClass, ADULT_AGE, ADVICE_SOURCES, bodyResult, CDC_AVERAGES, cdcAverage, LIMITS, parseEntry, type BodyInput, type HealthLog, type Sex } from "@/lib/health";
import { useHealth } from "@/lib/health-store";
import { cn } from "@/lib/utils";

type BodyLog = Extract<HealthLog, { kind: "body" }>;

const SEX_LABEL: Record<Sex, string> = { female: "Nữ", male: "Nam" };
const decimal = (n: number) => n.toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("mt-0.5 text-xl tabular-nums", className)}>{value}</dd>
    </div>
  );
}

/** Within 1 point of the CDC average counts as the same. */
function compareToAverage(fat: number, average: number) {
  if (fat < average - 1) return "Tỷ lệ mỡ của bạn đang thấp hơn mức tham chiếu theo CDC. Hãy đảm bảo vẫn duy trì đủ dinh dưỡng.";
  if (fat > average + 1) return "Tỷ lệ mỡ của bạn đang cao hơn mức tham chiếu theo CDC. Nên tăng vận động và xem lại khẩu phần ăn.";
  return "Tỷ lệ mỡ của bạn đang ngang mức tham chiếu theo CDC. Hãy duy trì thói quen hiện tại.";
}

function Result({ input }: { input: BodyInput }) {
  const { bmi, fat, fatMass, leanMass } = bodyResult(input);
  const group = input.age >= ADULT_AGE ? aceClass(input.sex, fat) : null;
  const average = cdcAverage(input.sex, input.age);
  return (
    <Card className={RESULT_IN}>
      <CardHeader>
        <CardTitle>Kết quả</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Alert className="border-[#34c759]/40 bg-[#34c759]/10">
          <CircleCheck />
          <AlertTitle>Đã tính xong, xem chi tiết bên dưới.</AlertTitle>
        </Alert>
        <dl className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <Stat label="Tỷ lệ mỡ cơ thể ước tính (từ BMI)" value={`${decimal(fat)}%`} className="text-4xl font-semibold tracking-tight" />
          </div>
          <Stat label="Chỉ số BMI" value={decimal(bmi)} />
          <Stat label="Nhóm % mỡ cơ thể" value={group?.name ?? "Chỉ dành cho người lớn"} />
          <Separator className="col-span-2" />
          <Stat label="Khối lượng mỡ" value={`${decimal(fatMass)} kg`} className="text-base font-semibold" />
          <Stat label="Khối lượng nạc" value={`${decimal(leanMass)} kg`} className="text-base font-semibold" />
        </dl>
        {average !== undefined && (
          <>
            <Separator />
            <div className="flex flex-col gap-1">
              <p className="text-muted-foreground">Mức tham chiếu theo nhóm tuổi và giới tính (CDC)</p>
              <p className="font-semibold tabular-nums">{decimal(average)}%</p>
              <p>{compareToAverage(fat, average)}</p>
            </div>
          </>
        )}
        <Separator />
        {group ? (
          <div className="flex flex-col gap-2">
            <h3 className="font-medium">Nhắc nhở cho nhóm {group.name}</h3>
            <ul className="list-disc space-y-1 pl-5">
              {group.advice.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              Tham khảo, không thay cho tư vấn y tế. Nguồn:{" "}
              {ADVICE_SOURCES.map((s, i) => (
                <Fragment key={s.url}>
                  {i > 0 && ", "}
                  <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{s.name}</a>
                </Fragment>
              ))}
            </p>
          </div>
        ) : (
          <p className="text-muted-foreground">Kết quả của trẻ 5-17 tuổi tính theo công thức riêng. Nên hỏi bác sĩ nhi để được đánh giá theo biểu đồ tăng trưởng.</p>
        )}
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
                  <TableCell>{row.female.toLocaleString("vi-VN")}%</TableCell>
                  <TableCell>{row.male.toLocaleString("vi-VN")}%</TableCell>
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
                  <SexToggle value={sex} onChange={setSex} />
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
