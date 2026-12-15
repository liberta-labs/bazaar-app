import { orders, OrderType, ZERO_ADDRESS } from "@liberta-labs/bazaar-sdk";
import { describe, expect, it } from "vitest";
import { attachedProtectionSlotProblem, effectLabel, orderEffect } from "../src/lib/orderEffect";

const long2 = { isLong: true, size: 2n };
const short2 = { isLong: false, size: 2n };

describe("orderEffect", () => {
  it("opens or adds without a position, or on the position's own side", () => {
    expect(orderEffect(true, 1n, null)).toBe("open");
    expect(orderEffect(false, 1n, null)).toBe("open");
    expect(orderEffect(true, 5n, long2)).toBe("open");
    expect(orderEffect(false, 5n, short2)).toBe("open");
    expect(orderEffect(false, 1n, { isLong: true, size: 0n })).toBe("open");
  });

  it("reduces, closes or flips against the position", () => {
    expect(orderEffect(false, 1n, long2)).toBe("reduce");
    expect(orderEffect(false, 2n, long2)).toBe("close");
    expect(orderEffect(false, 3n, long2)).toBe("flip");
    expect(orderEffect(true, 1n, short2)).toBe("reduce");
    expect(orderEffect(true, 2n, short2)).toBe("close");
    expect(orderEffect(true, 3n, short2)).toBe("flip");
    expect(orderEffect(false, orders.CLOSE_POSITION, long2)).toBe("close");
  });

  it("reads as a reduce against the position before an amount is entered", () => {
    expect(orderEffect(false, null, long2)).toBe("reduce");
    expect(orderEffect(true, null, null)).toBe("open");
  });
});

describe("effectLabel", () => {
  it("names the effect", () => {
    expect(effectLabel("open", true, "BTC")).toBe("Long BTC");
    expect(effectLabel("open", false, "BTC")).toBe("Short BTC");
    expect(effectLabel("reduce", false, "BTC")).toBe("Sell BTC");
    expect(effectLabel("reduce", true, "BTC")).toBe("Buy BTC");
    // A sell closes a long; a buy closes a short.
    expect(effectLabel("close", false, "BTC")).toBe("Close long");
    expect(effectLabel("close", true, "BTC")).toBe("Close short");
    expect(effectLabel("flip", false, "BTC")).toBe("Flip to short");
    expect(effectLabel("flip", true, "BTC")).toBe("Flip to long");
  });
});

describe("attached protection slots", () => {
  const e18 = 10n ** 18n;
  const position = { isLong: true, size: 2n * e18 };
  const account = (tp = 0n, sl = 0n): orders.AccountOrderState => ({
    position,
    activeLimitOrderIds: [],
    takeProfitOrderId: tp,
    stopLossOrderId: sl,
  });
  const tp = {
    orderType: OrderType.TakeProfit,
    isLong: false,
    size: orders.CLOSE_POSITION,
    triggerPrice: 110n * e18,
    maxSlippageBp: 100n,
  };

  it("blocks a same-side increase before its existing take-profit would reject the later step", () => {
    const held = account(7n);
    expect(orderEffect(true, e18, held.position)).toBe("open");
    expect(() => orders.buildOrderSpec({ orderType: OrderType.Market, isLong: true, size: e18, maxSlippageBp: 100n }, ZERO_ADDRESS, { account: held, price: 100n * e18 })).not.toThrow();
    expect(() => orders.buildOrderSpec(tp, ZERO_ADDRESS, { account: held })).toThrow(/already has a take-profit/);
    expect(attachedProtectionSlotProblem(held, true, e18, true, false, false)).toMatch(/take-profit.*cancel/i);
  });

  it("allows the same increase when the requested slots are empty", () => {
    const held = account();
    expect(() => orders.buildOrderSpec(tp, ZERO_ADDRESS, { account: held })).not.toThrow();
    expect(attachedProtectionSlotProblem(held, true, e18, true, true, false)).toBeNull();
  });

  it("checks only requested slots, including stop-loss", () => {
    const held = account(7n, 8n);
    const sl = { ...tp, orderType: OrderType.StopLoss, triggerPrice: 90n * e18 };
    expect(() => orders.buildOrderSpec(sl, ZERO_ADDRESS, { account: held })).toThrow(/already has a stop-loss/);
    expect(attachedProtectionSlotProblem(held, true, e18, false, true, false)).toMatch(/stop-loss.*cancel/i);
    expect(attachedProtectionSlotProblem(account(7n), true, e18, false, true, false)).toBeNull();
    expect(attachedProtectionSlotProblem(held, true, e18, false, false, false)).toBeNull();
  });

  it("re-evaluates the pure slot rule against a newer account snapshot", () => {
    expect(attachedProtectionSlotProblem(account(), true, e18, true, false, false)).toBeNull();
    expect(attachedProtectionSlotProblem(account(7n), true, e18, true, false, false)).toMatch(/take-profit.*cancel/i);
  });

  it("blocks a normal flip when a requested slot is occupied", () => {
    const held = account(7n, 8n);
    expect(orderEffect(false, 3n * e18, held.position)).toBe("flip");
    expect(attachedProtectionSlotProblem(held, false, 3n * e18, true, false, false)).toMatch(/take-profit.*cancel/i);
    expect(attachedProtectionSlotProblem(held, false, 3n * e18, false, true, false)).toMatch(/stop-loss.*cancel/i);
    const shortHeld = { ...held, position: { isLong: false, size: 2n * e18 } };
    expect(attachedProtectionSlotProblem(shortHeld, true, 3n * e18, true, true, false)).toMatch(/take-profit.*cancel/i);
  });

  it("allows a FOK flip or an empty-slot normal flip", () => {
    const held = account(7n, 8n);
    expect(() => orders.buildOrderSpec({ orderType: OrderType.Market, isLong: false, size: 3n * e18, maxSlippageBp: 100n, tif: orders.TimeInForce.FOK }, ZERO_ADDRESS, { account: held, price: 100n * e18 })).not.toThrow();
    expect(attachedProtectionSlotProblem(held, false, 3n * e18, true, true, true)).toBeNull();
    expect(attachedProtectionSlotProblem(account(), false, 3n * e18, true, true, false)).toBeNull();
    // The ticket does not offer attachments for a close, so it needs no slot exception here.
    expect(attachedProtectionSlotProblem(held, false, 2n * e18, true, false, true)).toMatch(/take-profit.*cancel/i);
  });

  it("does not treat an unavailable order-state read as an empty slot", () => {
    expect(attachedProtectionSlotProblem(undefined, true, e18, true, false, false)).toMatch(/checking/i);
    expect(attachedProtectionSlotProblem(null, true, e18, true, false, false)).toMatch(/could not check/i);
    expect(attachedProtectionSlotProblem(undefined, true, e18, false, false, false)).toBeNull();
  });
});
