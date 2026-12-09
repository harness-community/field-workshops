---
slug: experimentation
id: wbgtszztmajm
type: challenge
title: "\U0001F4CA Lab 3: Evidence Over Opinions (Metrics & Experimentation)"
teaser: Create the key conversion metric, configure a statistical A/B experiment,
  and summarize impact with AI
tabs:
- id: aj7qvyyxufst
  title: Harness
  type: browser
  hostname: harness
- id: 0s7s5ehfiafi
  title: Live Results
  type: service
  hostname: sandbox
  path: /results
  port: 30080
- id: znabo3m2hqa2
  title: QuickSend
  type: service
  hostname: sandbox
  path: /
  port: 30080
- id: 1vyua8k42g3a
  title: Lab Credentials
  type: service
  hostname: sandbox
  path: /credential_tab.html
  port: 8000
- id: 7rulx9gu6eps
  title: Harness (new window)
  type: website
  url: https://app.harness.io/ng/account/UL037itkT6SA3IDdIIXWcQ/main-dashboard
  new_window: true
difficulty: intermediate
timelimit: 1500
enhanced_loading: null
---

<style type="text/css" rel="stylesheet">
hr.cyan { background-color: cyan; color: cyan; height: 2px; margin-bottom: -10px; }
h2.cyan { color: cyan; }
</style><h2 class="cyan">Lab 3: Evidence Over Opinions</h2>
<hr class="cyan">
<br>

Without experimentation, feature rollouts are judged by anecdotes — a VP who likes the new colors or one vocal user ticket. While this lab opened, **900 synthetic users** visited QuickSend across your 50/50 split (FME needs at least 355 users in each treatment before it shows results), reporting impressions and telemetry events to Harness FME:

| Event sent by QuickSend | What it records |
|---|---|
| `transfer_sent` | Fired once per user when their transfer succeeds; its numeric value is elapsed seconds |
| `send_latency_ms` | Server-side processing latency in milliseconds |
| `app_error` | Fired when a transfer fails with HTTP 500 |

> [!IMPORTANT]
> **Leave `quicksend_redesign` untouched during this lab!** Every edit to a feature flag (changing targets, config, percentages, or killing it) starts a new **flag version**, and FME counts experiment metrics per flag version from zero.

Create the key conversion metric (`transfer_completion`)
===

Three guardrail metrics are already set up in your project (`time_to_send`, `transfer_failures`, and `send_latency`). You'll create the primary conversion metric yourself.

1) In **Harness** (**Feature Management & Experimentation**), click **Metrics** in the left navigation
2) Notice the three existing metrics. Open **`transfer_failures`**: its **Category** (on the metric's settings page) is **Guardrail metrics**, as are `time_to_send` and `send_latency`. The category, not a tag, makes them guardrails, so the list's **Tags** column says *No tags*. A guardrail shows up on every experiment in the project, so a win on conversion can never hide a spike in errors, latency or time to send
3) Click **Create metric** and fill in:
   - **Name:** `transfer_completion`
   - **Description:** `Percent of users who completed a transfer`
   - **Select desired impact:** **Increase** (higher is better)
   - **Select traffic type:** `user`
   - **Measure as:** **Percent of unique users** (the share of users who sent the event at least once)
   - **Event:** `transfer_sent`
4) Click **Create** (or **Save**)

Create the `QuickSend_Redesign` experiment
===

1) In the left navigation, click **Experiments**, then click **Create experiment**
2) Configure the experiment:
   - **Name:** `QuickSend_Redesign`
   - **Hypothesis:** `QuickSend gets more users to complete a transfer, faster, without increasing failed transfers.`
   - **Feature flag (Parent):** `quicksend_redesign`
   - **Environment:** `[[ Instruqt-Var key="FME_ENV_NAME" hostname="sandbox" ]]`
   - **Baseline treatment:** `off`
   - **Comparison treatment:** `on`
   - **Key metric:** `transfer_completion`
3) Save / create the experiment

> [!NOTE]
> There's no guardrail picker on the experiment. `time_to_send`, `transfer_failures` and `send_latency` are guardrails because their **Category** is **Guardrail metrics** (set in each metric's settings), so FME adds them to every experiment in the project.

Recalculate and use AI Summarize
===

1) Open your **`QuickSend_Redesign`** experiment results page
2) Click **Recalculate** (or **Recalculate all metrics**) so FME processes the 900 users immediately rather than waiting for its hourly schedule
3) Inspect the metric cards once recalculation completes (usually 1–2 minutes):
   - Compare **`transfer_completion`** and **`time_to_send`** impact and confidence intervals between `on` (QuickSend) and `off` (Classic)
   - Confirm the **`transfer_failures`** and **`send_latency`** guardrails show no degradation
4) Click **Summarize** (**AI Summarize**) on the experiment (or drill into a metric tile and click **Summarize**) to let FME's **Release Agent** generate a plain-English readout for stakeholders

Click **Check** once `transfer_completion` and your `QuickSend_Redesign` experiment are created.
