import { DATA_TIMEOUT, expect, firstMarketAddress, test } from "./fixtures";

test("collateral amount rejects invalid typing and paste on both tabs", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("./");
  const address = await firstMarketAddress(page);
  await page.goto(`./#/market/${address}`);

  const card = page.locator(".account-card");
  await expect(card).toBeVisible({ timeout: DATA_TIMEOUT });
  await card.getByRole("button", { name: "Deposit", exact: true }).click();

  const dialog = page.getByRole("dialog");
  const amount = dialog.locator('input[inputmode="decimal"]');
  await expect(amount).toBeVisible();

  for (const tab of ["Deposit", "Withdraw"]) {
    await dialog.getByRole("tab", { name: tab }).click();

    await amount.fill("12");
    await amount.pressSequentially("a");
    await expect.soft(amount, `${tab}: typed letters stay out`).toHaveValue("12");

    await amount.fill("7");
    await page.evaluate(() => navigator.clipboard.writeText("12abc"));
    await amount.selectText();
    await amount.press("ControlOrMeta+V");
    await expect.soft(amount, `${tab}: invalid paste leaves the prior value intact`).toHaveValue("7");

    await amount.fill("");
    await amount.pressSequentially(".5");
    await expect(amount).toHaveValue(".5");
    await amount.press("Home");
    await amount.pressSequentially("2");
    await expect(amount).toHaveValue("2.5");

    await page.evaluate(() => navigator.clipboard.writeText("1,234.56"));
    await amount.selectText();
    await amount.press("ControlOrMeta+V");
    await expect(amount).toHaveValue("1,234.56");
    await amount.fill("");
    await expect(amount).toHaveValue("");
  }
});
