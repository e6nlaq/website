import { expect, type Locator, type Page, test } from "@playwright/test";
import { retryUntil } from "./utils";

function field(page: Page, label: string) {
  return page.getByLabel(label, { exact: true });
}

function secondsValue(page: Page) {
  return page.getByTestId("seconds-value");
}

/**
 * WebKit ではハイドレーション前の入力が DOM に残ったまま React の state に
 * 届かないことがある。同じ値への fill はイベントを発火しないため、一度
 * 空にしてから入力し、state 更新のきっかけを作る。
 */
async function forceFill(locator: Locator, value: string) {
  await locator.fill("");
  await locator.fill(value);
}

/**
 * 値を入れたあと、計算結果が期待どおりになるまで入力ごとリトライする。
 */
async function fillUntilSeconds(
  page: Page,
  label: string,
  value: string,
  expected: string
) {
  await retryUntil(
    () => forceFill(field(page, label), value),
    async () => (await secondsValue(page).textContent()) === expected
  );
}

async function fillUntilError(page: Page, label: string, value: string) {
  await retryUntil(
    () => forceFill(field(page, label), value),
    () => page.getByText("0以上の整数を入力してください").isVisible()
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto("/tools/time2sec");
  await expect(
    page.getByText(
      "週間・日・時間・分・秒を入力すると、合計の秒数をリアルタイムで計算します。"
    )
  ).toBeVisible();
});

test("すべての単位を合計して秒で表示する", async ({ page }) => {
  await fillUntilSeconds(page, "週間", "1", "604,800");
  await fillUntilSeconds(page, "日", "2", "777,600");
  await fillUntilSeconds(page, "時間", "3", "788,400");
  await fillUntilSeconds(page, "分", "4", "788,640");
  await fillUntilSeconds(page, "秒", "5", "788,645");

  await expect(secondsValue(page)).toHaveText("788,645");
  await expect(page.getByText("入力した時間を秒に変換した結果")).toBeVisible();
});

test("送信操作なしで入力に追従する", async ({ page }) => {
  await fillUntilSeconds(page, "日", "1", "86,400");
  await expect(secondsValue(page)).toHaveText("86,400");

  await fillUntilSeconds(page, "日", "2", "172,800");
  await expect(secondsValue(page)).toHaveText("172,800");
});

test("全角数字も受け付ける", async ({ page }) => {
  await fillUntilSeconds(page, "時間", "１", "3,600");
  await fillUntilSeconds(page, "分", "３０", "5,400");

  await expect(secondsValue(page)).toHaveText("5,400");
});

test("不正な入力ではエラーを表示してコピーを無効にする", async ({ page }) => {
  await fillUntilError(page, "分", "1.5");

  await expect(page.getByText("0以上の整数を入力してください")).toBeVisible();
  await expect(page.getByText("--", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "コピー" })).toBeDisabled();

  await fillUntilSeconds(page, "分", "90", "5,400");
  await expect(page.getByText("0以上の整数を入力してください")).toBeHidden();
  await expect(secondsValue(page)).toHaveText("5,400");
});

test("秒数を区切りなしの数字でコピーできる", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (value: string) => {
          (window as Window & { __copiedText?: string }).__copiedText = value;
        },
      },
    });
  });
  await page.reload();

  await fillUntilSeconds(page, "日", "1", "86,400");
  await expect(secondsValue(page)).toHaveText("86,400");

  await page.getByRole("button", { name: "コピー" }).click();

  await expect(page.getByText("秒数をコピーしました")).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as Window & { __copiedText?: string }).__copiedText
      )
    )
    .toBe("86400");
});

test("リセットは確認ダイアログを経て実行される", async ({ page }) => {
  await fillUntilSeconds(page, "週間", "1", "604,800");
  await expect(secondsValue(page)).toHaveText("604,800");

  const dialog = page.getByRole("alertdialog");

  await page.getByRole("button", { name: "リセット" }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("入力をリセットしますか?")).toBeVisible();

  await dialog.getByRole("button", { name: "キャンセル" }).click();
  await expect(dialog).toBeHidden();
  await expect(field(page, "週間")).toHaveValue("1");

  await page.getByRole("button", { name: "リセット" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "リセット" }).click();

  await expect(field(page, "週間")).toHaveValue("");
  await expect(secondsValue(page)).toHaveText("0");
  await expect(page.getByText("リセットしました")).toBeVisible();
});
