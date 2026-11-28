# CampusFest Growth Center

**RISA Labs · Growth APM Assignment · Challenge B (Sponsorship Growth)**
Shubhayu Paul · 23CH10069 · IIT Kharagpur
Live product: [campusfest-growth-center.vercel.app](https://campusfest-growth-center.vercel.app)

This repository holds the Growth Center I built for Challenge B. It is a dashboard, a campaign and task manager, and an AI analyst that work from the same sponsorship records. The three-slide strategy deck is submitted alongside it. This README explains how I got from the 2025 data to the 2027 plan, how the product is put together, and what it still cannot do.

I wrote it for two readers. The first is a reviewer who wants to check my reasoning and the numbers. The second is someone on the festival team who has to use the tool on a Monday morning. Where the two needs differ, I have tried to serve both.

---

## Contents

1. [The question this project answers](#1-the-question-this-project-answers)
2. [Five-minute tour for reviewers](#2-five-minute-tour-for-reviewers)
3. [What the 2025 data told me](#3-what-the-2025-data-told-me)
4. [Choosing the year and the city](#4-choosing-the-year-and-the-city)
5. [How the target was built](#5-how-the-target-was-built)
6. [Assumptions, and how each one gets tested](#6-assumptions-and-how-each-one-gets-tested)
7. [Prioritisation framework](#7-prioritisation-framework)
8. [How we will know what is working](#8-how-we-will-know-what-is-working)
9. [The Growth Center](#9-the-growth-center)
10. [The AI analyst](#10-the-ai-analyst)
11. [Data sources and how the data was prepared](#11-data-sources-and-how-the-data-was-prepared)
12. [Tools used, and what was reused, modified and verified](#12-tools-used-and-what-was-reused-modified-and-verified)
13. [Setup](#13-setup)
14. [Testing](#14-testing)
15. [Known limitations](#15-known-limitations)
16. [What I would add next](#16-what-i-would-add-next)
17. [Repository layout](#17-repository-layout)

---

## 1. The question this project answers

The challenge asks for one outcome: the most sponsorship **cash collected before the festival**. I took that literally. Signed value is not the target, and neither is the number of logos. The test is how much money is in the bank on the day the gates open.

That choice shaped everything else. A deal signed three weeks before the festival is worth less to this goal than the same deal signed in January, because some of it will not be paid in time. Revenue-share deals that pay after the event do not count at all. In-kind support is tracked, but it is never added to the cash target.

**The plan in one paragraph.** CampusFest 2027 runs in Bengaluru on 10–11 April 2027. The base case is **₹27.2L collected** before the festival (₹30.9L signed, 34 sponsors). The stretch is **₹40.9L collected** (49 sponsors), and the downside is **₹19.9L**. The 2025 edition confirmed ₹20.0L in cash, which on its own signing dates would have produced roughly ₹16.1L collected before the festival. Five ranked strategies close that gap for a budget of ₹1.8L. The first two, faster proposals and renewing past sponsors, carry 71% of the gain.

---

## 2. Five-minute tour for reviewers

If you only have a few minutes, this path shows the main claims working end to end.

1. **Open the app.** The sidebar should say *Synced to Supabase*. The date selector at the top is set to **11 April 2025**, the day before the 2025 festival.
2. **Performance page.** You will see 24 of 28 sponsors confirmed, ₹22.40L confirmed value (₹20.00L cash and ₹2.40L in-kind), and 60 qualified brands against a goal of 55. The *Effort vs results* chart shows the 2025 story in one picture: warm and inbound channels took 13% of outreach and produced 100% of the value.
3. **Move the date back to 14 February 2025.** The rule panel now shows the alerts the plan would have raised that day. The main one is *STOP Brand Discovery Email: 71 touches, 0 meetings*.
4. **Click Create task on that alert.** The task appears on *Tasks & decisions* with an owner and a due date. Then log the STOP decision, and the campaign's status changes to *stopped*.
5. **Change some data.** On *Deals pipeline*, move Cedar Pantry (O028) to *Confirmed*. Overview now reads 25 confirmed and ₹23.50L. Every chart and rule recomputes, because they all read the same records.
6. **Ask the AI analyst** (the button at the bottom right):
   - "How many partnerships are confirmed and what are they worth?" It should answer with the edited figure, 25 and ₹23.50L.
   - "Why did we miss the goal?" It should name the cold channels, the 18 brands that never got a proposal, and the stalled negotiations.
   - "How much cash did we actually collect in 2025?" It should say the data has no payment records, so only a modelled estimate exists.
   - "Create a task to chase the stale negotiations, owner Riya, due Friday." It should show a proposal card that does nothing until you press **Confirm**.
7. **Reset.** *Data & settings → Change log → Reset to original data* restores the untouched dataset for the next reviewer.

A longer test bank with expected answers is in `CHATBOT_TESTS.md`.

---

## 3. What the 2025 data told me

Before setting any target, I spent time on the 2025 records to understand why the festival landed where it did. The dataset covers 15 January to 20 April 2025 for a two-day festival on 12–13 April. I measured everything as of the end of 11 April, so nothing that happened after the festival leaks into the analysis.

### 3.1 Outcome against target

| Metric | Actual | Goal (launch → revised 15 Mar) | Read |
|---|---|---|---|
| Qualified brands | 60 | 40 → 55 | Hit |
| Confirmed partnerships | 24 | 20 → 28 | Missed by 4 |
| Confirmed value | ₹22.4L | none set | ₹20.0L cash in 20 deals, ₹2.4L in-kind in 4 |
| Cash actually received | unknown | none set | The data has no payment table |

One opportunity (Cobalt Learning, O006) was confirmed on 25 February and withdrawn on 20 March. I count it as not confirmed, so the count is 24, not 25.

### 3.2 The funnel by campaign

| Campaign | Type | Touches | Brands | Qualified | Opportunities | Confirmed | Confirmed ₹ |
|---|---|---|---|---|---|---|---|
| Warm Partner Introductions | Warm | 9 | 8 | 8 | 9 | 8 | ₹7.85L |
| Creator Network Referrals | Warm | 21 | 19 | 15 | 9 | 9 | ₹7.85L |
| Partner Interest Form | Inbound | 18 | 17 | 13 | 7 | 7 | ₹6.70L |
| Brand Discovery Email | Cold | 223 | 91 | 7 | 11 | 0 | 0 |
| Brand Leader LinkedIn | Cold | 54 | 37 | 10 | 12 | 0 | 0 |
| Past Conversation Revival | Cold | 44 | 20 | 7 | 10 | 0 | 0 |

### 3.3 Six findings

These six findings drive the whole strategy.

1. **The problem was the source mix, not the volume.** Warm and inbound channels made 48 of 369 touches (13%) and produced all ₹22.4L of confirmed value. Cold email and LinkedIn made 277 touches and closed nothing. More cold outreach would have added work and no revenue.
2. **Interested brands were left waiting.** 18 qualified brands never received a proposal. Twelve of them came from Creator and Inbound, the same channels that closed almost everything they proposed.
3. **Cold deals stalled late, not early.** 15 of 33 cold opportunities reached negotiation. At the cutoff, 8 were still there, with a median of 30 days since their last update. The data records no loss reasons, so *why* they stalled (price, the wrong contact, or no proof of value) is a hypothesis I test in the plan. It is not a finding.
4. **The pipeline carried noise.** 15 opportunities sat on brands that were not qualified, and all 15 came from cold channels.
5. **Money came in late.** 28% of confirmed value was signed more than six weeks before the festival, 46% at three to six weeks, and 26% (₹5.8L) inside the last three weeks. Weekly outreach fell from about 105 touches at its peak to 13 in the final week.
6. **Effort sat with the wrong person.** One team member made 285 of the 369 touches, mostly cold email, and closed none. Three other people closed every deal.

Deal sizes ranged from ₹35k to ₹2.0L, with a median of ₹92.5k and a mean of ₹93k. In every deal, the proposed value equalled the confirmed value, so the data shows no discounting. A deal took about 10 days from opportunity to confirmation.

### 3.4 What sponsors were actually buying

The attendee data shows 2,050 verified external visitors and 2,775 visitor-days over the two days. Sponsors paid about ₹2,180 per thousand impressions, against ₹269 that the festival paid for its own reach. They were plainly not paying for impressions. They were paying for presence, sampling and access to people, at about **116 visitor-days per sponsor**. That figure became the basis for the inventory limit in section 5.

### 3.5 Gaps in the data, and how I handled them

| Gap | Why it matters | What I did |
|---|---|---|
| No payments or receipts | The target metric, cash collected, cannot be observed for 2025 | Modelled collection by signing date, and added a payments table to the product |
| No sponsor-side spend | No cost per deal | Built the 2027 budget bottom-up and labelled it as an assumption |
| No tiers or packages | No observed price ceiling | Anchored the rate card to the 2025 deal-size bands |
| No loss reasons | Cannot prove why cold deals stall | Treated the cause as a hypothesis and tested it through faster proposals and the price test |
| Unusually clean patterns (96% warm close rate, a near-uniform 10-day cycle, no discounting) | Copying them forward would inflate 2027 | Cut the warm close rate to 65% in the base case and 80% in the stretch |

---

## 4. Choosing the year and the city

### Which year to plan for

I considered three framings:

- **Treat 2025 as live.** Rejected: the outcomes are already in the data, so any "forecast" would be hindsight.
- **Plan for 2026.** Rejected: an April 2026 edition has already happened by November 2026.
- **Plan CampusFest 2027.** Chosen. It gives a real runway of about 15 weeks, from 1 December 2026 to a signing cutoff of 19 March 2027, and an honest baseline.

The cost of this choice is that 2025 relationships will be two years cold, so renewal and revival rates are set well below what 2025 showed.

The product follows the same logic. It runs on the original 2025 data as a replay, with an as-of date selector, and the 2027 plan sits on top as a separate layer. Reviewers can test it on data they know, and the rules can be shown firing on real 2025 dates.

### Why Bengaluru

| Criterion | Bengaluru | Delhi NCR | Mumbai |
|---|---|---|---|
| Startup funding, FY2025-26 (Tracxn) | $3.9B, 33% of India | about $3.1B | $2.4B, 21% |
| D2C funding and deals, 2015 to Q1 2026 (Inc42) | $3.4B, 342 deals | $3.5B, 434 deals | $2.0B, 362 deals |
| Colleges in the core district (AISHE 2021-22) | 1,106, the most of any district | split across 11 districts | not in the top 5 |
| Typical sponsor buyer | Founder-led or startup marketing teams, short cycles | Similar | Agency-mediated, larger tickets, longer cycles |

Bengaluru has the largest single student base and the deepest pool of venture-funded consumer brands that want to reach 18–24-year-olds. Delhi NCR is close and narrowly leads on D2C, but those brands sponsor nationally, so the top-account programme targets them wherever the festival is held. Mumbai's advantage is large FMCG budgets, which come through agencies on cycles longer than our window. The 2025 data says fast, warm deals are what close.

---

## 5. How the target was built

### 5.1 The idea behind the model

2025 had a **leak problem**: interested brands fell out of the funnel. Once those leaks are fixed and past sponsors are re-approached, 2027 runs into an **inventory problem**: more brands want to sponsor than the festival can host well. So the model does two things. It estimates demand channel by channel, and it caps sales at what the audience can support. The target is wherever those two meet.

### 5.2 Inventory: how many sponsors the festival can carry

- 2025 ran at 2,775 visitor-days for 24 sponsors, or **116 visitor-days per sponsor**.
- For 2027 I allow a denser layout at **about 93 visitor-days per sponsor**, which gives **30 non-local slots** in the base case. Zoning (stage, food court, gaming area, careers corner) makes that workable. The figure is an assumption.
- The stretch assumes the attendee team grows the audience by about 27%, to roughly 3,500 visitor-days, which supports **37 slots**.
- Local packs (counter cards, coupons, small kiosks) sit outside this cap, with their own limit of 15 in the base case and 25 in the stretch.

### 5.3 The rate card

2025 sold every deal one-off. Its deal sizes fall into clear bands, which I turned into tiers:

| Tier | Slots, base / stretch | Price, base / stretch | Anchored to |
|---|---|---|---|
| Title | 1 / 1 | ₹3.0L / ₹4.0L | 1.5–2× the largest 2025 deal (untested, so it gets a price test) |
| Co-presenting | 2 / 2 | ₹1.75L / ₹2.0L | The 2025 deals at ₹1.5L and above |
| Category partner (exclusive) | 8 / 8 | ₹1.25L / ₹1.40L | The ₹120–125k band, plus an exclusivity premium |
| Associate | 10 / 13 | ₹0.90L / ₹0.95L | The 2025 median, ₹92.5k |
| Activation | 9 / 13 | ₹0.55L / ₹0.60L | The ₹65k-and-below band |
| Local campus pack | 15 / 25 | ₹0.25L | New: about a quarter of the activation price |
| Pre-fest roadshow (add-on) | 3 / 6 | ₹0.40L / ₹0.50L | The three 2025 sponsor–campaign links |

Rules that stop double counting:

- One sponsor, one primary tier. The roadshow is sold only to sponsors already signed, so it adds revenue but no new sponsor.
- In-kind support is capped at four partners. Each must replace a real cost line, and in-kind is reported beside cash, never added to it.

### 5.4 Demand by channel

The funnel is modelled at brand level: entries → conversations → qualified → proposal → willing to sign. Channels with 2025 history keep their 2025 top-of-funnel rates. New channels only work brands that already engaged in 2025. Cold email and LinkedIn are dropped.

| Channel (base case) | Entries | Conversations | Qualified | Proposals | Willing to sign | Basis |
|---|---|---|---|---|---|---|
| Warm intros | 14 | 13.3 | 12.6 | 12.0 | 7.8 | 2025 warm rates; close rate cut to 65% |
| Creator and community | 22 | 17.4 | 16.5 | 14.0 | 9.1 | 2025 rates; proposal rate raised by the 48-hour rule |
| Inbound form | 18 | 13.7 | 13.0 | 11.0 | 7.2 | Same |
| Renewals (24 past sponsors) | 24 | 16.8 | 16.0 | 13.6 | 6.8 | Two years cold, so set below 2025 warm |
| Near-miss revival (36 brands) | 36 | 16.2 | 13.8 | 11.7 | 4.1 | Qualified in 2025 but did not close |
| Top accounts (15 named) | 15 | 6.0 | 5.1 | 4.3 | 1.1 | Premium tiers, reached through warm paths |
| **Non-local total** | **129** | **83.4** | **77.0** | **66.7** | **36.1** | → **28.4 sold** against 30 slots |
| Local packs | 50 | 15.0 | 12.8 | 11.5 | 5.2 | Pilot; fast, low-ticket decisions |

Across both, the base-case funnel reads **179 prospects → 98 conversations → 78 proposals → 41 willing to sign → 34 signed → ₹27.2L collected**.

### 5.5 From demand to signed deals

Demand is uncertain, so each tier sells the *expected minimum* of its demand and its slots, with demand treated as a Poisson variable. Unmet demand spills down the tiers:

- Unmet premium demand moves to category partner, and unmet category demand moves to associate.
- 60% of unmet associate demand takes an activation slot; the rest walks away.

The 2025 deal bands set the demand mix: 8% premium, 12.5% category, 50% associate and 29.5% activation. Under tiered pricing, a further 15% of associate-band buyers upgrade to category partner (25% in the stretch). That upgrade rate is an assumption, and the January price test measures it.

In the base case, 36.1 willing non-local sponsors compete for 30 slots and 28.4 are sold. That 1.2× cover is why the base case is a sell-through problem, not a lead-generation problem.

### 5.6 From signed to collected

Cash is modelled by when a deal is signed. The share of value collected before the festival is:

| Signed | Share collected before the festival |
|---|---|
| More than 6 weeks out | 95% |
| 3–6 weeks out | 85% |
| Less than 3 weeks out | 60% |

Payment terms are 50% on signing and the balance by 26 March, with a 5% early-bird discount for full payment by 31 January. Invoices go out before 31 March, because Indian companies close their books then.

- **2025 signing mix** (28 / 46 / 26%): 0.28 × 0.95 + 0.46 × 0.85 + 0.26 × 0.60 = **81.3%**
- **2027 base mix** (50 / 40 / 10%): 0.50 × 0.95 + 0.40 × 0.85 + 0.10 × 0.60 = **87.5%**
- **2027 stretch mix** (60 / 35 / 5%): **89.8%**
- Local packs are prepaid in full.

**The 2025 baseline.** Applying these rates deal by deal to the 20 cash deals of 2025, each at its own signing date, gives **₹16.07L** collected before the festival. Using the aggregate 81.3% factor instead gives ₹16.26L. I use the deal-level figure, because the dashboard computes it the same way.

### 5.7 The base case, worked through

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
| **Cash collected before the festival** | **27.17L → ₹27.2L** |

That is 34 sponsors (28.4 non-local and 5.2 local), at an average non-local deal of about ₹1.04L. The plan needs 537 selling hours. The team has 6 people at about 16 hours a week (2 hours on weekdays and 3 on weekend days), over 15.4 weeks, which gives about 1,478 hours.

### 5.8 Stretch and downside

- **Stretch, ₹40.9L collected** (₹45.3L signed, 49 sponsors). It is the same model with stretch inputs: a larger audience (37 slots), 80% warm close, more referral entries, higher list prices and earlier signing. About 59 sponsors are willing for 37 slots. The stretch stops where the audience runs out, not at a number I chose first. It needs about 700 team hours.
- **Downside, ₹19.9L collected.** It assumes everything goes wrong together: a 55% warm close rate, renewals at 35% and near-miss brands at 20%, no premium tier sold, prices 10% lower, and 2025's late signing pattern. Even then, the plan lands at about the 2025 level.

### 5.9 The bridge from 2025 to 2027

| Step | Change | Running total |
|---|---|---|
| 2025, collectable on its own signing dates | | ₹16.07L |
| Realistic close rate (96% → 65%) | −₹4.42L | ₹11.65L |
| 1 Faster proposals | +₹3.88L | ₹15.53L |
| 2 Renew and revive | +₹7.09L | ₹22.62L |
| 3 Tiered pricing | +₹2.05L | ₹24.67L |
| 4 Local packs | +₹1.29L | ₹25.96L |
| 5 Referral engine | +₹1.21L | ₹27.17L |

The negative step matters. If I simply repeated the 2025 playbook with a realistic close rate, 2027 would earn *less* than 2025, not more. Everything after that step has to be earned by a specific strategy.

For the stretch: ₹16.07L − ₹1.73L (realistic close at 80%) + ₹26.60L from the five strategies = ₹40.94L, shown as ₹40.9L.

### 5.10 Sensitivity

Each row changes one input and keeps the rest at base. All figures come from the same plan model, and you can reproduce them in the app's what-if calculator or by asking the AI analyst.

| Change | Base collected | Effect |
|---|---|---|
| Associate slots 10 → 7 | ₹24.9L | −₹2.27L |
| No tiered pricing | ₹25.1L | −₹2.05L |
| Activation slots 9 → 6 | ₹25.8L | −₹1.39L |
| Proposal rate with the 48-hour rule 85% → 70% | ₹26.2L | −₹1.02L |
| Warm close rate 65% → 55% | ₹26.3L | −₹0.87L |

The base is more sensitive to **inventory** than to close rates. Once demand exceeds slots, losing a few deals costs little, but losing slots costs a lot. That is why the stretch depends on the festival being bigger, and why the first slide's message is that the slots set the ceiling.

---

## 6. Assumptions, and how each one gets tested

Every number the target rests on is labelled with where it comes from. In the app, the same labels appear as small tags: *data*, *assumption* and *research*.

| # | Item | Value (base / stretch) | Type | Tested by |
|---|---|---|---|---|
| 1 | 2025 confirmed cash; in-kind | ₹20.0L (20 deals); ₹2.4L (4) | Sourced | — |
| 2 | 2025 conversion rates by channel | Section 3.2 | Sourced | — |
| 3 | 2025 signing-time mix | 28 / 46 / 26% | Sourced | — |
| 4 | Collection before the festival, by signing date | 95 / 85 / 60% | Assumption | The collection KPI from February |
| 5 | 2025 cash collected | ₹16.07L | Calculated (1 × 3 × 4, deal by deal) | Cannot be tested: no payment data |
| 6 | Warm close rate | 65% / 80% (2025: 96%) | Assumption | Signed rate over the last 10 deals |
| 7 | Qualified → proposal with the 48-hour rule | 85% / 90% (2025: 54–95%) | Assumption | Weekly proposal rate |
| 8 | Renewal rates (conversation, sign) | 70%, 50% / 85%, 65% | Assumption | The 20 December checkpoint |
| 9 | Near-miss revival rates | 45%, 35% / 60%, 50% | Assumption | Revival replies |
| 10 | Extra warm and creator entries | +6, +3 / +10, +6 | Assumption | Referrer KPIs |
| 11 | Top-account close rate | 25% / 40% of proposals | Assumption | The 15 February premium checkpoint |
| 12 | Tier prices | Section 5.3 | 2025 bands plus assumption | The 31 January price test |
| 13 | Tier demand mix; associate upgrade rate | 8 / 12.5 / 50 / 29.5%; 15% / 25% | Mix calculated, upgrade assumed | Tier sell-through |
| 14 | Visitor-days per sponsor | about 93 → 30 / 37 slots (2025: 116) | Assumption | Post-festival sponsor survey |
| 15 | Stretch audience | about 2,600 visitors (+27%) | Assumption (owned by the attendee team) | Registrations by 15 March |
| 16 | Local pack funnel | 30 / 85 / 90 / 45% | Assumption | The January pilot |
| 17 | Team capacity | 6 × 16 h × 15.4 weeks ≈ 1,478 h | Assumption | Weekly owner load in the app |
| 18 | Hours per step | 0.5 h research and contact, 1.5 h per conversation, 3 h per proposal, 4 h per signed sponsor | Assumption | Task logs |
| 19 | Acquisition budget | ₹1.8L / ₹2.7L | Calculated, bottom-up | Spend entered per campaign |
| 20 | City facts | Section 4 | External research | — |

---

## 7. Prioritisation framework

### 7.1 The five strategies

Each strategy answers a specific failure seen in 2025.

| Rank | Strategy | 2025 problem | Fix, and why it adds cash | Owner |
|---|---|---|---|---|
| 1 | **Faster proposals** | 18 qualified brands never got a proposal; 7 negotiations stalled | A 48-hour proposal rule, a 14-day negotiation clock and one owner from deal to cash. More known brands reach a signature, and sooner | Meera |
| 2 | **Renew and revive** | 24 sponsors and 36 near-miss brands were never re-approached | Renewal offers backed by an impact report, then revivals in order of how far each brand got in 2025. These are the cheapest, earliest and largest signatures available | Riya |
| 3 | **Tiered pricing** | 36 brands chase 30 slots, but every deal was priced one-off | Five tiers sold on measured outcomes (samples, installs, hires), category exclusivity and a 5% early-bird. The same slots sell for more, and are paid earlier | Shubhayu |
| 4 | **Local packs** | No product for the 300+ nearby businesses | A self-serve ₹25k prepaid pack with student coupon codes. It brings cash in upfront and sits outside the 30 slots | Kabir |
| 5 | **Referral engine** | Warm intros won 8 of 9, but there were only 9 | 25 referrers with three named asks each, and a 10% fee on collected cash. It adds warm entries if renewals lag | Nisha |

Arjun handles invoicing and collection for all five.

### 7.2 How they are ranked

**Score = Value × Confidence × Timing ÷ Cost**

- **Value**: the strategy's cash contribution if it works, in ₹ lakh, taken from the model.
- **Confidence**: how much of the mechanism the 2025 data actually observed. A fix to a measured leak gets 0.9; a channel with no history gets 0.5.
- **Timing**: a penalty for cash that arrives late or ramps slowly inside the 15-week window.
- **Cost**: the cash budget plus team hours valued at ₹500 an hour, because team time is the scarcest input.

| Rank | Strategy | Value (₹L) | Confidence | Timing | Cost (₹L) | Score | +Cash, base | +Cash, stretch | Budget | Call |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Faster proposals | 4.76 | 0.9 | 1.0 | 0.25 | 17.1 | ₹3.88L | ₹5.64L | ₹10k | Double down |
| 2 | Renew and revive | 8.42 | 0.8 | 1.0 | 1.25 | 5.4 | ₹7.09L | ₹9.75L | ₹25k | Double down |
| 3 | Tiered pricing | 4.96 | 0.6 | 0.9 | 1.07 | 2.5 | ₹2.05L | ₹7.86L | ₹74k | Test, then scale |
| 4 | Local packs | 2.15 | 0.5 | 0.9 | 0.43 | 2.3 | ₹1.29L | ₹3.01L | ₹20k | Pilot |
| 5 | Referral engine | 0.78 | 0.7 | 0.8 | 0.86 | 0.5 | ₹1.21L | ₹0.34L | ₹51k | Backup |
| | **Portfolio** | | | | | | **₹15.52L** | **₹26.60L** | **₹1.8L** | |

Cost is the budget plus hours at ₹500. Local packs, for example, cost ₹20k + 45 h × ₹500 = ₹0.425L.

**Why faster proposals ranks above renewals, although renewals make more money.** Faster proposals is almost free, and it raises the output of every other channel, renewals included: every revived brand passes through the 48-hour rule. Renewals still get the most hours, because they carry the most cash.

**Why the referral engine's stretch contribution is smaller than its base.** In the stretch, renewals and revivals fill most of the slots first, so extra warm intros have little room left to sell into.

### 7.3 Overlap and attribution

Every deal has one source: the campaign recorded when its opportunity was created, which is the dataset's own rule. Credit is marginal, in execution order (faster proposals → renew and revive → referral engine → tiered pricing → local packs), so the five increments add up exactly to the total. The table above is displayed in rank order, but the increments are the same ones.

The overlap matters for decisions. The three demand levers (renewals, referrals, faster proposals) compete for the same 30–37 slots, so over-investing in demand is wasted. Pricing and local packs are the only levers that keep adding value at stretch, because they raise the price per slot or add slots. That is why the referral engine is a backup and tiered pricing ranks above it.

### 7.4 What I chose not to do

| Idea | Why it looks attractive | Why I rejected it |
|---|---|---|
| Scale cold email and LinkedIn | Unlimited volume, cheap tools | 277 touches in 2025 produced no surviving deal and absorbed most of one person's season |
| Commission-based sponsorship agency | Fast reach to big brands | Gives up an assumed 15–20% margin, agency cycles are slow, and we lose the relationships needed for renewals |
| Revenue-share or performance-only pricing | Lowers the sponsor's risk | Cash arrives after the festival, which fails the objective. Allowed only as a bonus on top of a fixed fee |
| A ₹10L+ FMCG title through Mumbai agencies | One deal equals ten associates | Cycles are longer than our window, and nothing in 2025 supports a price above ₹2L. The title is tested at ₹3–4L instead |
| More people doing outreach | More touches | The constraint is warm supply and inventory, not touches |

---

## 8. How we will know what is working

### 8.1 One early signal and a dated decision per strategy

| Strategy | Early signal | Check | Scale if | Change if | Stop if |
|---|---|---|---|---|---|
| Faster proposals | Qualified brands proposed within 48 h | Weekly | ≥85% → add a proof pack to every deal | 70–85% → lead reviews drafts daily | <70% for 2 weeks → lead takes the deals |
| Renew and revive | Renewal meetings booked, of 24 | 20 Dec | ≥18 → start revivals early | 10–17 → founder-level calls | <10 → move hours to revivals and referrals |
| Tiered pricing | First 10 proposals signed at list price | 31 Jan | ≥6 → raise the remaining tiers 10% | 4–5 → hold, keep the early-bird | ≤3 → drop premium asks, sell at the base card |
| Local packs | Packs sold, of 25 pilot businesses | 19 Jan | ≥4 → roll out to 300+ | 2–3 → new offer or area | ≤1 → hours go to strategies 1 and 2 |
| Referral engine | Qualified intros per week | 15 Jan | ≥1.5 → add 10 referrers | 0.75–1.5 → refresh the asks | <0.75 for 4 weeks → stop fees |
| The slot thesis | Qualified brands per open slot | 31 Jan | ≥1.2 → raise prices 10% | 0.9–1.2 → hold prices | <0.9 → thesis is wrong: reopen reach |
| All strategies | Share of target signed | Monthly | On the 30 / 50 / 90% curve | ≤10 points behind → bring renewals forward | >10 points behind → also referrals and revivals (until 27 Feb) |

The pace curve, 30% of target value signed by 31 January, 50% by 27 February and 90% by 19 March, follows from the 50 / 40 / 10% signing mix the collection model assumes. If we sign late, we also collect less, so pace is the guardrail for the whole season.

The team reviews the numbers every Monday for 30 minutes. One missed threshold triggers the named action. Two misses in a row stop the strategy, and its hours move to strategies 1 and 2.

### 8.2 Do the rules work? A replay on 2025

I ran the same rules on the 2025 records as they stood on each date:

| Date (2025) | What the rules would have raised |
|---|---|
| 7 Feb | Four qualified brands waiting more than 7 days for a proposal |
| 14 Feb | STOP cold email: 71 touches, 0 meetings |
| 21 Feb | First negotiation older than 14 days (₹0.9L) |
| 1 Mar | 41% of final value signed, against the 50% line (42 days out, the same point as 27 February in 2027) |

Each of these would have flagged a problem weeks before it cost money. To be fair to the reader, the thresholds were themselves set from 2025 patterns, so the replay shows that the timing works. It is not independent proof that the thresholds are right.

---

## 9. The Growth Center

### 9.1 What it is for

The brief describes the Growth Center as the command centre a team would use to run the campaign. I built it around one loop, which mirrors how a sponsorship lead actually works:

**see the numbers → spot what is off → decide → assign the work → see the numbers move.**

Every page serves one part of that loop. The dashboard, the rules, the AI analyst and the task list all read the same records through the same calculation engine. That is the design decision that matters most, because it means the chatbot can never quote a number the dashboard does not show.

### 9.2 Pages

| Page | What it shows | What you can do |
|---|---|---|
| **Summary** | The whole story on one page: 2025 results, the 2027 plan, the decisions the rules are asking for, and what is next for the team | Read it in two minutes |
| **Performance** | Funnel, goals vs actuals, pace against the plan curve, effort vs results by channel, value by source campaign, weekly outreach, and the scale/change/stop alerts | Turn any alert into a task or a logged decision |
| **Campaigns** | Every acquisition campaign with its full KPI set | Edit budget, spend, owner and status; add a new campaign |
| **Deals pipeline** | Every opportunity by stage, with days in stage and leak flags | Move a deal between stages, record a payment |
| **Targets & strategies** | 2027 targets, the five strategies with owners, KPIs and thresholds, the contribution bridge, and a what-if calculator | Change an assumption and see the target move |
| **Tasks & decisions** | Tasks with owners and due dates, team load for the next seven days against each person's 16 hours, and the decision log | Create, edit and close tasks; log SCALE / CHANGE / STOP decisions |
| **Data & settings** | Every table, the full change log, and the rule thresholds | Edit any record, add a field, change a rule threshold, reset to the original data |

The **as-of date selector** at the top changes the whole app to the state of the data on that date. Each record version carries a date, and the engine always uses the latest version on or before the selected date. This is what makes the 2025 replay possible, and it also lets a reviewer check how the numbers looked mid-season.

### 9.3 The KPIs, and why these ones

I chose each KPI because it moves a decision. Vanity counts such as total touches or impressions are shown only where they explain something.

**Headline KPIs (Performance)**

| KPI | Definition | Why it matters |
|---|---|---|
| Sponsors confirmed vs goal | Opportunities at *confirmed* on the date, against the active target version | The number the festival committee asks about |
| Value confirmed, cash vs in-kind | Sum of confirmed values, split by support type | Keeps in-kind from inflating the cash target |
| Cash likely collected | Recorded payments where present; otherwise confirmed cash × the collection rate for its signing date | The real objective. Clearly labelled as modelled until payments are recorded |
| Brands qualified vs goal | Brands whose current status is qualified | The supply of future deals |
| Open pipeline and weighted pipeline | Open value, and open value × the stage's win probability | What is still winnable |
| Coverage ratio | Weighted deals ÷ deals still needed | Below 1.2× means the pipeline cannot close the gap on its own |
| Pace | Share of goal confirmed vs the plan curve for that many days before the festival | The early warning for late signing, which costs cash |

**Campaign KPIs**

| KPI | Why it matters |
|---|---|
| Touches, replies, meetings held | Effort, and whether it gets a response |
| Meeting rate (meetings ÷ touches) | The stop signal for cold channels: below 5% after 60 touches |
| Qualification rate | Whether the channel reaches the right brands |
| Qualified → opportunity | The leak that cost 2025 the most |
| Win rate on closed deals | The scale signal: 60% or more on at least 3 closed deals |
| Proposal → signed | Whether proposals convert, and the input to the pricing review |
| Average deal, median days to confirm | Deal quality and speed |
| Cost per confirmed deal, budget used | Appear as soon as a budget and spend are entered; 2025 has no spend data |

**Pipeline and execution KPIs**

| KPI | Why it matters |
|---|---|
| Qualified with no proposal after 48 hours / 7 days | The faster-proposals rule, made visible per brand |
| Negotiations older than 14 days | Stalled deals, with their value |
| Opportunities on unqualified brands | Noise in the pipeline |
| Stage conversion: opportunity → proposal → negotiation → confirmed | Where deals fall out |
| Overdue tasks, owner hours due in 7 days vs capacity | Whether the team can actually do what the plan says |

### 9.4 Rules that turn numbers into actions

The engine checks these rules every time the data or the date changes. Each fired rule shows its evidence and a ready-made task.

| Rule | Fires when | Verdict |
|---|---|---|
| Channel stop | ≥60 outreach touches and meeting rate below 5% | STOP |
| Channel scale | ≥5 opportunities, ≥3 closed, win rate ≥60% | SCALE |
| Qualified, no proposal | A qualified brand has waited more than 7 days | CHANGE |
| Proposal due | A qualified brand has waited more than 48 hours | WATCH |
| Negotiation clock | A negotiation has been open more than 14 days | CHANGE |
| No opportunity without qualification | Open deals on brands that are not qualified | STOP |
| Pace | More than 10 points behind the plan curve | CHANGE |
| Coverage | Weighted pipeline below 1.2× the remaining goal (more than 6 weeks out: reopen warm reach; later: work every open deal) | CHANGE |
| Signed rate | Fewer than 50% of the last 10 closed deals were won | STOP, and send to the pricing review |
| Overdue tasks, owner overload | Tasks past due; more hours due than a person has | WATCH / CHANGE |
| Cash tracking | Confirmed cash exists but no payments are recorded | WATCH |

All thresholds are editable in *Data & settings*, so a reviewer can tighten a rule and see the alerts change.

### 9.5 How saving works

The original 2025 dataset is never modified. Every edit, whether a stage change, a new task, a decision or a changed threshold, is stored as a row in an append-only **change log** in Supabase. When the app loads, it rebuilds the current state as *original data + all changes, in order*.

This gives four properties I wanted:

- **Persistent.** Changes survive a refresh and are shared by everyone using the link.
- **Auditable.** The change log shows who changed what, and when.
- **Reversible.** *Reset to original data* clears the log, so the next reviewer starts clean.
- **Consistent.** Because every page and the chatbot recompute from the same state, an edit shows up everywhere at once.

Without Supabase settings, the app runs in local mode and keeps edits in the browser.

### 9.6 Architecture

```
Browser (React UI)
   │  reads seed data + change log, recomputes everything with engine.js
   │
   ├── /api/state  ──►  Supabase table gc_changes  (append-only change log)
   │
   └── /api/chat   ──►  same engine.js on the server  ──►  Gemini (planning and writing only)
```

- **Calculation engine (`engine.js`, `plan.js`).** Plain JavaScript functions with no framework. The same file runs in the browser for the dashboard and on the server for the chatbot.
- **UI.** React, bundled with esbuild into a single `app.js`. The charts are hand-drawn SVG, so no chart library is involved.
- **API.** Two Vercel serverless functions: `state` for loading and saving changes, and `chat` for the AI analyst.
- **Database.** One Supabase table with row-level security switched on. Only the server, holding the service-role key, can read or write it. The key lives in Vercel's environment variables and never in the repository or the browser.

---

## 10. The AI analyst

### 10.1 What it had to do

The brief is clear that a decorative chatbot will not do. The analyst has to:

- answer from the current data, not general knowledge;
- diagnose problems;
- recommend actions and turn them into tasks, with confirmation;
- handle follow-up questions;
- say when the data cannot answer.

It will also be tested on unfamiliar questions and on data that has been changed.

### 10.2 Why I did not use a free-form tool loop

My first version let the model call tools in a loop. With the free Gemini tier it often failed in three ways: it picked the wrong tool, it invented field names, or it ran out of time after many round trips. Worse, it sometimes wrote a number that was close to, but not exactly, what the data said. For a tool that people use to decide where money goes, that is the failure that matters most.

So I split the work between the model and the code, and let each do what it is reliable at:

| Step | Who does it | What happens |
|---|---|---|
| 1. Plan | Gemini, one call, JSON output | Reads the question and the conversation so far, and picks 0–4 data requests from a fixed catalogue of 15 (overview, campaigns, funnel, bottlenecks, alerts, trend, compare two dates, one deal, filtered records, plan, what-if, sensitivity, tasks, exact arithmetic, data dictionary) |
| 2. Execute | Code | Runs every request through the same engine as the dashboard, in milliseconds, on the live records and the selected date |
| 3. Write | Gemini, one call, JSON output | Writes the answer, any proposed actions, a confidence level, and what the data cannot tell |
| 4. Verify | Code | Checks every ₹ amount and percentage in the answer against the evidence. If a figure is not in the evidence, the answer goes back for one repair; if it is still wrong, the figure is flagged |

Each question takes exactly two model calls (three with a repair), so response times are predictable. A snapshot of the key numbers is attached to every question, which means simple questions need no extra data requests at all. If Gemini is unavailable, the server tries other models in turn (`gemini-3.8-flash` → `gemini-flash-latest` → `gemini-3.5-flash-lite` → `gemini-2.5-flash`). If all of them fail, it returns a plain summary built from the data, so the user is never left with an empty reply.

### 10.3 Guardrails

- **Numbers come from code.** Ratios, shares, differences and averages are computed with an exact arithmetic request, never by the model.
- **Evidence and assumptions are kept apart.** 2025 figures are labelled as data, and 2027 figures as plan assumptions. The answer says which is which.
- **Actions wait for a person.** The analyst can propose four kinds of action: create a task, update a task, log a decision, or update a deal. Each appears as a card with *Confirm* and *Dismiss*, and nothing is saved until someone presses Confirm. Once saved, the action shows up on the relevant page like any other edit.
- **Dates are understood.** "1 March" means 1 March 2025 in the data. "Due Friday" is resolved against a real 14-day calendar.
- **Gaps are named.** A data dictionary lists what the dataset cannot answer, such as loss reasons, 2025 payments, sponsor spend, tiers, and sponsorship's effect on attendance. When a question depends on one of these, the analyst says so and offers the closest thing the data does support.

### 10.4 Examples (original data, 11 April 2025)

| Question | What a good answer contains |
|---|---|
| How many partnerships are confirmed and what are they worth? | 24 of 28; ₹22.40L, of which ₹20.00L is cash in 20 deals and ₹2.40L in-kind in 4 |
| Why did we miss the goal? | Cold channels: 0 wins from 321 touches. 18 qualified brands never got an opportunity. 7 negotiations stalled more than 14 days (₹6.30L). Late signing |
| Where did we stand on 1 March? | 10 confirmed (₹9.15L) against the launch goal of 20; 40 qualified |
| If warm close is only 55%, what happens to the base target? | About ₹26.30L (−₹0.87L). Inventory still binds, so the loss is small |
| How much cash did we actually collect in 2025? | The data has no payment records. The only figure is a modelled estimate of about ₹16.07L |
| Which campaign closed the most? → And its win rate? → Create a task to scale it, owner Nisha, due Friday | A follow-up chain that ends with a task card waiting for confirmation |

---

## 11. Data sources and how the data was prepared

### Sources

| Source | Used for | Type |
|---|---|---|
| CampusFest 2025 Sponsor Dataset (supplied, fictional): event, targets, 180 brands, 270 contacts, 6 campaigns, 953 interaction rows, 434 qualification rows, 58 opportunities, 230 opportunity-history rows, 3 activations | Everything about 2025, and the data the app runs on | Sourced |
| CampusFest 2025 Attendee Dataset (supplied, fictional) | Visitors and visitor-days, which set the slot limit | Sourced |
| RISA Labs Growth APM Assignment brief | Requirements | Supplied |
| Tracxn FY2025-26 city funding, via a Masai School summary; DPIIT startup counts via PIB (31 Mar 2026) | City choice | External research |
| Inc42, D2C 3.0 Report 2026 (13 May 2026) | City choice: D2C funding and deals by city | External research |
| AISHE 2021-22, via Careers360 / PTI (26 Jan 2024): Bengaluru Urban has 1,106 colleges | City choice | External research |

### Preparation

The workbook is read by `dev/tools/build_seed.py` and turned into `seed.js`. The original file is never changed.

- **Deduplication by stable ID.** Repeated rows were removed: 3 interactions, 1 qualification row and 2 opportunity-history rows.
- **History kept as versions.** Qualification and opportunity history stay as dated versions rather than being collapsed. The as-of selector then picks the latest version on or before any date.
- **Channel groups added.** Each campaign is tagged cold, warm or inbound, following the dataset's own descriptions.
- **New tables for things 2025 did not record:** payments, tasks, decisions, budgets and spend, the 2027 strategies, and the team. All of these start empty or as clearly labelled plan data.
- **Team.** The six-person team is a planning assumption. Four names (Riya, Kabir, Meera, Nisha) are the owners recorded in the 2025 data. Arjun (collections) and I are added for 2027.

---

## 12. Tools used, and what was reused, modified and verified

| Tool | Plan | What I used it for |
|---|---|---|
| Vercel | Hobby (free) | Hosting the app and the two serverless functions |
| Supabase | Free | The change-log table that makes edits persistent |
| Google AI Studio (Gemini API) | Free tier | Planning and writing steps of the AI analyst |
| GitHub | Free | Source and deployment trigger |
| React 19, react-icons (Lucide set), esbuild | Open source | UI, icons and bundling |
| Python with pandas | Open source | Reading the workbook and building the seed data |
| pptxgenjs, LibreOffice | Open source | Building and checking the slide deck |
| Claude (Anthropic) | claude.ai | A pair-programmer and editor while building the product and the deck |

**Reused.** Open-source libraries only, as listed above. There are no templates, and the charts are written from scratch in SVG.

**Modified.** Nothing external was modified. The dataset was cleaned into a copy, as described in section 11.

**Verified.**

- The 2025 figures, the plan outputs and the what-if results in the deck and in this README come from the same engine the app uses. `groundtruth.mjs` prints the 2025 figures and the what-ifs.
- I cross-checked the headline 2025 numbers by hand against the raw workbook: confirmed count, value split, channel totals and stale negotiations.
- Every external fact in section 4 links back to a named source with a date.

---

## 13. Setup

### Deploy your own copy (about 25 minutes, all free tiers)

1. **Supabase.** Create a project. Open *SQL Editor* → paste `supabase.sql` → *Run*. Then copy the **Project URL** and the **service_role** key from *Project Settings → API*.
2. **Gemini.** In Google AI Studio, choose *Get API key* → *Create API key*.
3. **GitHub.** Create a repository and upload the files in this repository to its root.
4. **Vercel.** *Add New → Project* → import the repository. Use framework preset *Other* and leave the build command empty, because the UI bundle is already built. Then add the environment variables:

   | Variable | Value |
   |---|---|
   | `GEMINI_API_KEY` | Your AI Studio key |
   | `SUPABASE_URL` | The Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | The service_role key. Keep it only here, never in the repository |
   | `GEMINI_MODEL` (optional) | Defaults to `gemini-3.8-flash`, with automatic fallbacks |

5. **Deploy and smoke-test.** The sidebar should say *Synced to Supabase*. Then run the five-minute tour in section 2.

If the change log returns a 403 error, grant the server role access in the Supabase SQL editor:

```sql
grant usage on schema public to service_role;
grant select, insert, update, delete on public.gc_changes to service_role;
grant usage, select on sequence public.gc_changes_id_seq to service_role;
```

### Run locally

Use Node 18 or later. From the repository root:

```bash
GEMINI_API_KEY=... node dev/tools/dev-server.mjs    # then open http://localhost:3000
```

Without the Supabase variables the app runs in local mode and keeps edits in the browser.

To change the UI, edit the React components in `dev/src`, then rebuild the bundle:

```bash
cd dev && npm install && npm run build    # writes ../app.js
```

`dev/lib` holds the working copies of `engine.js`, `plan.js`, `tools.js`, `gemini.js` and `store.js`. After changing one, copy it to the repository root, which is what the deployed functions import.

---

## 14. Testing

Run all of them with `cd dev && npm test`.

| Test | What it checks |
|---|---|
| `dev/test/engine.test.js` | KPIs, funnel and alerts on several 2025 dates, including the replay dates in section 8.2 |
| `dev/test/tools.test.js` | Every data request the analyst can make, including a deliberately wrong field name, which must return a clear error |
| `dev/test/analyst.test.mjs` | The full analyst pipeline with a mocked model. It covers: a what-if with arithmetic; a wrong figure that must be caught and repaired; a model failure that must fall back to a data summary; an action proposal; and messy inputs with field aliases and an unknown request type |
| `dev/test/groundtruth.mjs` | Prints the expected answers for the test bank, straight from the engine |
| `CHATBOT_TESTS.md` | About 30 questions with expected answers: lookups, calculations, diagnosis, actions, changed data, questions the data cannot answer, what-ifs and follow-ups |

I also tested the live deployment by hand with the questions in `CHATBOT_TESTS.md`, before and after editing data, on the free-tier model that the deployment actually falls back to.

---

## 15. Known limitations

I would rather a reviewer read these here than find them.

**About the strategy**

- **The data is synthetic and unusually clean.** A 96% warm close rate, a uniform 10-day cycle and zero discounting are not what a real festival sees. I cut the rates, but the 2027 model still inherits the dataset's structure.
- **Cash collected in 2025 is modelled, not observed.** There is no payment table, so the ₹16.07L baseline depends on my collection assumption.
- **2025 relationships will be two years cold.** No 2026 data exists. Renewal and revival rates are my estimates, and the 20 December checkpoint exists to correct them fast.
- **The slot limit is an assumption.** About 93 visitor-days per sponsor is a judgement, not a measurement, and the stretch depends on the attendee team growing the audience.
- **The replay is not independent proof.** The thresholds were set from the same 2025 data they are replayed on.
- **Small samples.** Several early signals rest on 10 proposals or 25 businesses. They are directional and are treated that way.
- **Four of the five strategies improve how we sell, not what we sell.** That reflects what the data says went wrong. Tiered pricing and local packs are the two that change the product itself.

**About the product**

- **No login.** Anyone with the link can edit the shared data. That is fine for a review, but a real team would need accounts and roles. The reset button and the change log limit the damage.
- **One shared state.** All users see and edit the same data. There are no personal drafts or scenarios.
- **The AI analyst depends on a free API tier.** Under rate limits it falls back to a lighter model. Answers stay grounded, but they get shorter and plainer. If every model fails, the user gets a data summary instead of an analysis.
- **The figure check covers ₹ amounts and percentages, not every count.** A wrong count in prose could still get through, although counts come straight from the evidence in practice.
- **Plan numbers in the app are as good as the assumptions behind them.** The what-if calculator makes that visible, but it cannot fix it.
- **The whole dataset ships to the browser.** That is fine at this size (about 1 MB), but a larger dataset would need server-side queries.

---

## 16. What I would add next

In rough order of value to the team:

1. **Payments from the source.** Pull invoice and payment status from the payment gateway or accounting tool, so cash collected becomes observed rather than modelled. It is the one number the whole plan is judged on.
2. **Accounts and roles.** Owners edit their own deals and tasks, and the lead approves decisions.
3. **Alerts where the team already works.** Post a fired rule to Slack, WhatsApp or email with a one-click *create task*, so the dashboard does not have to be opened to be useful.
4. **Loss reasons and a price log.** Two required fields on every lost deal and every signed deal (reason, signed price vs list). They would turn finding 3 and the price test from hypotheses into measurements.
5. **Link to the attendee side.** The stretch depends on a bigger audience, so a shared view of registrations against the 3,500 visitor-day target would show early whether the stretch is still alive.
6. **Ranges instead of single numbers.** Run the plan model many times over the assumption ranges and show the target as a band, with the probability of hitting the base.
7. **Experiment tracking per strategy.** For example, the A/B split of renewal offers, with the result recorded next to the decision it informed.
8. **CRM and inbox sync.** Log touches and replies automatically instead of by hand, so the funnel stays current without extra work.

---

## 17. Repository layout

The repository is kept flat so Vercel can serve it without a build step.

| File | What it is |
|---|---|
| `index.html`, `app.js`, `app.css` | The UI: a pre-built React bundle and its styles |
| `engine.js` | The calculation engine: state rebuild, KPIs, funnel, bottlenecks, alerts, pace and collection |
| `plan.js` | The 2027 plan: targets, strategies, thresholds, the plan model and the bridge |
| `tools.js` | The data requests the analyst can make, the data dictionary and the context snapshot |
| `gemini.js` | The AI analyst pipeline: plan → execute → write → verify, with model fallbacks |
| `store.js` | Reading and writing the change log in Supabase |
| `seed.js` | The cleaned 2025 dataset plus the plan layer |
| `api/state.js`, `api/chat.js` | The two serverless functions |
| `supabase.sql` | The one table the app needs |
| `vercel.json` | Function settings |
| `CHATBOT_TESTS.md` | The analyst test bank with expected answers |
| `dev/src` | UI source (React components) |
| `dev/lib` | Working copies of the engine and analyst files, used by the build and the tests |
| `dev/tools` | `build.mjs` (bundles the UI), `build_seed.py` (builds `seed.js` from the workbook), `dev-server.mjs` (local server) |
| `dev/test` | Tests and the ground-truth script |
