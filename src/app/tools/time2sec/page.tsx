"use client";

import { ClipboardCopyIcon, Trash2Icon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ToolCard } from "@/components/tool-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useConfirm } from "@/hooks/useConfirm";
import {
  evaluateTime2Sec,
  formatSeconds,
  TIME_UNITS,
  type Time2SecValues,
  type TimeUnit,
} from "./logic";

const EMPTY_VALUES: Time2SecValues = {
  weeks: "",
  days: "",
  hours: "",
  minutes: "",
  seconds: "",
};

// 静的な定義はレンダーの外へ
const UNIT_FIELDS: readonly {
  unit: TimeUnit;
  label: string;
  id: string;
}[] = [
  { unit: "weeks", label: "週間", id: "time2sec-weeks" },
  { unit: "days", label: "日", id: "time2sec-days" },
  { unit: "hours", label: "時間", id: "time2sec-hours" },
  { unit: "minutes", label: "分", id: "time2sec-minutes" },
  { unit: "seconds", label: "秒", id: "time2sec-seconds" },
];

const HINT_ID = "time2sec-hint";

export default function Time2Sec() {
  const [values, setValues] = useState<Time2SecValues>(EMPTY_VALUES);
  const confirm = useConfirm();

  const result = useMemo(() => evaluateTime2Sec(values), [values]);
  const hasAnyInput = TIME_UNITS.some((unit) => values[unit].trim() !== "");

  const handleChange = (unit: TimeUnit, value: string) => {
    setValues((previous) => ({ ...previous, [unit]: value }));
  };

  const handleReset = async () => {
    const confirmed = await confirm({
      title: "入力をリセットしますか?",
      description: "入力した数値をすべて消去します。",
      ok: "リセット",
      variant: "destructive",
      icon: Trash2Icon,
    });
    if (!confirmed) return;

    setValues(EMPTY_VALUES);
    toast.success("リセットしました");
  };

  const copySeconds = async () => {
    if (result.kind !== "ok") return;

    try {
      await navigator.clipboard.writeText(result.seconds.toString());
      toast.success("秒数をコピーしました");
    } catch {
      toast.error("秒数をコピーできませんでした", {
        description: "ブラウザの権限を確認してください",
      });
    }
  };

  return (
    <div className="flex max-w-full flex-col items-center justify-center gap-y-8">
      <ToolCard
        title="Time2sec"
        description="週間・日・時間・分・秒を入力すると、合計の秒数をリアルタイムで計算します。"
        onReset={handleReset}
      >
        <FieldGroup className="gap-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {UNIT_FIELDS.map(({ unit, label, id }) => {
              const error =
                result.kind === "invalid" ? result.errors[unit] : undefined;
              const errorId = `${id}-error`;

              return (
                <Field key={unit} data-invalid={error !== undefined}>
                  <FieldLabel htmlFor={id}>{label}</FieldLabel>
                  <Input
                    id={id}
                    value={values[unit]}
                    onChange={(event) => handleChange(unit, event.target.value)}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="0"
                    autoComplete="off"
                    spellCheck={false}
                    className="text-right font-code tabular-nums"
                    aria-invalid={error !== undefined || undefined}
                    aria-describedby={
                      error !== undefined ? `${errorId} ${HINT_ID}` : HINT_ID
                    }
                  />
                  {error !== undefined && (
                    <FieldError id={errorId}>{error}</FieldError>
                  )}
                </Field>
              );
            })}
          </div>
          <FieldDescription id={HINT_ID}>
            空欄は0として扱います。全角数字も使用できます。
          </FieldDescription>
        </FieldGroup>
      </ToolCard>

      <Card className="w-2xl max-w-full">
        <CardHeader>
          <CardTitle>秒数</CardTitle>
          <CardDescription>
            {result.kind === "invalid"
              ? "入力に誤りがあるため計算できません"
              : hasAnyInput
                ? "入力した時間を秒に変換した結果"
                : "空欄は0秒として計算されます"}
          </CardDescription>
          <CardAction>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={copySeconds}
              disabled={result.kind !== "ok"}
            >
              <ClipboardCopyIcon data-icon="inline-start" />
              コピー
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <div aria-live="polite" aria-atomic="true">
            {result.kind === "ok" ? (
              <p className="break-all text-5xl font-bold tabular-nums tracking-wider font-code">
                <span data-testid="seconds-value">
                  {formatSeconds(result.seconds)}
                </span>
                <span className="ml-2 text-2xl font-semibold text-muted-foreground">
                  秒
                </span>
              </p>
            ) : (
              <p className="text-5xl font-bold tracking-wider font-code text-muted-foreground">
                --
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
