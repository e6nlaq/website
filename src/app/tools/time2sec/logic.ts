export const TIME_UNITS = [
  "weeks",
  "days",
  "hours",
  "minutes",
  "seconds",
] as const;

export type TimeUnit = (typeof TIME_UNITS)[number];

export type Time2SecValues = Record<TimeUnit, string>;

/** 各単位が何秒にあたるか */
const SECONDS_PER_UNIT: Record<TimeUnit, bigint> = {
  weeks: 604800n,
  days: 86400n,
  hours: 3600n,
  minutes: 60n,
  seconds: 1n,
};

const INTEGER_PATTERN = /^\d+$/;
const SECONDS_FORMATTER = new Intl.NumberFormat("ja-JP");

/** 全角の数字を半角にし、前後の空白を除く */
export function normalizeTime2SecInput(value: string): string {
  return value
    .replace(/[０-９]/g, (char) =>
      String.fromCharCode(char.charCodeAt(0) - 0xfee0)
    )
    .trim();
}

export type Time2SecResult =
  | { kind: "invalid"; errors: Partial<Record<TimeUnit, string>> }
  | { kind: "ok"; seconds: bigint };

/**
 * 各単位の入力を合計して秒にする。空欄は0として扱い、
 * 0以上の整数以外が1つでもあれば invalid を返す。
 */
export function evaluateTime2Sec(values: Time2SecValues): Time2SecResult {
  const errors: Partial<Record<TimeUnit, string>> = {};
  let seconds = 0n;

  for (const unit of TIME_UNITS) {
    const normalized = normalizeTime2SecInput(values[unit]);
    if (normalized === "") continue;

    if (!INTEGER_PATTERN.test(normalized)) {
      errors[unit] = "0以上の整数を入力してください";
      continue;
    }

    seconds += BigInt(normalized) * SECONDS_PER_UNIT[unit];
  }

  if (Object.keys(errors).length > 0) {
    return { kind: "invalid", errors };
  }

  return { kind: "ok", seconds };
}

/** 秒数を3桁区切りにする */
export function formatSeconds(seconds: bigint): string {
  return SECONDS_FORMATTER.format(seconds);
}
