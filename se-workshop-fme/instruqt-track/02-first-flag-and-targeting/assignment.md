---
slug: first-flag-and-targeting
id: bjltmx5fygo1
type: challenge
title: "\U0001F3AF Lab 1: Ship Dark, Target & Restyle Live"
teaser: Create quicksend_redesign, target individual users, and restyle QuickSend
  with dynamic config — zero redeploy
tabs:
- id: nzymbapxjjd5
  title: Harness
  type: browser
  hostname: harness
- id: azyckrxqn6au
  title: QuickSend
  type: service
  hostname: sandbox
  path: /
  port: 30080
- id: s9wvk3chauf9
  title: Live Results
  type: service
  hostname: sandbox
  path: /results
  port: 30080
- id: 2ynnjyijzlzt
  title: Lab Credentials
  type: service
  hostname: sandbox
  path: /credential_tab.html
  port: 8000
- id: puhvb5wzc8ex
  title: Harness (new window)
  type: website
  url: https://app.harness.io/ng/account/UL037itkT6SA3IDdIIXWcQ/main-dashboard
  new_window: true
difficulty: basic
timelimit: 1200
enhanced_loading: null
---

<style type="text/css" rel="stylesheet">
hr.cyan { background-color: cyan; color: cyan; height: 2px; margin-bottom: -10px; }
h2.cyan { color: cyan; }
</style><h2 class="cyan">Lab 1: Ship Dark, Target & Restyle Live</h2>
<hr class="cyan">
<br>

QuickSend is running in production, serving **Classic** to everyone. Now you'll create the `quicksend_redesign` feature flag, turn on the new **QuickSend** experience for **just your own user ID and QA** while everyone else stays on Classic, and restyle the live UI using **Dynamic Configuration** — all without touching code or redeploying.

Create the feature flag
===

1) In the **Harness** tab, open the module switcher (grid icon, top left) and select **Feature Management & Experimentation**
2) In the left navigation, click **Feature flags**, then click **Create feature flag**
3) Fill in:
   - **Name:** `quicksend_redesign`
   - **Traffic type:** `user`
   - **Description:** `Classic transfer form (off) vs QuickSend one-tap redesign (on)`
4) Click **Create**

Initialize the Production rollout (ship dark)
===

1) On `quicksend_redesign`, make sure the environment dropdown is set to **`[[ Instruqt-Var key="FME_ENV_NAME" hostname="sandbox" ]]`**
2) Click **Initiate environment** (or **Set up treatments & targeting**):
   - Keep the two treatments **`on`** and **`off`**
   - Set **Default treatment** (served when killed) to **`off`**
   - Under **Default rule** (at the bottom), set **serve `off`** (or `100% off` / `0% on`) so the feature stays dark for regular users
3) Click **Save changes** → **Confirm**

Target QA and yourself
===

1) Open the [button label="QuickSend" variant="success"](tab-1) tab and copy your **`user id`** from the bottom footer (for example `u-4a8c19`)
2) Back in **Harness** on `quicksend_redesign` (`[[ Instruqt-Var key="FME_ENV_NAME" hostname="sandbox" ]]`), find **Target individuals** (under **Targeting rules**):
   - For treatment **`on`**, add these keys:
     - `qa-alice`
     - `qa-bob`
     - Your own `u-...` user id from the QuickSend tab
3) Click **Save changes** → **Confirm**
4) Switch to the [button label="QuickSend" variant="success"](tab-1) tab and wait up to 5 seconds:
   - Your screen reloads automatically into **QuickSend** (avatar circles + `$5 / $10 / $20 / $50` chips) with a banner: *"Your screen just changed: the flag was flipped in Harness."*
   - Meanwhile, any untargeted user (try clicking the random user link on [button label="Live Results" variant="success"](tab-2)) still gets **Classic**!

> [!NOTE]
> **How did that arrive in seconds with no network call per user?**
> QuickSend runs the server-side FME SDK (`@splitsoftware/splitio`). Harness streams rule updates to the SDK over a persistent connection, and every user request evaluates against local memory in microseconds.

Restyle QuickSend live with Dynamic Configuration
===

Feature flags aren't limited to booleans. You can attach JSON **Dynamic Configuration** to a treatment to tune copy, colors, limits, or timeouts without a deploy.

1) On `quicksend_redesign` (`[[ Instruqt-Var key="FME_ENV_NAME" hostname="sandbox" ]]`), scroll to **Dynamic configuration** (under **Treatments**)
2) For treatment **`on`**, select **JSON** (or key-value JSON) and paste:

```json
{"accent":"#e8476a","cta":"Pay now"}
```

3) Click **Save changes** → **Confirm**
4) Watch the [button label="QuickSend" variant="success"](tab-1) tab (pick a person and an amount if you haven't yet):
   - Within ~4 seconds, the accent color switches from blue (`#00ADE4`) to coral pink (`#e8476a`) and the button text updates to **`Pay now $20 to Alex`** — *without even reloading the page or losing an in-progress selection!*

Click **Check** when `qa-alice` is targeted to `on` and your dynamic config is live.
