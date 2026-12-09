---
slug: rollout-and-kill-switch
id: ir7syjjy8kw9
type: challenge
title: "\U0001F6A6 Lab 2: Gradual Rollout & The Kill Switch"
teaser: Roll out QuickSend 50/50, watch live traffic across both arms, and test the
  2 a.m. kill switch
tabs:
- id: 8wupixvqbvxc
  title: Harness
  type: browser
  hostname: harness
- id: ctc4y2vnqw0i
  title: QuickSend
  type: service
  hostname: sandbox
  path: /
  port: 30080
- id: woneuzugxgpy
  title: Live Results
  type: service
  hostname: sandbox
  path: /results
  port: 30080
- id: k52hhp5zbpzz
  title: Lab Credentials
  type: service
  hostname: sandbox
  path: /credential_tab.html
  port: 8000
- id: 3jlhuscpvtql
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
</style><h2 class="cyan">Lab 2: Gradual Rollout & The Kill Switch</h2>
<hr class="cyan">
<br>

QA signed off on QuickSend. Now it's time to expose real traffic using a **percentage split** — and rehearse your emergency **Kill Switch** before you rely on it at 2 a.m.

Roll out to 50% of users
===

1) In **Harness**, open **Feature flags** → **`quicksend_redesign`** in **`[[ Instruqt-Var key="FME_ENV_NAME" hostname="sandbox" ]]`**
2) Scroll down to **Default rule**:
   - Change **serve** to **percentage**
   - Set **`50`%** **`on`** and **`50`%** **`off`**
3) Click **Save changes** → **Confirm**

> [!NOTE]
> **Sticky bucketing:** FME hashes `(user_key, flag_seed)` into a fixed bucket `0..99`. If you later ramp from 50% to 80%, everyone already on `on` stays on `on` — nobody flip-flops between designs on page refresh.

Watch both arms fill up live
===

1) Open the [button label="Live Results" variant="success"](tab-2) tab
2) In the **Test Bench** panel on the right, click **▶ Simulate 50 Users**
3) Watch the **Classic (`off`)** and **QuickSend (`on`)** boards update live:
   - Each circle is a synthetic user opening the app; filled circles completed the transfer
   - Compare both **completion rate** and **median time to send** between the four-field Classic form and one-tap QuickSend

Pull the 2 a.m. Kill Switch — then Restore
===

Suppose an alert fires in production. You shouldn't have to wait 15 minutes for a rollback build or edit targeting rules by hand.

1) On `quicksend_redesign` (`[[ Instruqt-Var key="FME_ENV_NAME" hostname="sandbox" ]]`), click **Kill** (top right) and confirm
2) Immediately switch to the [button label="QuickSend" variant="success"](tab-1) tab:
   - Within ~4 seconds, your screen drops back to **Classic** — *even though your user ID and `qa-alice` are in Individual Targets!* A kill overrides every rule and serves the default treatment (`off`) to 100% of traffic
3) Now return to **Harness** and click **Restore** (top right) and confirm so your **50/50 split** is active again for the Experimentation lab

> [!IMPORTANT]
> Make sure the flag is **Restored** (not killed) and set to **50% `on` / 50% `off`** before clicking **Check** — Lab 3 will immediately run an A/B experiment on this rollout!

Click **Check** when your 50/50 rollout is restored and Live Results has recorded traffic on both arms.
