import { describe, expect, test } from "bun:test";
import {
  evaluateTime2Sec,
  formatSeconds,
  normalizeTime2SecInput,
  type Time2SecValues,
} from "@/app/tools/time2sec/logic";

const EMPTY: Time2SecValues = {
  weeks: "",
  days: "",
  hours: "",
  minutes: "",
  seconds: "",
};

function values(patch: Partial<Time2SecValues>): Time2SecValues {
  return { ...EMPTY, ...patch };
}

function secondsOf(patch: Partial<Time2SecValues>): bigint {
  const result = evaluateTime2Sec(values(patch));
  if (result.kind !== "ok") throw new Error("計算に失敗しました");
  return result.seconds;
}

describe("normalizeTime2SecInput", () => {
  test("全角数字を半角にし、前後の空白を除く", () => {
    expect(normalizeTime2SecInput("１２３")).toBe("123");
    expect(normalizeTime2SecInput(" 42 ")).toBe("42");
    expect(normalizeTime2SecInput("\u3000７\u3000")).toBe("7");
  });

  test("半角の入力は変えない", () => {
    expect(normalizeTime2SecInput("86400")).toBe("86400");
  });
});

describe("evaluateTime2Sec", () => {
  test("すべて空欄なら0秒", () => {
    expect(evaluateTime2Sec(EMPTY)).toEqual({ kind: "ok", seconds: 0n });
  });

  test("各単位を秒に変換する", () => {
    expect(secondsOf({ weeks: "1" })).toBe(604800n);
    expect(secondsOf({ days: "2" })).toBe(172800n);
    expect(secondsOf({ hours: "25" })).toBe(90000n);
    expect(secondsOf({ minutes: "90" })).toBe(5400n);
    expect(secondsOf({ seconds: "30" })).toBe(30n);
  });

  test("複数の単位を合計する", () => {
    expect(
      secondsOf({
        weeks: "1",
        days: "2",
        hours: "3",
        minutes: "4",
        seconds: "5",
      })
    ).toBe(788645n);
  });

  test("空欄は0として合計する", () => {
    expect(secondsOf({ days: "1", minutes: "" })).toBe(86400n);
  });

  test("全角数字も受け付ける", () => {
    expect(secondsOf({ hours: "１", minutes: "３０" })).toBe(5400n);
  });

  test("前後の空白は無視する", () => {
    expect(secondsOf({ minutes: " 2 " })).toBe(120n);
  });

  test("安全整数の上限を超えても正確に計算する", () => {
    expect(secondsOf({ weeks: "400000000000" })).toBe(241920000000000000n);
    expect(secondsOf({ weeks: "12345678901234567890" }).toString()).toBe(
      "7466666599466666659872000"
    );
  });

  test("0以上の整数以外は不正", () => {
    for (const input of ["-1", "1.5", "abc", "1 2", "＋1", "1e3"]) {
      const result = evaluateTime2Sec(values({ hours: input }));
      expect(result.kind).toBe("invalid");
      if (result.kind !== "invalid") return;
      expect(result.errors.hours).toBe("0以上の整数を入力してください");
    }
  });

  test("複数の欄が不正ならすべて返す", () => {
    const result = evaluateTime2Sec(
      values({ weeks: "a", days: "1", seconds: "2.5" })
    );
    expect(result.kind).toBe("invalid");
    if (result.kind !== "invalid") return;
    expect(Object.keys(result.errors).sort()).toEqual(["seconds", "weeks"]);
  });
});

describe("formatSeconds", () => {
  test("3桁区切りにする", () => {
    expect(formatSeconds(0n)).toBe("0");
    expect(formatSeconds(1234567n)).toBe("1,234,567");
  });
});
