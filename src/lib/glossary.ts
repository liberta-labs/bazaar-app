import { PRICE_SERVICE_URL, PRICE_SOURCE } from "../config/env";

/** Plain-language explanations of protocol terms, shown as tooltips wherever the term appears. */
export const GLOSSARY = {
  perp: "A perpetual future: a leveraged bet on a price that never expires. Long profits if it rises, short if it falls.",
  long: "Buying: you profit when the price goes up.",
  short: "Selling: you profit when the price goes down.",
  mark: "The mark price is the market's own fair price, built from recent trades. Funding and some checks use it.",
  oracle: `The oracle price comes from ${PRICE_SERVICE_URL ? PRICE_SOURCE : "Pyth, an external price feed"}. Profit and loss and liquidations are judged at it.`,
  funding: "An hourly payment between longs and shorts that keeps the price near the oracle. Positive: longs pay shorts.",
  margin: "Collateral that backs your position. More margin means lower leverage and a liquidation price further away.",
  marginRatio: "Your equity over the maintenance margin your position needs. Below 1 it can be liquidated; higher is safer.",
  liquidation: "If your equity falls below the maintenance margin, a liquidator closes your position and you lose its collateral.",
  liquidationPrice: "The estimated price at which your position could be liquidated. It moves as funding accrues.",
  leverage: "Position size divided by your equity. 5× means a 1% move in price changes your equity by about 5%.",
  collateral: "USDC that backs your positions. It's held per market, so deposit on the market you want to trade.",
  equity: "Your collateral plus unrealized profit and loss.",
  unrealized: "Profit or loss on your open position if you closed it at the current price.",
  fundingPnl: "Funding you have received (positive) or paid (negative) since you opened the position.",
  openInterest: "All open positions on this market, counted once: every long is matched by a short.",
  insurance: "Each market's own fund. It earns a share of fees and covers liquidation losses beyond a trader's margin.",
  insuranceShare: "Your stake in a market's insurance fund. It grows with fees and falls if liquidations lose money.",
  adl: "Auto-deleveraging (ADL): if the insurance fund can't cover liquidation losses, winners on the other side are partly closed, most profitable first. Five bars mean a position would be among the first.",
  limbo: "Limbo: the seconds before a scheduled shutdown. Trading has stopped and the settlement price is about to be fixed.",
  settling: "Settling: every open position is closing at the market's final price. Withdrawals open once it's done.",
  terminated: "Terminated: the market has ended. Withdraw your collateral; it pays out at the market's final payout ratio.",
  live: "Live: trading normally.",
  warmup: "New markets are capped at 5x leverage (2.5x with trading hours) until they are 15 days old and have stored 25,000 prices.",
  tradingHours: "Follows its venue's hours. While the venue is closed, it runs on its last price and only limit orders trade.",
  venueClosed: "Venue closed: running on its last price, with fills held within 10% of it. Only limit orders trade until it reopens.",
  postOnly: "Post-only: cancelled rather than filled at once, so it only adds liquidity and pays the lower maker fee.",
  tif: "Time in force. GTC: rests until filled or expired. IOC: fills what it can now, cancels the rest. FOK: all now or nothing.",
  slippage: "The furthest from the oracle price you'll fill at. Tighter protects your price but may leave the order unfilled.",
  bounty: "USDC from your wallet to whoever fires your trigger order at its price. Unused bounty comes back to you.",
  stopLimit: "A stop-limit becomes a limit order once the price reaches its trigger.",
  takeProfit: "Take-profit closes your position when the price moves in your favour to the trigger.",
  stopLoss: "Stop-loss closes your position when the price moves against you to the trigger, limiting your loss.",
  reduceOnly: "Reduce only: the order can only shrink or close your position. To exit at a set price, use a take-profit or stop-loss.",
  realizedPnl: "Closed P&L: profit or loss locked in by reducing or closing a position, before fees. Funding is under Funding history.",
  claimable:"Fees and refunds the protocol owes you on each market: refunded trigger bounties and rewards. Claim them to your wallet.",
  gasless: "Gasless: you sign and Bazaar's relayer pays the network fee, so you need no ETH. On mainnet it costs a little USDC.",
  coverage: "The fund's size against its target, a share of open interest. Below target, traders pay higher fees that refill it.",
  budget: "Insurers share a withdrawal budget that refills every 6 hours, so the fund can't be drained at once.",
} as const;

export type Term = keyof typeof GLOSSARY;

export const STATUS_TEXT: Record<string, { label: string; term: Term }> = {
  live: { label: "Live", term: "live" },
  adl: { label: "ADL", term: "adl" },
  limbo: { label: "Limbo", term: "limbo" },
  settling: { label: "Settling", term: "settling" },
  terminated: { label: "Terminated", term: "terminated" },
};
