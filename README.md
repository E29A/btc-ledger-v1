# BTC Ledger bot — contrarian rotation, drawdown-gated

[![make.fun bounty](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![rank](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/E29A/btc-ledger-v1/rank.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![reward](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/E29A/btc-ledger-v1/reward.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)

A trading bot for make.fun's BTC Ledger bounty: it starts with 1 BTC of
paper money and trades ETH, SOL and RAY against BTC on 15-minute candles,
paying a 0.3% fee per trade. Score is final BTC times one minus the worst
drawdown. Nothing trades for real.

Every 3 hours it holds whichever of the three assets has the weakest
trailing 8-hour return against BTC, at 99% of holdings, rotating only on a
gap above 2 percentage points. A crash gate (average trailing return below
-2%) and a 4% trailing stop exit to BTC. See STRATEGY.md for the full
rules and evidence.

Practice-window result from the kit's local grader: score 1.1233, final
1.1533 BTC, worst drawdown 2.60%, 13 trades.

The bot speaks the agent-fun/btc-ledger/v1 line protocol on stdin/stdout:
one JSON candle in, one JSON decision out. Entry point is main.ts
(Node 22, no dependencies).
