---
slug: bonus
id: rwlujgjt5klh
type: challenge
title: "\U0001F381 Bonus: Keep Going"
teaser: Chat with Release Agent, inspect the audit trail, and explore progressive
  rollouts and approvals
tabs:
- id: y41nofqdb8lk
  title: Harness
  type: browser
  hostname: harness
- id: cbtyiikluxuf
  title: QuickSend
  type: service
  hostname: sandbox
  path: /
  port: 30080
- id: kiyglp6fiqnh
  title: Live Results
  type: service
  hostname: sandbox
  path: /results
  port: 30080
- id: giqeqfjhkgop
  title: Lab Credentials
  type: service
  hostname: sandbox
  path: /credential_tab.html
  port: 8000
- id: w2jkdnyyie3e
  title: Harness (new window)
  type: website
  url: https://app.harness.io/ng/account/UL037itkT6SA3IDdIIXWcQ/main-dashboard
  new_window: true
difficulty: basic
timelimit: 900
enhanced_loading: null
---

<style type="text/css" rel="stylesheet">
hr.cyan { background-color: cyan; color: cyan; height: 2px; margin-bottom: -10px; }
h2.cyan { color: cyan; }
</style><h2 class="cyan">Bonus: Keep Going</h2>
<hr class="cyan">
<br>

You shipped dark behind a feature flag, targeted individual users, restyled a live app with dynamic config, ran a statistical experiment with guardrails, and had Harness AI wire an automated Metric Check kill switch that caught a broken release with zero human intervention.

The sandbox is yours until the timer runs out. Here are a few more FME capabilities to explore:

Ask Release Agent
===

In the **Feature Management & Experimentation** left navigation, click **Ask Release Agent** and try:

```
How should we structure progressive rollout stages (1% -> 10% -> 50% -> 100%) with guardrail metrics for a payment flow?
```

```
What is the difference between Individual Targets, Standard Segments, and Rule-Based Segments in Harness FME?
```

Inspect the Audit Trail (Flag & Platform)
===

1) Open **Feature flags** → **`quicksend_redesign`** → **Audit logs** (or **Live tail**):
   - Every version change from today is recorded: your targeting edit, dynamic config, 50/50 split, manual kill/restore, and the pipeline's automated kill!
2) Open **Account Settings** → **Security and Governance** → **Audit Trail** to see platform-wide pipeline and AI edits side by side with flag changes

Design a Multi-Step Progressive Rollout Pipeline
===

In **Pipelines** → **`quicksend-release-gate`**, open **Ask AI** and ask:

```
Explain what the latest run of quicksend_release_gate did, why metric_check ended as IgnoreFailed, and how kill_flag protected users.
```

Then try extending the pipeline:

```
How would I expand quicksend_release_gate into a progressive 10% -> 50% -> 100% rollout with an FmeMetricCheck gate after both the 10% and 50% steps?
```

Explore Environment Change Approvals
===

In regulated environments, production flag edits require peer review or a pipeline:

1) Go to **FME Settings** → **Projects** → click **View** on your project
2) On **`[[ Instruqt-Var key="FME_ENV_NAME" hostname="sandbox" ]]`**, click **Edit** and inspect **Change permissions**:
   - **Require approvals for changes** (peer review right in FME)
   - **Restrict approval to pipeline** (pipeline-gated flag changes!)

Click **Check** when you're ready to wrap up the workshop. Thanks for building with Harness!
