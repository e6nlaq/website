import { expect, type Page, test } from "@playwright/test";
import { retryUntil } from "./utils";

function rangeButton(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

function drawButton(page: Page) {
  return page.getByRole("button", { name: "ガチャを引く", exact: true });
}

function resultKanji(page: Page) {
  return page.getByTestId("kanji-result");
}

async function setRange(page: Page, name: string, pressed: boolean) {
  const button = rangeButton(page, name);
  const expected = String(pressed);
  await retryUntil(
    async () => {
      if ((await button.getAttribute("aria-pressed")) === expected) return;
      await button.click();
    },
    async () => (await button.getAttribute("aria-pressed")) === expected
  );
}

async function drawUntilResult(page: Page) {
  await retryUntil(
    () => drawButton(page).click(),
    async () => (await resultKanji(page).count()) > 0
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto("/tools/kanji-gacha");
  await expect(
    page.getByText(
      "範囲を選んでボタンを押すと、その中から漢字を1文字ランダムに選びます。"
    )
  ).toBeVisible();
});

test("初期状態はJIS第1水準のみ選択され、抽選はボタンを押すまで行われない", async ({
  page,
}) => {
  await expect(rangeButton(page, "JIS第1水準")).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  for (const name of [
    "JIS第2水準",
    "JIS第3水準",
    "JIS第4水準",
    "常用漢字",
    "その他",
  ]) {
    await expect(rangeButton(page, name)).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  }

  await expect(page.getByText("2,965字", { exact: true })).toBeVisible();
  await expect(drawButton(page)).toBeEnabled();
  await expect(resultKanji(page)).toHaveCount(0);
  await expect(page.getByTestId("kanji-result-search")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "コピー" })).toBeDisabled();
});

test("ガチャを引くと漢字・範囲・コードポイントを表示する", async ({ page }) => {
  await drawUntilResult(page);

  const kanji = (await resultKanji(page).textContent())?.trim() ?? "";
  expect(Array.from(kanji)).toHaveLength(1);
  await expect(page.getByTestId("kanji-result-range")).toContainText(
    "JIS第1水準"
  );
  await expect(page.getByTestId("kanji-result-codepoint")).toHaveText(
    /^U\+[0-9A-F]{4,6}$/
  );
  await expect(page.getByText("選ばれた漢字")).toBeVisible();
  await expect(page.getByRole("button", { name: "コピー" })).toBeEnabled();
});

test("抽選した漢字のGoogle検索リンクを表示する", async ({ page }) => {
  await drawUntilResult(page);

  const kanji = (await resultKanji(page).textContent())?.trim() ?? "";
  const encoded = encodeURIComponent(kanji);
  const search = page.getByTestId("kanji-result-search");
  await expect(search).toBeVisible();

  const link = search.getByRole("link", {
    name: "Googleで検索",
    exact: true,
  });
  await expect(link).toHaveAttribute(
    "href",
    `https://www.google.com/search?q=${encoded}`
  );
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  await expect(search.getByRole("link")).toHaveCount(1);
});

test("範囲をすべて外すと抽選ボタンが無効になりメッセージを表示する", async ({
  page,
}) => {
  await setRange(page, "JIS第1水準", false);

  await expect(
    page.getByText("範囲を1つ以上選択してください", { exact: true })
  ).toBeVisible();
  await expect(page.getByText("0字", { exact: true })).toBeVisible();
  await expect(drawButton(page)).toBeDisabled();

  await setRange(page, "JIS第2水準", true);

  await expect(
    page.getByText("範囲を1つ以上選択してください", { exact: true })
  ).toBeHidden();
  await expect(page.getByText("3,390字", { exact: true })).toBeVisible();
  await expect(drawButton(page)).toBeEnabled();
});

test("複数範囲の重複を除いた候補数を表示する", async ({ page }) => {
  await setRange(page, "常用漢字", true);
  await expect(page.getByText("2,999字", { exact: true })).toBeVisible();

  await setRange(page, "その他", true);
  await expect(page.getByText("95,016字", { exact: true })).toBeVisible();

  await setRange(page, "JIS第3水準", true);
  await expect(page.getByText("96,271字", { exact: true })).toBeVisible();
});

test("漢字をクリップボードにコピーできる", async ({ page }) => {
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
  await expect(
    page.getByText(
      "範囲を選んでボタンを押すと、その中から漢字を1文字ランダムに選びます。"
    )
  ).toBeVisible();

  await drawUntilResult(page);
  const kanji = (await resultKanji(page).textContent())?.trim() ?? "";

  await page.getByRole("button", { name: "コピー" }).click();

  await expect(page.getByText("漢字をコピーしました")).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as Window & { __copiedText?: string }).__copiedText
      )
    )
    .toBe(kanji);
});

test("リセットは確認ダイアログを経て初期状態に戻す", async ({ page }) => {
  await setRange(page, "JIS第2水準", true);
  await drawUntilResult(page);

  const dialog = page.getByRole("alertdialog");

  await page.getByRole("button", { name: "リセット" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "キャンセル" }).click();
  await expect(dialog).toBeHidden();
  await expect(resultKanji(page)).toHaveCount(1);

  await page.getByRole("button", { name: "リセット" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "リセット" }).click();

  await expect(resultKanji(page)).toHaveCount(0);
  await expect(page.getByTestId("kanji-result-search")).toHaveCount(0);
  await expect(page.getByText("2,965字", { exact: true })).toBeVisible();
  await expect(rangeButton(page, "JIS第1水準")).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(rangeButton(page, "JIS第2水準")).toHaveAttribute(
    "aria-pressed",
    "false"
  );
  await expect(page.getByText("リセットしました")).toBeVisible();
});
