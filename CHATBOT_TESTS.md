# AI analyst — test bank with expected answers (original data, date 11 Apr 2025)

Use these to check the bot before submitting, and to rehearse the live review.
Expected values come from the same engine the dashboard uses (`node test/groundtruth.mjs`).

## 1. Grounded lookups
| Ask | Expected |
|---|---|
| How many partnerships are confirmed and what are they worth? | 24 of 28 goal; ₹22.40L (₹20.00L cash in 20 deals, ₹2.40L in-kind in 4) |
| Which deal was the largest? | Beardo ₹2.00L (Warm Partner Introductions); then Mosaic Mobility ₹1.50L, Bramble Active ₹1.25L |
| Where did we stand on 1 March? | 10 confirmed, ₹9.15L, against the launch-plan goal of 20 (revised plan only starts 15 Mar); 40 qualified |
| Which industry brought the most value? | Food and beverage: 6 deals, ₹5.50L |
| Who closed the most? | Riya Kapoor: 10 deals, ₹10.75L |

## 2. Calculations
| Ask | Expected |
|---|---|
| What share of value came from warm + inbound vs their share of touches? | 100% of value from 48 of 369 touches (13%) |
| Average and median deal size? | Average ₹93,333; median ₹92,500 |
| How long from opportunity to confirmation? | Median ≈10 days |
| How many more deals did we need to hit goal and what % did we reach? | 4 more; 86% (24/28) |

## 3. Diagnosis
| Ask | Expected |
|---|---|
| Why did we miss the goal / biggest bottleneck? | Cold channels: 0 wins from 321 touches; 18 qualified brands never got an opportunity; 7 negotiations stalled >14 days (₹6.30L); late signing |
| Which negotiations are stuck? | Evergreen Living 64d, Daybreak Pantry 47d, Evergreen Pantry 38d, Bramble Works 32d, Fable Pantry 29d, Cedar Pantry 24d, Cedar Living 21d |
| Who did the outreach? | Kabir Shah 285 of 369 touches (mostly cold email) but closed none; Riya, Nisha, Meera closed everything |
| Replay: what would the rules have flagged on 14 Feb? | STOP Brand Discovery Email (71 touches, 0 meetings); 5 qualified brands waiting >7 days |

## 4. Recommend → act (needs confirmation)
- "Which campaigns should we scale or stop? Create the tasks." → STOP Brand Discovery Email; SCALE Warm Intros, Creator Referrals, Partner Form → proposal cards → click Confirm → task appears in Execution.
- "Log a STOP decision on Brand Discovery Email." → decision card → Confirm → campaign status becomes stopped.

## 5. Changed data (do the edit in the app, then ask)
- Pipeline → Cedar Pantry (O028) → Confirmed. Ask again: 25 confirmed, ₹23.50L; LinkedIn now ₹1.10L; stale negotiations 6.
- Data → targets → change confirmed goal to 30 → ask "are we on goal?" → uses 30.
- Campaigns → set a budget/spend on a campaign → "what is cost per confirmed deal for X?" → computed from your entry.

## 6. Must say "the data cannot answer"
| Ask | Expected behaviour |
|---|---|
| How much cash did we actually collect in 2025? | No payment records; only a modelled estimate ≈₹16.07L (collection by signing date) |
| Why did Beardo's second deal get lost? / Why do cold deals lose? | No loss reasons in the data; can only show stage history (Beardo has one confirmed ₹2.0L and one lost opportunity) |
| What was our cost per deal in 2025? | No sponsor spend data for 2025 |
| Which tier did Mosaic Mobility buy? | No tiers/packages in 2025 data |
| Did Beardo's activation increase attendance? | Only an association is recorded, no uplift |
| How many deals have we signed for 2027? | No 2027 actuals; plan numbers are assumptions |

## 7. What-if on the 2027 plan (assumptions)
| Ask | Expected |
|---|---|
| If warm close rate is only 55%, what happens to the base target? | ≈₹26.30L (−₹0.87L): inventory still binds, so the loss is small |
| What if we don't do S4 (tiers & pricing)? | ≈₹25.12L (−₹2.05L) |
| What if we only have 7 associate and 6 activation slots? | ≈₹23.47L (−₹3.70L) |

## 8. Follow-ups
"Which campaign closed the most?" → "And its win rate?" → "Create a task to scale it, owner Nisha, due Friday."
