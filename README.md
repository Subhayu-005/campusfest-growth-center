# CampusFest Growth Center

A sponsorship planning and tracking tool for a college festival, built for the RISA Labs Growth APM assignment (Challenge B: sponsorship growth).

**Subhayu Paul** · 23CH10069 · IIT Kharagpur

**Live app:** [campusfest-growth-center-three.vercel.app](https://campusfest-growth-center-three.vercel.app)

---

## Contents

- [Overview](#overview)
- [Try it in five minutes](#try-it-in-five-minutes)
- [Part 1: The strategy](#part-1-the-strategy)
  - [What happened in 2025](#what-happened-in-2025)
  - [Picking the year and the city](#picking-the-year-and-the-city)
  - [Building the target](#building-the-target)
  - [The five bets](#the-five-bets)
  - [Knowing what's working](#knowing-whats-working)
- [Part 2: The Growth Center](#part-2-the-growth-center)
  - [Pages](#pages)
  - [What we track and why](#what-we-track-and-why)
  - [Alert rules](#alert-rules)
  - [How edits are saved](#how-edits-are-saved)
  - [How it's built](#how-its-built)
- [Part 3: The AI analyst](#part-3-the-ai-analyst)
- [Data and assumptions](#data-and-assumptions)
- [Setup](#setup)
- [Testing](#testing)
- [Tools used](#tools-used)
- [Known limitations](#known-limitations)
- [What I'd build next](#what-id-build-next)
- [Repository layout](#repository-layout)

---

## Overview

The goal in Challenge B is to collect as much sponsorship **cash** as possible before the festival starts. I took that literally. A signed contract that pays after the event doesn't count, and in-kind support is tracked but never added to the cash number.

The project has two parts:

1. **A three-slide strategy** (submitted separately as a PDF). It covers how high we can aim, where to place our bets, and how we'll know what's working.
2. **The Growth Center**, a web app with a dashboard, a campaign and task manager, and an AI analyst. All three read the same data.

### The plan in short

| | Cash collected before the festival | Sponsors |
|---|---|---|
| 2025 (actual signings, modelled collection) | ₹16.1L | 24 |
| 2027 downside | ₹19.9L | 30 |
| **2027 base** | **₹27.2L** | **34** |
| 2027 stretch | ₹40.9L | 49 |

The festival runs in Bengaluru on 10–11 April 2027. Five strategies take us from the 2025 level to the base case, for a budget of ₹1.8L. The first two, faster proposals and renewing past sponsors, carry 71% of the gain.

---

## Try it in five minutes

If you're reviewing this, here's the quickest way to see everything working.

1. **Open the app.** The sidebar should say *Synced to Supabase*. The date at the top is set to 11 April 2025, the day before the 2025 festival.
2. **Go to Performance.** You'll see 24 of 28 sponsors confirmed and ₹22.40L of confirmed value. The *Effort vs results* chart shows the 2025 story in one picture: warm and inbound channels made 13% of the outreach and brought in all of the value.
3. **Change the date to 14 February 2025.** The alerts panel now shows what the rules would have flagged that day. The main one is a stop on cold email: 71 touches, no meetings.
4. **Click Create task on that alert.** The task shows up under *Tasks & decisions* with an owner and a due date.
5. **Edit a deal.** In *Deals pipeline*, move Cedar Pantry to *Confirmed*. Performance now reads 25 confirmed and ₹23.50L, and every chart updates with it.
6. **Ask the AI analyst** (the button at the bottom right):
   - *"How many partnerships are confirmed and what are they worth?"* It should pick up your edit.
   - *"Why did we miss the goal?"*
   - *"How much cash did we actually collect in 2025?"* It should tell you the data has no payment records.
   - *"Create a task to chase the stale negotiations, owner Riya, due Friday."* You'll get a card that saves nothing until you press Confirm.
7. **Reset when you're done.** *Data & settings → Change log → Reset to original data*.

There's a longer list of test questions, with expected answers, in [`CHATBOT_TESTS.md`](CHATBOT_TESTS.md).

---

## Part 1: The strategy

### What happened in 2025

I started with the 2025 records to understand why the festival landed where it did. All figures are as of the end of 11 April 2025, so nothing after the festival leaks in.

The festival confirmed **24 partnerships worth ₹22.4L** (₹20.0L in cash from 20 deals, ₹2.4L in-kind from 4) against a goal of 28. It qualified 60 brands against a goal of 55. There is no payment data, so how much cash actually arrived is unknown.

The campaign breakdown makes the problem obvious:

| Campaign | Type | Touches | Qualified | Opportunities | Confirmed | Value |
|---|---|---|---|---|---|---|
| Warm Partner Introductions | Warm | 9 | 8 | 9 | 8 | ₹7.85L |
| Creator Network Referrals | Warm | 21 | 15 | 9 | 9 | ₹7.85L |
| Partner Interest Form | Inbound | 18 | 13 | 7 | 7 | ₹6.70L |
| Brand Discovery Email | Cold | 223 | 7 | 11 | 0 | — |
| Brand Leader LinkedIn | Cold | 54 | 10 | 12 | 0 | — |
| Past Conversation Revival | Cold | 44 | 7 | 10 | 0 | — |

What I took from it:

- **More outreach wasn't the answer.** Warm and inbound made 48 of 369 touches and produced every rupee. The 277 cold email and LinkedIn touches produced nothing.
- **Interested brands were left waiting.** 18 qualified brands never got a proposal. Twelve of them came from the two channels that closed almost everything they proposed.
- **Cold deals stalled late.** Eight cold deals were still sitting in negotiation at the end, with a median of 30 days since their last update. The data has no loss reasons, so I treat the cause as a hypothesis to test, not a fact.
- **Money came in late.** Over a quarter of the value (₹5.8L) was signed in the last three weeks. Weekly outreach dropped from about 105 touches to 13 by the final week.
- **Effort sat with the wrong person.** One team member made 285 of the 369 touches, mostly cold email, and closed nothing. Three others closed every deal.

Deals ranged from ₹35k to ₹2.0L, with a median of ₹92.5k. Nobody discounted; every proposed value equals the confirmed value. A typical deal took about 10 days from opportunity to signature.

The attendee data adds one more useful fact. 2,050 visitors produced 2,775 visitor-days over the two days, or **about 116 visitor-days per sponsor**. Sponsors paid roughly eight times what the festival paid for its own reach, so they clearly weren't buying impressions. They were buying presence and access to students. That figure became the basis for how many sponsors 2027 can hold.

<details>
<summary><b>Gaps in the data and how I handled them</b></summary>

| Gap | Why it matters | What I did |
|---|---|---|
| No payment records | Cash collected, the target metric, can't be observed for 2025 | Modelled collection by signing date; added a payments table to the app |
| No sponsor spend | No cost per deal | Built the 2027 budget bottom-up and labelled it |
| No tiers or packages | No observed price ceiling | Based the rate card on the 2025 deal-size bands |
| No loss reasons | Can't prove why cold deals stall | Treated it as a hypothesis, tested through the price test and the proposal rules |
| Very clean patterns (96% warm close rate, no discounting) | Copying them forward would inflate 2027 | Cut the close rate to 65% in the base case and 80% in the stretch |

</details>

### Picking the year and the city

**Year.** Planning 2025 again would just be hindsight, because the outcomes are already in the data. An April 2026 edition has already happened. So I planned **CampusFest 2027**, with selling from 1 December 2026 to a signing cutoff of 19 March 2027, about 15 weeks. The catch is that 2025 relationships will be two years old by then, so I set renewal rates well below what 2025 showed.

**City.** I chose **Bengaluru**, with Delhi NCR a close second.

| | Bengaluru | Delhi NCR | Mumbai |
|---|---|---|---|
| Startup funding, FY2025-26 (Tracxn) | $3.9B (33% of India) | ~$3.1B | $2.4B (21%) |
| D2C funding and deals, 2015–Q1 2026 (Inc42) | $3.4B, 342 deals | $3.5B, 434 deals | $2.0B, 362 deals |
| Colleges in the core district (AISHE 2021-22) | 1,106, the most in India | Split across 11 districts | Not in the top 5 |

Bengaluru has the biggest student base in one district and the most venture-funded consumer brands chasing 18–24-year-olds. Their marketing teams decide quickly, which matters when the 2025 data says fast, warm deals are the ones that close. Delhi NCR narrowly leads on D2C, but those brands sponsor nationally anyway, so the top-account programme goes after them wherever the festival is. Mumbai's strength is big FMCG budgets, and those move through agencies on cycles longer than our window.

### Building the target

#### The core idea

2025 had a **leak problem**: interested brands fell out of the funnel. Fix the leaks, go back to past sponsors, and 2027 hits a different problem: more brands want in than the festival can hold. So the model does two things. It estimates demand channel by channel, and it caps sales at what the audience can support. The target sits where those meet.

#### How many sponsors the festival can hold

In 2025 each sponsor got about 116 visitor-days. For 2027 I allow a denser layout of **about 93 visitor-days per sponsor**, using zones such as the stage, food court, gaming area and careers corner. That gives **30 sponsor slots** in the base case. The stretch assumes the attendee team grows the audience by about 27%, which supports **37 slots**. Local business packs sit outside this limit, with 15 in the base case and 25 in the stretch.

#### What we sell

Every 2025 deal was priced one-off, but the deal sizes fall into clear bands. I turned those bands into tiers:

| Tier | Slots (base / stretch) | Price (base / stretch) | Based on |
|---|---|---|---|
| Title | 1 / 1 | ₹3.0L / ₹4.0L | 1.5–2× the largest 2025 deal (gets a price test) |
| Co-presenting | 2 / 2 | ₹1.75L / ₹2.0L | 2025 deals of ₹1.5L and above |
| Category partner (exclusive) | 8 / 8 | ₹1.25L / ₹1.40L | The ₹120–125k band, plus exclusivity |
| Associate | 10 / 13 | ₹0.90L / ₹0.95L | The 2025 median, ₹92.5k |
| Activation | 9 / 13 | ₹0.55L / ₹0.60L | The band at ₹65k and below |
| Local campus pack | 15 / 25 | ₹0.25L | New, self-serve |
| Pre-fest roadshow (add-on) | 3 / 6 | ₹0.40L / ₹0.50L | Three sponsor–campaign links in 2025 |

Each sponsor buys one main tier. The roadshow is sold only to sponsors who have already signed, so it adds revenue without adding a sponsor. In-kind support is capped at four partners who each replace a real cost, and it's reported next to cash, never added to it.

#### Demand, channel by channel

Channels that worked in 2025 keep their 2025 conversion rates, apart from the close rate, which I cut. The new channels only approach brands that already engaged in 2025. Cold email and LinkedIn are dropped.

| Channel (base case) | Brands approached | Willing to sign |
|---|---|---|
| Warm intros | 14 | 7.8 |
| Creator and community referrals | 22 | 9.1 |
| Inbound form | 18 | 7.2 |
| Renewals (2025 sponsors) | 24 | 6.8 |
| Near-miss revival (2025 qualified brands) | 36 | 4.1 |
| Top accounts | 15 | 1.1 |
| **Total, non-local** | **129** | **36.1** |
| Local packs | 50 | 5.2 |

So about 36 sponsors want 30 slots. That 1.2× cover is why the base case is about selling the slots well, not about finding more leads.

From top to bottom, the base-case funnel reads **179 prospects → 98 conversations → 78 proposals → 41 willing to sign → 34 signed → ₹27.2L collected**.

<details>
<summary><b>How demand becomes signed deals</b></summary>

Demand is uncertain, so each tier sells the *expected* smaller of its demand and its slots, treating demand as a Poisson variable. Unmet demand moves down the tiers. Premium demand that doesn't get a slot moves to category partner, and category demand moves to associate. 60% of unmet associate demand takes an activation slot; the rest walks away.

The 2025 deal bands set the demand mix: 8% premium, 12.5% category, 50% associate and 29.5% activation. With tiered pricing, another 15% of associate buyers upgrade to category partner (25% in the stretch). That upgrade rate is a guess, and the January price test is there to check it.

</details>

#### From signed to collected

A deal signed early is more likely to pay before the festival. I model the share collected by when the deal is signed:

| Signed | Collected before the festival |
|---|---|
| More than 6 weeks out | 95% |
| 3–6 weeks out | 85% |
| Less than 3 weeks out | 60% |

Payment terms are half on signing and the rest by 26 March, with 5% off for paying in full by 31 January. Invoices go out before 31 March, when Indian companies close their books.

The 2025 signing pattern (28 / 46 / 26%) works out to 81.3% collected. The 2027 base plan (50 / 40 / 10%) works out to 87.5%. Local packs are prepaid.

Applied deal by deal to the 20 cash deals of 2025, these rates give **₹16.07L** collected before the festival. That's the 2025 baseline.

<details>
<summary><b>The base case, line by line</b></summary>

| Line | ₹ |
|---|---|
| Title (0.98 expected sales × ₹3.0L) | 2.94L |
| Co-presenting | 2.88L |
| Category partner | 8.74L |
| Associate | 8.93L |
| Activation | 4.89L |
| Roadshow add-ons (3 × ₹0.40L) | 1.20L |
| **Non-local signed** | **29.58L** |
| Local packs (5.2 × ₹0.25L) | 1.29L |
| **Total signed** | **30.87L** |
| Non-local collected (29.58 × 87.5%) | 25.88L |
| Local collected (prepaid) | 1.29L |
| **Collected before the festival** | **27.17L ≈ ₹27.2L** |

That's 34 sponsors at an average non-local deal of about ₹1.04L. The plan needs about 537 hours of selling time. The team has six people at roughly 16 hours a week (2 hours on weekdays, 3 on weekends) over 15.4 weeks, which comes to about 1,478 hours.

</details>

#### From 2025 to 2027

| Step | Change | Total |
|---|---|---|
| 2025, collectable on its signing dates | | ₹16.07L |
| Realistic close rate (96% → 65%) | −₹4.42L | ₹11.65L |
| 1. Faster proposals | +₹3.88L | ₹15.53L |
| 2. Renew and revive | +₹7.09L | ₹22.62L |
| 3. Tiered pricing | +₹2.05L | ₹24.67L |
| 4. Local packs | +₹1.29L | ₹25.96L |
| 5. Referral engine | +₹1.21L | ₹27.17L |

The negative step is deliberate. If the team simply repeated 2025 with a normal close rate, it would earn less than in 2025. Everything above that line has to come from a specific strategy.

**Stretch (₹40.9L):** the same model with stretch inputs: 37 slots, an 80% close rate, more referrals, higher prices and earlier signing. About 59 sponsors want 37 slots, so the stretch stops where the audience runs out. In numbers: ₹16.07L − ₹1.73L + ₹26.60L = ₹40.94L.

**Downside (₹19.9L):** everything goes wrong at once. Close rate 55%, weak renewals, no premium tier sold, prices 10% lower, and 2025's late signing pattern. Even then, the plan lands at about the 2025 level.

#### What moves the number most

| One change, everything else at base | Base collected | Effect |
|---|---|---|
| Associate slots 10 → 7 | ₹24.9L | −₹2.27L |
| No tiered pricing | ₹25.1L | −₹2.05L |
| Activation slots 9 → 6 | ₹25.8L | −₹1.39L |
| Proposal rate 85% → 70% | ₹26.2L | −₹1.02L |
| Warm close rate 65% → 55% | ₹26.3L | −₹0.87L |

Losing slots hurts more than losing deals. Once demand is higher than supply, a few lost deals barely matter, but every lost slot costs real money. That's why the first slide says the slots set the ceiling, and why the stretch depends on a bigger festival.

### The five bets

Each strategy answers something that went wrong in 2025.

**1. Faster proposals** *(owner: Meera)*
In 2025, 18 qualified brands never got a proposal and 7 negotiations stalled. The fix is a 48-hour proposal rule, a 14-day limit on negotiations, and one person who owns each deal until the cash arrives. More of the brands we already have reach a signature, and they get there sooner.

**2. Renew and revive** *(owner: Riya)*
24 past sponsors and 36 near-miss brands were never re-approached. We send each past sponsor an impact report and offer a renewal, then revive the near-misses in order of how far they got in 2025. These are the cheapest, earliest and biggest signatures available.

**3. Tiered pricing** *(owner: Subhayu)*
36 brands are chasing 30 slots, yet every 2025 deal was priced one-off. Five tiers sold on measured results (samples, app installs, hires), category exclusivity and an early-bird discount mean the same slots sell for more and get paid earlier.

**4. Local packs** *(owner: Kabir)*
Over 300 businesses near the target campuses had nothing they could buy. A self-serve ₹25k prepaid pack with student coupon codes brings in cash upfront and doesn't use any of the 30 slots.

**5. Referral engine** *(owner: Nisha)*
Warm intros won 8 of 9 deals in 2025, but there were only 9. We recruit 25 referrers with three specific asks each and pay a 10% fee on collected cash. It's the backup that adds warm leads if renewals fall short.

Arjun handles invoicing and collection across all five.

#### How I ranked them

> **Score = Value × Confidence × Timing ÷ Cost**

- **Value** is the cash the strategy adds if it works, in ₹ lakh, from the model.
- **Confidence** is how much of it the 2025 data actually showed: 0.9 for fixing a leak we measured, down to 0.5 for something with no history.
- **Timing** lowers the score of anything that pays late or slowly within the 15-week window.
- **Cost** is the budget plus team hours at ₹500 an hour. Team time is the scarcest thing we have, so it has to show up in the cost.

| Rank | Strategy | Value | Conf. | Timing | Cost | Score | Adds (base) | Adds (stretch) | Budget | Decision |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Faster proposals | 4.76 | 0.9 | 1.0 | 0.25 | 17.1 | ₹3.88L | ₹5.64L | ₹10k | Double down |
| 2 | Renew and revive | 8.42 | 0.8 | 1.0 | 1.25 | 5.4 | ₹7.09L | ₹9.75L | ₹25k | Double down |
| 3 | Tiered pricing | 4.96 | 0.6 | 0.9 | 1.07 | 2.5 | ₹2.05L | ₹7.86L | ₹74k | Test, then scale |
| 4 | Local packs | 2.15 | 0.5 | 0.9 | 0.43 | 2.3 | ₹1.29L | ₹3.01L | ₹20k | Pilot |
| 5 | Referral engine | 0.78 | 0.7 | 0.8 | 0.86 | 0.5 | ₹1.21L | ₹0.34L | ₹51k | Backup |
| | **Total** | | | | | | **₹15.52L** | **₹26.60L** | **₹1.8L** | |

A few things worth explaining:

- **Faster proposals ranks first even though renewals earn more.** It costs almost nothing, and it makes every other channel better, renewals included, because every revived brand goes through the 48-hour rule. Renewals still get the most hours because they bring in the most cash.
- **The referral engine adds less in the stretch than in the base.** In the stretch, renewals fill most of the slots first, so there's little room left for extra referrals.
- **No double counting.** Every deal belongs to the campaign it came from, and each strategy is credited only for what it adds on top of the ones before it. The five increments add up exactly to the total.
- **Demand strategies compete with each other.** Renewals, referrals and faster proposals all fight for the same 30–37 slots. Only pricing and local packs keep adding value once the slots are full, which is why pricing ranks above referrals.

#### What I decided not to do

- **More cold email and LinkedIn.** 277 touches in 2025 and no deals.
- **A commission-based sponsorship agency.** We'd give up 15–20% of each deal, wait longer, and lose the relationships we need for renewals.
- **Revenue-share pricing.** The cash arrives after the festival, which misses the whole objective.
- **A ₹10L+ FMCG title sponsor through Mumbai agencies.** The cycle is too long for our window, and nothing in 2025 supports that price. We test the title at ₹3–4L instead.
- **More people doing outreach.** The limit is warm leads and slots, not how many emails we send.

### Knowing what's working

Each strategy has one early signal, a check date, and a clear action for each outcome.

| Strategy | Early signal | Check | Scale if | Change if | Stop if |
|---|---|---|---|---|---|
| Faster proposals | Brands proposed within 48 h | Weekly | ≥85% | 70–85% | <70% for 2 weeks |
| Renew and revive | Renewal meetings booked (of 24) | 20 Dec | ≥18 | 10–17 | <10 |
| Tiered pricing | First 10 proposals signed at list price | 31 Jan | ≥6 | 4–5 | ≤3 |
| Local packs | Packs sold (of 25 pilot businesses) | 19 Jan | ≥4 | 2–3 | ≤1 |
| Referral engine | Qualified intros per week | 15 Jan | ≥1.5 | 0.75–1.5 | <0.75 for 4 weeks |
| The slot thesis | Qualified brands per open slot | 31 Jan | ≥1.2 | 0.9–1.2 | <0.9 |

<details>
<summary><b>What each outcome triggers</b></summary>

| Strategy | Scale | Change | Stop |
|---|---|---|---|
| Faster proposals | Add a proof pack to every deal | Lead reviews drafts daily | Lead takes over the deals |
| Renew and revive | Start revivals early | Founder-level calls | Move hours to revivals and referrals |
| Tiered pricing | Raise the remaining tiers 10% | Hold prices, keep the early-bird | Drop premium asks, sell at the base card |
| Local packs | Roll out to 300+ businesses | Try a new offer or area | Move hours to strategies 1 and 2 |
| Referral engine | Add 10 referrers | Refresh the asks | Stop paying fees |
| The slot thesis | Raise prices 10% | Hold prices | The thesis is wrong: reopen reach |

</details>

There's also one check for the whole plan: **pace**. We should have 30% of target value signed by 31 January, 50% by 27 February and 90% by 19 March. Late signing means less cash collected, so this is the number that matters most across the season.

- If we're up to 10 points behind, renewals get pulled forward.
- If we're more than 10 points behind, referrals and revivals restart too, as long as it's before 27 February.

The team reviews all of this for 30 minutes every Monday. One missed threshold triggers its action. Two misses in a row stop the strategy, and its hours go to strategies 1 and 2.

#### Would these rules have caught 2025's problems?

I ran the same rules on the 2025 data, date by date:

| Date (2025) | What would have been flagged |
|---|---|
| 7 Feb | Four qualified brands waiting more than a week for a proposal |
| 14 Feb | Stop cold email: 71 touches, no meetings |
| 21 Feb | First negotiation open for more than 14 days (₹0.9L) |
| 1 Mar | Only 41% of final value signed, against the 50% line |

Each would have surfaced weeks before it cost money. One honest caveat: I set the thresholds after looking at 2025, so this shows the timing works. It isn't independent proof that the thresholds are right.

---

## Part 2: The Growth Center

The brief describes the Growth Center as the command centre a team would actually use. I built it around how a sponsorship lead works week to week: look at the numbers, notice what's off, decide, hand out the work, and watch the numbers move.

The most important design choice is that **the dashboard, the alerts, the task list and the AI analyst all use the same calculation code on the same data**. The chatbot can't quote a number the dashboard doesn't show, and an edit shows up everywhere at once.

### Pages

| Page | What's on it | What you can do |
|---|---|---|
| **Summary** | The whole story on one page: 2025 results, the 2027 plan, what needs attention, what's next | Get up to speed in two minutes |
| **Performance** | Funnel, goals vs actuals, pace, effort vs results by channel, weekly outreach, alerts | Turn an alert into a task or a logged decision |
| **Campaigns** | Every campaign with its full set of numbers | Edit budget, spend, owner and status; add a campaign |
| **Deals pipeline** | Every deal by stage, with days in stage and warning flags | Move deals between stages; record payments |
| **Targets & strategies** | 2027 targets, the five strategies, the bridge, a what-if calculator | Change an assumption and watch the target move |
| **Tasks & decisions** | Tasks with owners and due dates, each person's load for the next 7 days, and the decision log | Create and close tasks; log scale, change or stop decisions |
| **Data & settings** | Every table, the full change log, and the rule thresholds | Edit any record, change a rule, reset everything |

The **date selector** at the top shows the data as it stood on any day. Each record keeps its history with dates, and the app always uses the latest version on or before the chosen date. That's what makes the 2025 replay possible, and it lets you see how things looked mid-season.

### What we track and why

I only put a number on screen if it helps someone make a decision.

**Headline numbers**

- **Sponsors confirmed vs goal.** The number the festival committee will ask about.
- **Value confirmed, split into cash and in-kind.** This stops in-kind deals from inflating the cash figure.
- **Cash likely collected.** This is the real objective. It uses recorded payments where we have them, and is clearly marked as an estimate where we don't.
- **Brands qualified vs goal.** The supply of future deals.
- **Open and weighted pipeline.** What's still winnable. The weighted figure multiplies each deal's value by the odds at its stage.
- **Coverage.** Weighted deals divided by the deals we still need. Below 1.2×, the pipeline can't close the gap on its own.
- **Pace.** The share of the goal confirmed so far, compared with where the plan says we should be by now.

**Per campaign**

- **Touches, replies and meetings.** How much effort went in, and whether anyone responded.
- **Meeting rate.** The stop signal for cold channels.
- **Qualification rate.** Whether the campaign reaches the right brands.
- **Qualified → opportunity.** The leak that cost 2025 the most.
- **Win rate and proposal → signed.** Whether the deals actually close. Proposal → signed also feeds the pricing review.
- **Average deal size and days to close.** Quality and speed.
- **Cost per deal.** Appears once a budget and spend are entered, since 2025 has no spend data.

**Pipeline and team**

- Brands waiting more than 48 hours, or 7 days, for a proposal
- Negotiations open for more than 14 days, with their value
- Deals on brands that were never qualified
- Where deals drop out, stage by stage
- Overdue tasks, and hours due this week against each person's capacity

### Alert rules

These run every time the data or the date changes. Each alert shows its evidence and comes with a ready-made task.

| Rule | Fires when | Verdict |
|---|---|---|
| Channel stop | 60+ touches and a meeting rate under 5% | Stop |
| Channel scale | 5+ deals, 3+ closed, and a win rate of 60% or more | Scale |
| No proposal sent | A qualified brand has waited more than 7 days | Change |
| Proposal due | A qualified brand has waited more than 48 hours | Watch |
| Negotiation clock | A negotiation has been open more than 14 days | Change |
| Unqualified deals | Open deals on brands that aren't qualified | Stop |
| Pace | More than 10 points behind the plan | Change |
| Coverage | Pipeline below 1.2× the gap. Earlier than 6 weeks out: reopen warm reach. Later: work the open deals | Change |
| Signed rate | Under half of the last 10 closed deals were won | Stop, then review pricing |
| Team load | Overdue tasks, or someone with more hours due than they have | Watch / Change |
| Cash tracking | Confirmed cash, but no payments recorded | Watch |

Every threshold can be changed in *Data & settings*, so you can tighten a rule and watch the alerts update.

### How edits are saved

The original 2025 data is never touched. Every edit, whether a stage change, a new task, a decision or a changed threshold, is added as a new row to a change log in Supabase. When the app loads, it rebuilds the current state from the original data plus every change, in order.

That gives us a few useful things for free:

- Changes stick after a refresh, and everyone with the link sees them.
- The change log shows what changed and when.
- *Reset* clears the log, so the next reviewer starts fresh.
- Since every page recalculates from the same state, nothing falls out of sync.

Without Supabase settings, the app runs in local mode and keeps edits in your browser.

### How it's built

```
Browser (React)
   │  loads the data and the change log, calculates everything with engine.js
   │
   ├── /api/state  →  Supabase (one table: the change log)
   │
   └── /api/chat   →  the same engine.js on the server  →  Gemini (planning and writing only)
```

- **Calculation engine** (`engine.js`, `plan.js`): plain JavaScript with no framework. The same files run in the browser for the dashboard and on the server for the chatbot.
- **Interface**: React, bundled with esbuild into one `app.js`. The charts are hand-drawn SVG, with no chart library.
- **Server**: two Vercel functions, one for saving and loading edits and one for the chatbot.
- **Database**: one Supabase table with row-level security switched on. Only the server can read or write it. The secret key lives in Vercel's settings, never in the code or the browser.

---

## Part 3: The AI analyst

### What it needed to do

The brief is clear that a decorative chatbot won't cut it. The analyst has to:

- answer from the current data, including after someone edits it;
- work out why something is happening;
- suggest actions and turn them into tasks, but only once a person confirms;
- handle follow-up questions;
- say plainly when the data can't answer.

### Why I changed the design

My first version let the model call tools in a loop. On the free Gemini tier, it kept going wrong. It picked the wrong tool, made up field names, or timed out after too many round trips. Worse, it sometimes wrote a number that was close to the real one but not quite right. In a tool people use to decide where money goes, that's the failure you can't afford.

So I split the work. The model does what it's good at, which is understanding the question and writing the answer. Code does the numbers.

| Step | Done by | What happens |
|---|---|---|
| **1. Plan** | Gemini | Reads the question and the conversation so far, then picks up to 4 data requests from a fixed list of 15 |
| **2. Fetch** | Code | Runs those requests on the live data using the same engine as the dashboard |
| **3. Write** | Gemini | Writes the answer, any suggested actions, a confidence level, and anything the data can't tell |
| **4. Check** | Code | Compares every ₹ amount and percentage in the answer with the data. If one doesn't match, the answer goes back for a fix. If it's still wrong, the number is flagged |

Every question takes two model calls, or three if a fix is needed, so replies arrive in a predictable time. If one Gemini model is unavailable, the server tries the next one (`gemini-3.8-flash` → `gemini-flash-latest` → `gemini-3.5-flash-lite` → `gemini-2.5-flash`). If they all fail, you get a plain summary built straight from the data rather than an error.

<details>
<summary><b>The 15 data requests</b></summary>

Overview · campaigns · funnel · bottlenecks · alerts · weekly trend · compare two dates · one deal in detail · filtered records · the 2027 plan · what-if · sensitivity · tasks · exact arithmetic · data dictionary

</details>

### Guardrails

- **Maths happens in code.** Shares, differences and averages are calculated, never estimated by the model.
- **Facts and assumptions stay separate.** 2025 numbers are labelled as data, and 2027 numbers as plan assumptions.
- **Nothing is saved without you.** The analyst can suggest creating a task, updating a task, logging a decision or updating a deal. Each one appears as a card with *Confirm* and *Dismiss*.
- **It understands dates.** "1 March" means 1 March 2025 in the data, and "due Friday" is worked out from a real calendar.
- **It knows what it doesn't know.** It keeps a list of questions the data can't answer: why deals were lost, 2025 payments, sponsor spend, tiers, and whether sponsors increased attendance. When a question depends on one of these, it says so and offers the closest thing it can actually support.

### Example answers (original data)

| You ask | A good answer includes |
|---|---|
| How many partnerships are confirmed? | 24 of 28; ₹22.40L, of which ₹20.00L is cash and ₹2.40L in-kind |
| Why did we miss the goal? | No wins from 321 cold touches; 18 qualified brands never got a proposal; 7 stalled negotiations worth ₹6.30L; late signing |
| Where did we stand on 1 March? | 10 confirmed (₹9.15L) against a goal of 20 at that point; 40 qualified |
| What if the close rate is only 55%? | Base drops to about ₹26.30L (−₹0.87L). Slots are still the limit, so the hit is small |
| How much cash did we collect in 2025? | The data has no payment records; the only figure is a modelled estimate of about ₹16.07L |

---

## Data and assumptions

### Sources

- **CampusFest 2025 Sponsor Dataset** (supplied, fictional). This is the data the app runs on: 180 brands, 270 contacts, 6 campaigns, 953 interaction rows, 434 qualification rows, 58 opportunities, 230 opportunity-history rows and 3 activations.
- **CampusFest 2025 Attendee Dataset** (supplied, fictional). Used for visitors and visitor-days, which set the slot limit.
- **Tracxn** FY2025-26 city funding (via Masai School) and DPIIT startup counts via PIB, 31 March 2026.
- **Inc42**, D2C 3.0 Report, 13 May 2026.
- **AISHE 2021-22**, via Careers360 / PTI, 26 January 2024.

### How the data was prepared

`build_seed.py` reads the workbook (`Sponsor_Dataset.xlsx`) and writes `seed.js`. The original file isn't changed.

- **Duplicates removed by ID:** 3 interactions, 1 qualification row and 2 opportunity-history rows.
- **History kept as dated versions**, so the date selector can rebuild any day.
- **Campaigns tagged** cold, warm or inbound, following the dataset's own descriptions.
- **New tables** for things 2025 didn't record: payments, tasks, decisions, budgets, the 2027 strategies and the team. All start empty or are clearly marked as plan data.
- **The team of six is a planning assumption.** Riya, Kabir, Meera and Nisha are the owners in the 2025 data; Arjun (collections) and I are added for 2027.

### The assumptions behind the target

Everything the target depends on is labelled as **data**, **research** or **assumption**. The app shows the same labels as small tags.

<details>
<summary><b>Full assumption register</b></summary>

| # | Assumption | Value (base / stretch) | Type | Checked by |
|---|---|---|---|---|
| 1 | 2025 confirmed cash; in-kind | ₹20.0L (20 deals); ₹2.4L (4) | Data | — |
| 2 | 2025 conversion by channel | See "What happened in 2025" | Data | — |
| 3 | 2025 signing pattern | 28 / 46 / 26% | Data | — |
| 4 | Share collected, by signing date | 95 / 85 / 60% | Assumption | Collection tracking from February |
| 5 | 2025 cash collected | ₹16.07L | Calculated from 1, 3 and 4 | Can't be checked: no payment data |
| 6 | Warm close rate | 65% / 80% (2025: 96%) | Assumption | Last 10 closed deals |
| 7 | Proposal rate with the 48-hour rule | 85% / 90% | Assumption | Weekly proposal rate |
| 8 | Renewal rates (meeting, signing) | 70%, 50% / 85%, 65% | Assumption | 20 December check |
| 9 | Near-miss revival rates | 45%, 35% / 60%, 50% | Assumption | Revival replies |
| 10 | Extra warm and creator leads | +6, +3 / +10, +6 | Assumption | Referral numbers |
| 11 | Top-account close rate | 25% / 40% | Assumption | 15 February premium check |
| 12 | Tier prices | See the rate card | 2025 bands plus assumption | 31 January price test |
| 13 | Tier demand mix; upgrade rate | 8 / 12.5 / 50 / 29.5%; 15% / 25% | Mix calculated; upgrade assumed | Tier sales |
| 14 | Visitor-days per sponsor | ~93 → 30 / 37 slots | Assumption | Post-festival sponsor survey |
| 15 | Stretch audience | ~2,600 visitors (+27%) | Assumption | Registrations by 15 March |
| 16 | Local pack funnel | 30 / 85 / 90 / 45% | Assumption | January pilot |
| 17 | Team time | 6 × 16 h × 15.4 weeks ≈ 1,478 h | Assumption | Weekly load in the app |
| 18 | Hours per step | 0.5 contact, 1.5 conversation, 3 proposal, 4 signing | Assumption | Task logs |
| 19 | Budget | ₹1.8L / ₹2.7L | Calculated | Spend entered per campaign |
| 20 | City facts | See "Picking the year and the city" | Research | — |

</details>

---

## Setup

### Deploy your own copy

All the services below have a free tier, and the whole thing takes about 25 minutes.

**1. Supabase.** Create a project, open the SQL Editor, paste in `supabase.sql` and run it. Then copy the Project URL and the `service_role` key from *Project Settings → API*.

**2. Gemini.** In Google AI Studio, go to *Get API key → Create API key*.

**3. GitHub.** Create a repository and upload these files to its root.

**4. Vercel.** Import the repository. Set the framework preset to *Other* and leave the build command empty, since the interface is already built. Then add these environment variables:

| Variable | Value |
|---|---|
| `GEMINI_API_KEY` | Your AI Studio key |
| `SUPABASE_URL` | Your Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Your `service_role` key (keep it here only, never in the repository) |
| `GEMINI_MODEL` | Optional; defaults to `gemini-3.8-flash` |

**5. Check it works.** The sidebar should say *Synced to Supabase*. Then run through [Try it in five minutes](#try-it-in-five-minutes).

If saving fails with a 403 error, run this in the Supabase SQL Editor:

```sql
grant usage on schema public to service_role;
grant select, insert, update, delete on public.gc_changes to service_role;
grant usage, select on sequence public.gc_changes_id_seq to service_role;
```

### Run it locally

You need Node 18 or later. From the repository folder:

```bash
GEMINI_API_KEY=your-key node dev-server.mjs
# then open http://localhost:3000
```

To change the interface, edit the `.jsx` files and rebuild:

```bash
npm install
npm run bundle    # writes app.js
```

---

## Testing

Run everything with `npm test`.

| Test | What it checks |
|---|---|
| `engine.test.js` | The numbers, funnel and alerts on several 2025 dates, including the replay dates |
| `tools.test.js` | Every data request the chatbot can make, including a deliberately wrong field name that should fail cleanly |
| `analyst.test.mjs` | The full chatbot flow with a fake model: a what-if, a wrong number that must get caught, a model failure, an action suggestion, and messy input |
| `groundtruth.mjs` | Prints the expected answers for the test questions, straight from the engine |
| `CHATBOT_TESTS.md` | About 30 questions with expected answers, for testing the live chatbot by hand |

I also tested the live app by hand with those questions, before and after editing data, on the free-tier model the app actually falls back to.

---

## Tools used

| Tool | Plan | Used for |
|---|---|---|
| Vercel | Hobby (free) | Hosting the app and its two server functions |
| Supabase | Free | Saving edits |
| Google AI Studio (Gemini API) | Free tier | The chatbot's planning and writing steps |
| GitHub | Free | Code and deployment |
| React 19, react-icons, esbuild | Open source | Interface, icons and bundling |
| Python and pandas | Open source | Preparing the dataset |
| pptxgenjs, LibreOffice | Open source | Building and checking the slides |
| Claude (Anthropic) | claude.ai | Help with coding and editing, for both the app and the deck |

**Reused:** only the open-source libraries above. There are no templates, and the charts are written from scratch.

**Modified:** nothing external. The dataset was cleaned into a separate copy.

**Verified:**

- The 2025 figures, plan numbers and what-ifs in the deck and in this README come from the same engine the app uses.
- I checked the headline 2025 numbers by hand against the original workbook.
- Every external fact has a named, dated source.

---

## Known limitations

I'd rather list these myself than have you find them.

### On the strategy

- **The data is synthetic and unusually tidy.** I cut the close rates, but the 2027 model still inherits the dataset's structure.
- **The 2025 cash figure is an estimate.** With no payment data, the ₹16.07L baseline rests on my collection assumption.
- **2025 relationships will be two years old.** Renewal rates are my estimates. The 20 December check exists to correct them early.
- **The slot limit is a judgement call.** About 93 visitor-days per sponsor isn't a measured number, and the stretch depends on the festival getting bigger.
- **The replay isn't independent proof.** The thresholds were set using the same 2025 data they're tested on.
- **Some early signals rest on small numbers,** such as 10 proposals or 25 businesses. I treat them as direction, not proof.
- **Four of the five strategies improve how we sell, not what we sell.** That reflects what went wrong in 2025. Pricing and local packs are the two that change the offer itself.

### On the product

- **There's no login.** Anyone with the link can edit. That's fine for a review, but a real team would need accounts. The change log and reset button limit the damage.
- **Everyone shares one version of the data.** There are no personal drafts or scenarios.
- **The chatbot runs on a free API tier.** Under heavy use it switches to a lighter model, and answers get shorter. If every model is down, you get a data summary instead.
- **The number check covers ₹ amounts and percentages, not plain counts.** In practice, counts come straight from the data, but a wrong one could still get through.
- **All the data loads in the browser.** That's fine at about 1 MB, but a much bigger dataset would need server-side queries.

---

## What I'd build next

1. **Real payment data.** Pull invoice and payment status from the payment gateway, so cash collected is measured instead of estimated. It's the one number the whole plan is judged on.
2. **Logins and roles.** Owners edit their own deals; the lead approves decisions.
3. **Alerts where the team already works.** Send a fired rule to Slack, WhatsApp or email, with a button to create the task.
4. **Loss reasons and signed prices.** Two required fields on every closed deal. These would turn the biggest open questions from 2025 into data.
5. **A link to attendee numbers.** The stretch depends on a bigger audience, so tracking registrations against the target would show early whether the stretch is still possible.
6. **Ranges instead of single numbers.** Run the model many times over the assumption ranges and show the target as a band, with the odds of hitting the base.
7. **CRM and inbox sync.** Log outreach and replies automatically, so the funnel stays current without manual entry.

---

## Repository layout

The files sit in one folder (plus `api/`), so Vercel can serve the app without a build step.

```
.
├── index.html, app.js, app.css     Interface (app.js is the pre-built bundle)
├── main.jsx, store.jsx, ui.jsx,    Interface source (React)
│   charts.jsx, forms.jsx, chat.jsx
├── summary.jsx, overview.jsx,      One file per page
│   campaigns.jsx, pipeline.jsx,
│   plan.jsx, tasks.jsx, data.jsx
├── engine.js                       Calculations: KPIs, funnel, alerts, pace, collection
├── plan.js                         2027 plan: targets, strategies, model, bridge
├── tools.js                        Data requests the chatbot can make
├── gemini.js                       Chatbot: plan → fetch → write → check
├── store.js                        Saving and loading the change log
├── seed.js                         The cleaned 2025 dataset
├── api/
│   ├── state.js                    Save and load edits
│   └── chat.js                     Chatbot endpoint
├── Sponsor_Dataset.xlsx            The original dataset
├── build_seed.py                   Turns the dataset into seed.js
├── build.mjs, dev-server.mjs       Build the interface; run the app locally
├── *.test.js, *.test.mjs,          Tests and expected answers
│   groundtruth.mjs
├── CHATBOT_TESTS.md                Test questions for the live chatbot
├── supabase.sql                    The one table the app needs
├── vercel.json, package.json       Settings
└── Subhayu_Paul_23CH10069_RISA_Growth_APM.pdf   The three-slide deck
```
