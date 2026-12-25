import { describe, expect, test } from "bun:test";
import {
  drawKanji,
  formatCodePoint,
  getCandidateCodePoints,
  getCandidateCount,
  getKanjiSearchUrl,
  getMatchingRangeIds,
  getRangeLabels,
  isInUnicodeCjk,
  KANJI_RANGE_IDS,
} from "@/app/tools/kanji-gacha/logic";

describe("Kanji Gachaの範囲データ", () => {
  test("JIS各水準と常用漢字の文字数が公式の件数と一致する", () => {
    expect(getCandidateCount(["jis1"])).toBe(2965);
    expect(getCandidateCount(["jis2"])).toBe(3390);
    expect(getCandidateCount(["jis3"])).toBe(1259);
    expect(getCandidateCount(["jis4"])).toBe(2436);
    expect(getCandidateCount(["joyo"])).toBe(2136);
  });

  test("その他は他の範囲に含まれないCJK統合漢字92,017字", () => {
    expect(getCandidateCount(["other"])).toBe(92017);
  });

  test("JIS各水準は互いに重複しない", () => {
    const levels = ["jis1", "jis2", "jis3", "jis4"] as const;
    const total = levels.reduce(
      (sum, level) => sum + getCandidateCount([level]),
      0
    );
    expect(getCandidateCount(levels)).toBe(total);
  });

  test("常用漢字はすべてJIS第1〜4水準に含まれる", () => {
    expect(getCandidateCount(["jis1", "jis2", "jis3", "jis4"])).toBe(10050);
    expect(getCandidateCount(["jis1", "jis2", "jis3", "jis4", "joyo"])).toBe(
      10050
    );
  });

  test("その他はJIS各水準・常用漢字と重複せず、和集合は単純な合計になる", () => {
    // JIS第3・4水準にはUnicodeの互換漢字が82字含まれるが、
    // それらはCJK統合漢字ではないためその他にも含まれない
    expect(getCandidateCount(["other", "jis1"])).toBe(92017 + 2965);
    expect(getCandidateCount(["other", "jis2"])).toBe(92017 + 3390);
    expect(getCandidateCount(["other", "jis3"])).toBe(92017 + 1259);
    expect(getCandidateCount(["other", "jis4"])).toBe(92017 + 2436);
    expect(getCandidateCount(["other", "joyo"])).toBe(92017 + 2136);
    expect(getCandidateCount([...KANJI_RANGE_IDS])).toBe(92017 + 10050);
  });

  test("その他はUnicode 18.0.0のCJK統合漢字(拡張A〜J)を含む", () => {
    expect(isInUnicodeCjk(0x3400)).toBe(true);
    expect(isInUnicodeCjk(0x9fff)).toBe(true);
    expect(isInUnicodeCjk(0x20000)).toBe(true);
    expect(isInUnicodeCjk(0x2ee5d)).toBe(true);
    expect(isInUnicodeCjk(0x33479)).toBe(true);
    expect(isInUnicodeCjk(0x3347a)).toBe(false);
    expect(isInUnicodeCjk(0x4dc0)).toBe(false);
    expect(isInUnicodeCjk(0xf900)).toBe(false);
  });

  test("互換漢字はその他に含まれない", () => {
    // U+FA30 はJIS第3水準に収録された互換漢字
    expect(getMatchingRangeIds(0xfa30)).toContain("jis3");
    expect(getMatchingRangeIds(0xfa30)).not.toContain("other");
  });
});

describe("範囲の判定", () => {
  test("日はJIS第1水準と常用漢字に含まれ、その他には含まれない", () => {
    expect(getMatchingRangeIds(0x65e5)).toEqual(["jis1", "joyo"]);
    expect(getRangeLabels(0x65e5)).toEqual(["JIS第1水準", "常用漢字"]);
  });

  test("常用漢字の追加字とJIS第3水準の関係を判定できる", () => {
    expect(getMatchingRangeIds(0x525d)).toEqual(["jis3", "joyo"]);
    expect(getRangeLabels(0x20b9f)).toEqual(["JIS第3水準", "常用漢字"]);
  });

  test("どの範囲にも該当しないCJK統合漢字だけがその他になる", () => {
    expect(getMatchingRangeIds(0x3400)).toEqual(["other"]);
    expect(getMatchingRangeIds(0x33479)).toEqual(["other"]);
    expect(getRangeLabels(0x33479)).toEqual(["その他"]);
  });
});

describe("getCandidateCodePoints", () => {
  test("重複する範囲を選んでも候補は重複しない", () => {
    const candidates = getCandidateCodePoints(["jis1", "joyo", "jis1"]);
    expect(candidates.length).toBe(2965 + 34);
    expect(new Set(candidates).size).toBe(candidates.length);
  });

  test("同じ選択なら候補の順序も安定する", () => {
    expect(getCandidateCodePoints(["jis3", "jis1"])).toEqual(
      getCandidateCodePoints(["jis1", "jis3"])
    );
  });

  test("未選択なら候補は空", () => {
    expect(getCandidateCodePoints([])).toEqual([]);
    expect(getCandidateCount([])).toBe(0);
  });
});

describe("drawKanji", () => {
  test("未選択なら抽選しない", () => {
    expect(drawKanji([], () => 0)).toBeNull();
  });

  test("乱数に応じて候補から1文字を選ぶ", () => {
    const candidates = getCandidateCodePoints(["jis1"]);
    const first = drawKanji(["jis1"], () => 0);
    const middle = drawKanji(["jis1"], () => 0.5);
    const last = drawKanji(["jis1"], () => 1);

    expect(first?.codePoint).toBe(candidates[0]);
    expect(middle?.codePoint).toBe(
      candidates[Math.floor(candidates.length / 2)]
    );
    expect(last?.codePoint).toBe(candidates[candidates.length - 1]);
    expect(first?.char).toBe(String.fromCodePoint(candidates[0]!));
    expect(first?.rangeLabels).toEqual(["JIS第1水準", "常用漢字"]);
    expect(first?.codePointLabel).toBe(formatCodePoint(candidates[0]!));
  });

  test("重複を含む選択でも和集合から選ぶ", () => {
    const pool = getCandidateCodePoints(["jis3", "joyo"]);
    const result = drawKanji(["jis3", "joyo", "jis3"], () => 0.999999);
    expect(result?.codePoint).toBe(pool[pool.length - 1]);
  });

  test("その他だけの選択ではUnicodeのCJK統合漢字から選ぶ", () => {
    const result = drawKanji(["other"], () => 0);
    expect(result).not.toBeNull();
    expect(result?.codePoint).toBe(0x3400);
    expect(result?.rangeLabels).toEqual(["その他"]);
  });
});

describe("getKanjiSearchUrl", () => {
  test("漢字をGoogle検索のURLにする", () => {
    expect(getKanjiSearchUrl("漢")).toBe(
      "https://www.google.com/search?q=%E6%BC%A2"
    );
  });

  test("サロゲートペアの漢字もエンコードする", () => {
    expect(getKanjiSearchUrl(String.fromCodePoint(0x33479))).toBe(
      "https://www.google.com/search?q=%F0%B3%91%B9"
    );
  });
});

describe("formatCodePoint", () => {
  test("U+XXXX形式で表示する", () => {
    expect(formatCodePoint(0x4e9c)).toBe("U+4E9C");
    expect(formatCodePoint(0x20000)).toBe("U+20000");
    expect(formatCodePoint(0x33479)).toBe("U+33479");
  });
});
