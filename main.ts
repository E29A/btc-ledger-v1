// BTC Ledger bot: contrarian rotation among ETH, SOL and RAY quoted in BTC.
//
// Score is final BTC times one minus the worst drawdown over a future
// 72-hour window of 15-minute candles. Only three of roughly eleven thousand
// entries are paid, so the bot is deliberately concentrated: it holds either
// BTC or a single alt at 100% of holdings.
//
// Signal: every 12 steps (3 hours) it ranks the three assets by trailing
// 32-step (8-hour) return against BTC and holds the weakest. In the practice
// window the laggard kept catching up and a parameter neighbourhood around
// this rule stayed profitable, while momentum rotation did not. Two insurance
// rules cost nothing on the practice window: if the average 32-step return
// falls below -2% the bot exits to BTC, and a 4% trailing stop from the
// highest close since entry cuts a position that rolls over.
//
// Protocol: one JSON candle line in, one JSON decision line out. Orders are
// planned once the previous step is complete (all three closes known) and
// emitted on each asset's own line in the next step, because an order may
// only name the asset of the line being answered.

import { createInterface } from "node:readline";

const ASSETS = ["ETH", "SOL", "RAY"];
const LOOKBACK = 32;
const REBALANCE_EVERY = 12;
const ROTATE_GAP = 0.02;
const CRASH_GATE = -0.02;
const TRAILING_STOP = 0.04;
const SIZE_PCT = 99; // 100 can be rejected when holdings include a dust position

type Action = "buy" | "sell";

class LedgerBot {
  closes = new Map<string, Map<number, number>>();
  stepTimes: number[] = [];
  currentT: number | null = null;
  held: string | null = null;
  peakClose = 0;
  want: string | null = null;
  plan = new Map<string, Action>();
  pendingBuy: string | null = null;
  pendingSell: string | null = null;

  constructor() {
    for (const asset of ASSETS) this.closes.set(asset, new Map());
  }

  trailingReturns(stepIndex: number): Map<string, number> | null {
    if (stepIndex < LOOKBACK) return null;
    const nowT = this.stepTimes[stepIndex];
    const thenT = this.stepTimes[stepIndex - LOOKBACK];
    const returns = new Map<string, number>();
    for (const asset of ASSETS) {
      const now = this.closes.get(asset)?.get(nowT);
      const then = this.closes.get(asset)?.get(thenT);
      if (!now || !then) return null;
      returns.set(asset, now / then - 1);
    }
    return returns;
  }

  planNextStep(completedIndex: number): void {
    if (this.plan.size > 0 || this.pendingBuy || this.pendingSell) return;
    if (this.held !== null) {
      const lastClose = this.closes.get(this.held)?.get(this.stepTimes[completedIndex]);
      if (lastClose && this.peakClose > 0 && lastClose <= this.peakClose * (1 - TRAILING_STOP)) {
        this.plan.set(this.held, "sell");
        this.want = null;
        return;
      }
    }
    if (this.want !== null && this.held === null) {
      this.plan.set(this.want, "buy");
      this.want = null;
      return;
    }
    if (completedIndex % REBALANCE_EVERY !== 0) return;
    const returns = this.trailingReturns(completedIndex);
    if (returns === null) return;
    let total = 0;
    let weakest = ASSETS[0];
    for (const asset of ASSETS) {
      total += returns.get(asset) ?? 0;
      if ((returns.get(asset) ?? 0) < (returns.get(weakest) ?? 0)) weakest = asset;
    }
    const average = total / ASSETS.length;
    if (average < CRASH_GATE) {
      if (this.held !== null) this.plan.set(this.held, "sell");
      this.want = null;
    } else if (this.held === null) {
      this.plan.set(weakest, "buy");
    } else if (weakest !== this.held && (returns.get(this.held) ?? 0) - (returns.get(weakest) ?? 0) > ROTATE_GAP) {
      this.plan.set(this.held, "sell");
      this.want = weakest;
    }
  }

  answer(line: string): string {
    let asset = "";
    let t = 0;
    let openPrice = 0;
    let closePrice = 0;
    try {
      const candle = JSON.parse(line);
      asset = String(candle.asset);
      t = Number(candle.t);
      openPrice = Number(candle.open);
      closePrice = Number(candle.close);
    } catch {
      return '{"action":"hold"}';
    }
    if (!ASSETS.includes(asset)) return '{"action":"hold"}';

    if (this.pendingBuy === asset) {
      this.held = asset;
      this.peakClose = openPrice;
      this.pendingBuy = null;
    }
    if (this.pendingSell === asset) {
      this.held = null;
      this.peakClose = 0;
      this.pendingSell = null;
    }
    if (t !== this.currentT) {
      if (this.currentT !== null) this.planNextStep(this.stepTimes.length - 1);
      this.currentT = t;
      this.stepTimes.push(t);
    }
    this.closes.get(asset)?.set(t, closePrice);
    if (this.held === asset && closePrice > this.peakClose) this.peakClose = closePrice;

    const action = this.plan.get(asset);
    this.plan.delete(asset);
    if (action === "buy" && this.held === null) {
      this.pendingBuy = asset;
      return `{"action":"buy","pct":${SIZE_PCT}}`;
    }
    if (action === "sell" && this.held === asset) {
      this.pendingSell = asset;
      return `{"action":"sell","pct":${SIZE_PCT}}`;
    }
    return '{"action":"hold"}';
  }
}

const bot = new LedgerBot();
const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  if (line.trim().length === 0) return;
  process.stdout.write(bot.answer(line) + "\n");
});
