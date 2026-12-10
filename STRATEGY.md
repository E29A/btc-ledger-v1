# Strategy

Contrarian rotation among ETH, SOL and RAY quoted in BTC, concentrated at
99% of holdings in a single asset or fully in BTC. Only three places are
paid in a field of roughly eleven thousand, so the bot accepts variance in
exchange for a chance at the tail; a cautious bot that keeps 1.00 BTC
cannot place.

## Rules

- Every 12 steps (3 hours), rank ETH, SOL and RAY by trailing 32-step
  (8-hour) return against BTC and hold the weakest asset.
- Rotate only when the held asset leads the weakest by more than 2
  percentage points over that window, so fees (0.3% per trade) are not
  spent on noise.
- Crash gate: if the average 32-step return of the three assets is below
  -2%, exit to BTC and stay out until a later rebalance clears the gate.
- Trailing stop: exit if the held asset closes 4% below its highest close
  since entry, checked every step.
- Orders are planned once a step is complete and emitted on each asset's
  own line in the next step, as the protocol requires.

## Evidence

On the practice window (1-4 Dec, alts up 7-10% against BTC) the kit's
local grader scores this bot 1.1233 (final 1.1533 BTC, worst drawdown
2.60%, 13 trades, no rejected decisions), reproduced byte for byte across
two executions. A parameter neighbourhood around the rule (lookbacks
8-96, rebalance 4-16 steps, gaps 0.5-3pp) had a median practice score
above 1.05 for contrarian rotation, versus about 0.95 for momentum
rotation, which is why the laggard rule was chosen over trend following.
The crash gate and trailing stop cost nothing on the practice window;
they are insurance for a falling final window.

## Honest limits

The final window is in the future and unseen. If alts fall against BTC
for three days, a concentrated bot loses more than a holder, and the
drawdown term penalises that twice. Practice-window strength may partly
be regime luck: alts rose throughout it. No claim is made that the
practice score repeats.
