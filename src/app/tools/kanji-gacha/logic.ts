import { CJK_UNIFIED_RANGES, JIS_LEVEL_CHARS, JOYO_CHARS } from "./data";

export const KANJI_RANGE_IDS = [
  "jis1",
  "jis2",
  "jis3",
  "jis4",
  "joyo",
  "other",
] as const;

export type KanjiRangeId = (typeof KANJI_RANGE_IDS)[number];

type NamedRangeId = Exclude<KanjiRangeId, "other">;

export const KANJI_RANGES = [
  { id: "jis1", label: "JIS第1水準" },
  { id: "jis2", label: "JIS第2水準" },
  { id: "jis3", label: "JIS第3水準" },
  { id: "jis4", label: "JIS第4水準" },
  { id: "joyo", label: "常用漢字" },
  { id: "other", label: "その他" },
] as const satisfies readonly { id: KanjiRangeId; label: string }[];

export const KANJI_RANGE_LABELS = Object.fromEntries(
  KANJI_RANGES.map((range) => [range.id, range.label])
) as Record<KanjiRangeId, string>;

export const DEFAULT_SELECTED_RANGES: readonly KanjiRangeId[] = ["jis1"];

const NAMED_RANGE_IDS: readonly NamedRangeId[] = [
  "jis1",
  "jis2",
  "jis3",
  "jis4",
  "joyo",
];

function toCodePoints(text: string): number[] {
  const codePoints: number[] = [];
  for (const char of text) {
    const codePoint = char.codePointAt(0);
    if (codePoint !== undefined) codePoints.push(codePoint);
  }
  return codePoints;
}

const NAMED_RANGE_CODE_POINTS: Record<NamedRangeId, readonly number[]> = {
  jis1: toCodePoints(JIS_LEVEL_CHARS[1]),
  jis2: toCodePoints(JIS_LEVEL_CHARS[2]),
  jis3: toCodePoints(JIS_LEVEL_CHARS[3]),
  jis4: toCodePoints(JIS_LEVEL_CHARS[4]),
  joyo: toCodePoints(JOYO_CHARS),
};

const NAMED_RANGE_SETS: Record<NamedRangeId, ReadonlySet<number>> = {
  jis1: new Set(NAMED_RANGE_CODE_POINTS.jis1),
  jis2: new Set(NAMED_RANGE_CODE_POINTS.jis2),
  jis3: new Set(NAMED_RANGE_CODE_POINTS.jis3),
  jis4: new Set(NAMED_RANGE_CODE_POINTS.jis4),
  joyo: new Set(NAMED_RANGE_CODE_POINTS.joyo),
};

const NAMED_CODE_POINT_SET: ReadonlySet<number> = new Set(
  NAMED_RANGE_IDS.flatMap((id) => NAMED_RANGE_CODE_POINTS[id])
);

/** 「その他」の候補。CJK統合漢字のうち、他のどの範囲にも含まれない文字だけ */
const OTHER_CODE_POINTS: readonly number[] = (() => {
  const codePoints: number[] = [];
  for (const [start, end] of CJK_UNIFIED_RANGES) {
    for (let codePoint = start; codePoint <= end; codePoint += 1) {
      if (!NAMED_CODE_POINT_SET.has(codePoint)) codePoints.push(codePoint);
    }
  }
  return codePoints;
})();

/** Unicode の CJK Unified Ideographs(拡張A〜J、互換漢字を除く)か */
export function isInUnicodeCjk(codePoint: number): boolean {
  return CJK_UNIFIED_RANGES.some(
    ([start, end]) => codePoint >= start && codePoint <= end
  );
}

/**
 * 該当するすべての範囲 ID を返す。
 * 「その他」は他のどの範囲にも該当しない CJK 統合漢字だけに付く。
 */
export function getMatchingRangeIds(codePoint: number): KanjiRangeId[] {
  const ranges: KanjiRangeId[] = [];
  for (const id of NAMED_RANGE_IDS) {
    if (NAMED_RANGE_SETS[id].has(codePoint)) ranges.push(id);
  }
  if (ranges.length === 0 && isInUnicodeCjk(codePoint)) ranges.push("other");
  return ranges;
}

/**
 * 結果に表示する範囲名。JIS各水準・常用漢字に該当する場合はそれらを返し、
 * どれにも該当しない Unicode の CJK 統合漢字だけ「その他」とする。
 */
export function getRangeLabels(codePoint: number): string[] {
  return getMatchingRangeIds(codePoint).map((id) => KANJI_RANGE_LABELS[id]);
}

function collectCandidateSet(
  selectedRanges: readonly KanjiRangeId[]
): Set<number> {
  const selected = new Set(selectedRanges);
  const candidates = new Set<number>();

  for (const id of KANJI_RANGE_IDS) {
    if (!selected.has(id)) continue;

    if (id === "other") {
      for (const codePoint of OTHER_CODE_POINTS) {
        candidates.add(codePoint);
      }
      continue;
    }

    for (const codePoint of NAMED_RANGE_CODE_POINTS[id]) {
      candidates.add(codePoint);
    }
  }

  return candidates;
}

/** 選択した範囲の和集合(重複を除いた候補)のコードポイント一覧 */
export function getCandidateCodePoints(
  selectedRanges: readonly KanjiRangeId[]
): number[] {
  return [...collectCandidateSet(selectedRanges)];
}

/** 選択した範囲の和集合(重複を除いた候補)の文字数 */
export function getCandidateCount(
  selectedRanges: readonly KanjiRangeId[]
): number {
  return collectCandidateSet(selectedRanges).size;
}

/** コードポイントを U+XXXX 形式にする */
export function formatCodePoint(codePoint: number): string {
  return `U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}`;
}

/** 漢字1文字のGoogle検索URLを返す */
export function getKanjiSearchUrl(char: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(char)}`;
}

export interface KanjiDrawResult {
  char: string;
  codePoint: number;
  codePointLabel: string;
  rangeLabels: string[];
}

export type RandomFn = () => number;

/**
 * 選択した範囲の和集合から1文字を等確率で選ぶ。
 * 範囲が未選択なら null を返す。
 */
export function drawKanji(
  selectedRanges: readonly KanjiRangeId[],
  random: RandomFn = Math.random
): KanjiDrawResult | null {
  const candidates = getCandidateCodePoints(selectedRanges);
  if (candidates.length === 0) return null;

  const rawIndex = Math.floor(random() * candidates.length);
  const index = Math.min(Math.max(rawIndex, 0), candidates.length - 1);
  const codePoint = candidates[index];
  if (codePoint === undefined) return null;

  return {
    char: String.fromCodePoint(codePoint),
    codePoint,
    codePointLabel: formatCodePoint(codePoint),
    rangeLabels: getRangeLabels(codePoint),
  };
}
