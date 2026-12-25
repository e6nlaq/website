import type { ToolMeta } from "@/types/meta";

export const toolMeta = {
  "": {
    title: "Home",
    description: "e6nlaqのホームページ・ツール公開場所",
    keywords: ["e6nlaq", "e6nlaq's Lab", "ツール"],
  },
  "tools/ajl-simulator": {
    title: "AJL Simulator",
    description:
      "次回のパフォーマンスからAJLスコアの推移をシミュレーションするツール",
    logo: "/icon/ajl.png",
    keywords: ["AJL", "AtCoder", "シミュレーター", "スコア", "推移"],
  },
  wind: {
    title: "wind, hidden",
    description: "?",
    index: false,
  },
  "tools/mod": {
    title: "Reverse Mod",
    description: "有理数modをいい感じに元に戻すツール",
    logo: "/icon/mod.png",
    keywords: [
      "e6nlaq",
      "有理数mod",
      "確率mod",
      "逆元",
      "mod",
      "復元",
      "競プロ",
      "競技プログラミング",
    ],
  },
  "tools/qr-reader": {
    title: "QR Reader",
    description: "画像とカメラからQRコードを読み取るツール",
    logo: "/icon/qr-reader.png",
    keywords: [
      "QRコード",
      "QR",
      "二次元コード",
      "読み取り",
      "スキャナー",
      "画像",
      "カメラ",
    ],
  },
  "tools/red-sheet": {
    title: "Red Sheet",
    description: "撮った写真に動かせる赤シートを重ねる暗記ツール",
    logo: "/icon/red-sheet.png",
    keywords: ["赤シート", "暗記", "勉強", "カメラ", "写真", "シート"],
  },
  "tools/rinu-checker": {
    title: "rinu.jp Checker 2",
    description: "rinu.jpに特定ツールが仕込まれているかチェックするツール",
    logo: "/icon/rinu.png",
    keywords: [
      "rinu.cf",
      "rinu.jp",
      "特定",
      "特定ツール",
      "判定",
      "チェッカー",
      "チェック",
      "位置情報",
    ],
  },
  "tools/clock": {
    title: "Clock",
    description: "シンプルなデジタル時計",
    logo: "/icon/clock.png",
    keywords: [
      "時計",
      "デジタル時計",
      "時刻",
      "日付",
      "UNIX時間",
      "エポック秒",
    ],
  },
  "tools/sum-times": {
    title: "Sum Times",
    description: "HH:MM時間合計ツール",
    logo: "/icon/sum-times.png",
    keywords: ["時間", "合計", "時間計算", "HH:MM", "集計", "タイムカード"],
  },
  "tools/time2sec": {
    title: "Time2sec",
    description: "週間・日・時間・分・秒をまとめて秒に変換するツール",
    logo: "/icon/time2sec.png",
    keywords: ["時間", "秒", "変換", "秒数", "週間", "計算", "Time2sec"],
  },
  "tools/kanji-gacha": {
    title: "Kanji Gacha",
    description: "選んだ範囲から漢字を1文字ランダムに選ぶガチャ",
    logo: "/icon/kanji-gacha.png",
    keywords: [
      "漢字",
      "ガチャ",
      "ランダム",
      "JIS",
      "JIS第1水準",
      "JIS第2水準",
      "JIS第3水準",
      "JIS第4水準",
      "常用漢字",
      "Unicode",
    ],
  },
  tools: {
    title: "Tools",
    description: "e6nlaq's Labで公開しているツール一覧",
    keywords: ["e6nlaq", "e6nlaq's Lab", "ツール"],
  },
  about: {
    title: "About",
    description: "e6nlaqについて",
  },
} as const satisfies Record<string, ToolMeta>;

export const siteUrl = "https://e6nlaq.vercel.app";
export type ToolKeys = keyof typeof toolMeta;
