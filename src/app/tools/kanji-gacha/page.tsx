"use client";

import {
  ClipboardCopyIcon,
  SquareArrowOutUpRightIcon,
  Trash2Icon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ToolCard } from "@/components/tool-card";
import { Button, buttonVariants } from "@/components/ui/button";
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
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useConfirm } from "@/hooks/useConfirm";
import {
  DEFAULT_SELECTED_RANGES,
  drawKanji,
  getCandidateCount,
  getKanjiSearchUrl,
  KANJI_RANGE_IDS,
  KANJI_RANGES,
  type KanjiDrawResult,
  type KanjiRangeId,
} from "./logic";

const NO_SELECTION_MESSAGE = "範囲を1つ以上選択してください";
const NUMBER_FORMATTER = new Intl.NumberFormat("ja-JP");
const KANJI_RANGE_ID_SET: ReadonlySet<string> = new Set(KANJI_RANGE_IDS);

function isKanjiRangeId(value: string): value is KanjiRangeId {
  return KANJI_RANGE_ID_SET.has(value);
}

export default function KanjiGacha() {
  const [selectedRanges, setSelectedRanges] = useState<KanjiRangeId[]>([
    ...DEFAULT_SELECTED_RANGES,
  ]);
  const [result, setResult] = useState<KanjiDrawResult | null>(null);
  const confirm = useConfirm();

  const hasSelection = selectedRanges.length > 0;
  const candidateCount = useMemo(
    () => getCandidateCount(selectedRanges),
    [selectedRanges]
  );

  const handleDraw = () => {
    if (!hasSelection) return;
    const nextResult = drawKanji(selectedRanges);
    if (nextResult) setResult(nextResult);
  };

  const handleReset = async () => {
    const confirmed = await confirm({
      title: "入力をリセットしますか?",
      description:
        "選択した範囲を初期状態(JIS第1水準のみ)に戻し、抽選結果を消去します。",
      ok: "リセット",
      variant: "destructive",
      icon: Trash2Icon,
    });
    if (!confirmed) return;

    setSelectedRanges([...DEFAULT_SELECTED_RANGES]);
    setResult(null);
    toast.success("リセットしました");
  };

  const copyKanji = async () => {
    if (!result) return;

    try {
      await navigator.clipboard.writeText(result.char);
      toast.success("漢字をコピーしました");
    } catch {
      toast.error("漢字をコピーできませんでした", {
        description: "ブラウザの権限を確認してください",
      });
    }
  };

  return (
    <div className="flex max-w-full flex-col items-center justify-center gap-y-8">
      <ToolCard
        title="Kanji Gacha"
        description="範囲を選んでボタンを押すと、その中から漢字を1文字ランダムに選びます。"
        actionLabel="ガチャを引く"
        actionDisabled={!hasSelection}
        onAction={handleDraw}
        onReset={handleReset}
      >
        <FieldGroup>
          <FieldSet>
            <FieldLegend>範囲</FieldLegend>
            <Field data-invalid={!hasSelection}>
              <ToggleGroup
                multiple
                value={selectedRanges}
                onValueChange={(values) =>
                  setSelectedRanges(values.filter(isKanjiRangeId))
                }
                aria-label="範囲"
                className="flex flex-wrap gap-2"
              >
                {KANJI_RANGES.map((range) => (
                  <ToggleGroupItem
                    key={range.id}
                    value={range.id}
                    variant="outline"
                    className="aria-pressed:border-ring aria-pressed:ring-2 aria-pressed:ring-ring/50"
                  >
                    {range.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <FieldDescription className="text-pretty">
                複数選択でき、重複を除いた和集合から1文字を等確率で選びます。「その他」はJIS第1〜4水準・常用漢字のいずれにも含まれないUnicodeのCJK統合漢字(拡張A〜J)で、互換漢字は含みません。
              </FieldDescription>
              <p className="text-sm text-muted-foreground">
                現在の候補:{" "}
                <span className="font-semibold text-foreground tabular-nums">
                  {NUMBER_FORMATTER.format(candidateCount)}字
                </span>
              </p>
              {!hasSelection && <FieldError>{NO_SELECTION_MESSAGE}</FieldError>}
            </Field>
          </FieldSet>
        </FieldGroup>
      </ToolCard>

      <Card className="w-2xl max-w-full">
        <CardHeader>
          <CardTitle>抽選結果</CardTitle>
          <CardDescription>
            {result
              ? "選ばれた漢字"
              : "「ガチャを引く」を押すと、ここに結果が表示されます"}
          </CardDescription>
          <CardAction>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={copyKanji}
              disabled={!result}
            >
              <ClipboardCopyIcon data-icon="inline-start" />
              コピー
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <div aria-live="polite" aria-atomic="true">
            {result ? (
              <div className="flex flex-col items-center gap-6 py-2">
                <p
                  className="text-8xl leading-none font-bold tracking-widest sm:text-9xl"
                  data-testid="kanji-result"
                >
                  {result.char}
                </p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  <dt className="text-muted-foreground">範囲</dt>
                  <dd className="font-medium" data-testid="kanji-result-range">
                    {result.rangeLabels.join("・")}
                  </dd>
                  <dt className="text-muted-foreground">コードポイント</dt>
                  <dd
                    className="font-code tabular-nums"
                    data-testid="kanji-result-codepoint"
                  >
                    {result.codePointLabel}
                  </dd>
                </dl>
                <div
                  className="flex flex-col items-center gap-2"
                  data-testid="kanji-result-search"
                >
                  <p className="text-xs text-muted-foreground">
                    この漢字を調べる
                  </p>
                  <a
                    href={getKanjiSearchUrl(result.char)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                    })}
                  >
                    Googleで検索
                    <SquareArrowOutUpRightIcon
                      data-icon="inline-end"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </div>
            ) : (
              <p
                className="py-6 text-center text-7xl leading-none font-bold text-muted-foreground/40"
                aria-hidden="true"
              >
                ?
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
