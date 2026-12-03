import { expect, type Page, test } from "@playwright/test";
import { fillStable } from "./utils";

function field(page: Page, label: string) {
  return page.getByLabel(label, { exact: true });
}

function secondsValue(page: Page) {
  return page.getByTestId("seconds-value");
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
  await fillStable(field(page, "週間"), "1");
  await fillStable(field(page, "日"), "2");
  await fillStable(field(page, "時間"), "3");
  await fillStable(field(page, "分"), "4");
  await fillStable(field(page, "秒"), "5");

  await expect(secondsValue(page)).toHaveText("788,645");
  await expect(page.getByText("入力した時間を秒に変換した結果")).toBeVisible();
});

test("送信操作なしで入力に追従する", async ({ page }) => {
  await fillStable(field(page, "日"), "1");
  await expect(secondsValue(page)).toHaveText("86,400");

  await fillStable(field(page, "日"), "2");
  await expect(secondsValue(page)).toHaveText("172,800");
});

test("全角数字も受け付ける", async ({ page }) => {
  await fillStable(field(page, "時間"), "１");
  await fillStable(field(page, "分"), "３０");

  await expect(secondsValue(page)).toHaveText("5,400");
});

test("不正な入力ではエラーを表示してコピーを無効にする", async ({ page }) => {
  await fillStable(field(page, "分"), "1.5");

  await expect(page.getByText("0以上の整数を入力してください")).toBeVisible();
  await expect(page.getByText("--", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "コピー" })).toBeDisabled();

  await fillStable(field(page, "分"), "90");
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

  await fillStable(field(page, "日"), "1");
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
  await fillStable(field(page, "週間"), "1");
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
