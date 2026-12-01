import type { history } from "@liberta-labs/bazaar-sdk";
import { describe, expect, it } from "vitest";
import { mergeByTime } from "../src/lib/mergePages";
import { adlRow, liquidationRow, type TradeRow } from "../src/lib/tradeRows";

const E = 10n ** 18n;
const PAIR = "0x00000000000000000000000000000000000000aa" as const;
const USER = "0x00000000000000000000000000000000000000bb" as const;

const liq: history.Liquidation = {
  id: "0x01",
  pair: PAIR,
  account: USER,
  liquidator: "0x00000000000000000000000000000000000000cc",
  size: 2n * E,
  isLong: true,
  bankruptcyPrice: 90n * E,
  price: 95n * E,
  notional: 190n * E,
  collateralSeized: 12n * E,
  blockNumber: 1,
  timestamp: 200,
  transactionHash: "0xaa",
};

const adl: history.AdlFill = {
  id: "0x02",
  pair: PAIR,
  account: USER,
  isLong: false,
  closedSize: 3n * E,
  credit: 7n * E,
  remainingCollateral: 20n * E,
  adlScore: 1n,
  settlementPrice: 50n * E,
  withheldFunding: 0n,
  blockNumber: 2,
  timestamp: 300,
  transactionHash: "0xbb",
};

describe("liquidationRow", () => {
  it("closes the whole position on the opposite side, at the liquidation's price, losing its collateral", () => {
    const r = liquidationRow(liq);
    expect(r).toMatchObject({ kind: "liquidation", buy: false, size: 2n * E, price: 95n * E, notional: 190n * E, fee: 0n, orderId: null, closedPnl: -12n * E, after: { isLong: true, size: 0n } });
  });
});

describe("adlRow", () => {
  it("closes the ADL'd size at the settlement price, with what it credited as the closed P&L", () => {
    const r = adlRow(adl);
    expect(r).toMatchObject({ kind: "adl", buy: true, size: 3n * E, price: 50n * E, notional: 150n * E, fee: 0n, orderId: null, closedPnl: 7n * E, after: null });
  });
});

describe("trade history merge", () => {
  it("puts liquidations and ADL closes among the fills, newest first", async () => {
    const fill = { ...liquidationRow(liq), kind: "fill", key: "fill", timestamp: 250 } as TradeRow;
    const one = (items: TradeRow[]) => async () => ({ items, next: null });
    const page = await mergeByTime<TradeRow>([one([fill]), one([liquidationRow(liq)]), one([adlRow(adl)])])({ first: 50, after: null });
    expect(page.items.map((r) => r.kind)).toEqual(["adl", "fill", "liquidation"]);
    expect(page.next).toBeNull();
  });
});
