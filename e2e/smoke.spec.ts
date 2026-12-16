import { DATA_TIMEOUT, expect, expectMarketList, firstMarketAddress, test } from "./fixtures";

// Each page renders with no wallet connected. The data is live (Arbitrum Sepolia and the service), so
// these check what is on the page, not what it says.

test("the home page lists the markets", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("navigation", { name: "Main" }).first()).toBeVisible();
  await expect(page.locator("header").getByRole("button", { name: "Connect", exact: true })).toBeVisible();
  await expectMarketList(page);
});

test("the Markets link lists the markets", async ({ page }) => {
  await page.goto("./#/proposals");
  await page.locator("header").getByRole("link", { name: "Markets", exact: true }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expectMarketList(page);
});

test("a market page shows its header, chart, order book and order ticket", async ({ page }) => {
  await page.goto("./");
  const address = await firstMarketAddress(page);
  await page.goto(`./#/market/${address}`);

  // The market's header: its name, which opens the list of markets.
  const bar = page.locator(".market-bar");
  await expect(bar).toBeVisible({ timeout: DATA_TIMEOUT });
  await expect(bar.locator(".market-pick-btn")).toBeVisible();

  // The chart panel: its intervals over a drawn chart.
  const chart = page.locator(".t-chart");
  await expect(chart).toBeVisible();
  expect(await chart.locator(".chart-toolbar button").count()).toBeGreaterThan(0);
  await expect(chart.locator(".chart-box canvas").first()).toBeAttached();
  const box = await chart.locator(".chart-box").boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(100);
  expect(box?.height ?? 0).toBeGreaterThan(100);

  // The order book, once read: its levels, or the empty book.
  const book = page.locator(".t-book");
  await expect(book.getByRole("tab", { name: "Order book" })).toBeVisible();
  await expect(book.getByRole("table", { name: "Order book" }).or(book.getByText("The book is empty"))).toBeVisible({ timeout: DATA_TIMEOUT });

  // The order ticket, asking for a wallet.
  const ticket = page.locator(".t-side section.panel").first();
  await expect(ticket.getByRole("radiogroup", { name: "Side" })).toBeVisible();
  await expect(ticket.getByRole("button", { name: "Connect to trade" })).toBeVisible();
});

test("attached protection shows invalid prices without a wallet or an order-state warning", async ({ page }) => {
  await page.goto("./");
  const address = await firstMarketAddress(page);
  await page.goto(`./#/market/${address}`);
  const oracle = page.locator(".market-bar .bar-stat").filter({ hasText: "Oracle" }).locator(".mono");
  await expect(oracle).toContainText("$", { timeout: DATA_TIMEOUT });

  const ticket = page.locator(".t-side section.panel").first();
  await ticket.getByRole("textbox", { name: "Amount" }).fill("100");
  await ticket.getByRole("checkbox", { name: "Take profit / Stop loss" }).check();
  const tp = ticket.getByRole("textbox", { name: "Take-profit price" });
  const sl = ticket.getByRole("textbox", { name: "Stop-loss price" });
  await tp.fill("999999999999999999");
  await expect(ticket.getByText("Checking existing take-profit and stop-loss orders…")).toHaveCount(0);

  await sl.fill("90k");
  await expect(ticket.getByText("Enter a valid stop-loss price.")).toBeVisible();
  await sl.fill("0");
  await expect(ticket.getByText("Enter a valid stop-loss price.")).toBeVisible();
  await sl.fill("-1");
  await expect(ticket.getByText("Enter a valid stop-loss price.")).toBeVisible();

  await sl.fill("0.000000000000000001");
  await tp.fill("90k");
  await expect(ticket.getByText("Enter a valid take-profit price.")).toBeVisible();
});

test("the portfolio asks for a wallet", async ({ page }) => {
  await page.goto("./#/portfolio");
  const prompt = page.locator(".empty").filter({ hasText: "Connect to see your portfolio" });
  await expect(prompt).toBeVisible();
  await expect(prompt.getByRole("button", { name: "Connect", exact: true })).toBeVisible();
});

test("the proposals page renders", async ({ page }) => {
  await page.goto("./#/proposals");
  await expect(page.getByRole("heading", { level: 1, name: "Proposals" })).toBeVisible();
  const tabs = page.getByRole("tablist", { name: "Kind of proposal" });
  await expect(tabs.getByRole("tab", { name: "Market listings", selected: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Market listings" })).toBeVisible();
});

test("the leaderboard is hidden without the wallet that sees it", async ({ page }) => {
  // Only the wallets in config/leaderboard see its tab and its pages; with no wallet, the page goes to Markets.
  await page.goto("./#/leaderboard");
  await expect(page).toHaveURL(/#\/$/);
  await expectMarketList(page);
  await expect(page.locator("header").getByRole("link", { name: "Leaderboard", exact: true })).toHaveCount(0);
  await page.goto("./#/trader/0x0000000000000000000000000000000000000001");
  await expect(page).toHaveURL(/#\/$/);
});
