---
slug: automated-release-gate
id: a8dfnggxilxd
type: challenge
title: "\U0001F916 Lab 4: Automated Release Gate with Harness AI"
teaser: Use Harness AI to add an FME Metric Check and automatic Kill Switch to your
  pipeline, then watch it catch a faulty release
tabs:
- id: mr9no3kcbipx
  title: Harness
  type: browser
  hostname: harness
- id: pbu1xixxgp6n
  title: QuickSend
  type: service
  hostname: sandbox
  path: /
  port: 30080
- id: yczcwcvab3xw
  title: Live Results
  type: service
  hostname: sandbox
  path: /results
  port: 30080
- id: yycxxn4g6wgw
  title: Lab Credentials
  type: service
  hostname: sandbox
  path: /credential_tab.html
  port: 8000
- id: fzebpgimebmx
  title: Harness (new window)
  type: website
  url: https://app.harness.io/ng/account/UL037itkT6SA3IDdIIXWcQ/main-dashboard
  new_window: true
difficulty: intermediate
timelimit: 1800
enhanced_loading: null
---

<style type="text/css" rel="stylesheet">
hr.cyan { background-color: cyan; color: cyan; height: 2px; margin-bottom: -10px; }
h2.cyan { color: cyan; }
</style><h2 class="cyan">Lab 4: Automated Release Gate with Harness AI</h2>
<hr class="cyan">
<br>

Nobody wants to stare at an experimentation dashboard at midnight waiting to see if a rollout spikes errors. Because FME lives natively inside the Harness platform, **your release pipeline can evaluate FME metrics and pull the kill switch automatically.**

While this lab started, a faulty build of QuickSend (`ON_ERROR_RATE=0.5`) was deployed to your cluster: **half of all transfers on the `on` treatment now fail with HTTP 500** and report `app_error` to FME.

Inspect the pre-installed starter pipeline
===

1) In **Harness**, open **Pipelines** (either in **FME → Pipelines** or **Continuous Delivery → Pipelines**) and click **`quicksend-release-gate`**
2) Notice the three stages already set up for you:
   - **`feature rollout`:** Restores `quicksend_redesign` if killed, pins `qa-alice` and `qa-bob` to `on`, and sets the **50/50** split
   - **`traffic`:** Sends 250 synthetic users against QuickSend so FME collects fresh impressions and events
   - **`feature check`:** Currently only has a 3-minute **`let events land`** wait step — **there's no metric gate or kill switch yet!**

Ask Harness AI to wire the Metric Check and Kill Switch
===

1) With **`quicksend-release-gate`** open in Pipeline Studio, click **Ask AI** (bottom right) and start a **new chat**
2) Copy and send this prompt:

```
In the quicksend_release_gate pipeline, inside the feature_check Custom stage right after the let_events_land Wait step, add two steps:

1. An FmeMetricCheck step named "metric check" (identifier metric_check, timeout 15m) for flagName quicksend_redesign and environment <+pipeline.variables.fme_environment>, with lookbackWindow 25m, metrics list containing ref transfer_failures, and Jexl failureCriteria condition:
<+metric("transfer_failures").treatment("on").mean> > 0.02
Set its failureStrategies on AllErrors to Ignore so the pipeline can proceed to the kill step when the metric check fails.

2. An FmeFlagKill step named "kill flag" (identifier kill_flag, timeout 2m) for flagName quicksend_redesign and environment <+pipeline.variables.fme_environment>. Give it a conditional execution (when) with stageStatus All and condition:
<+pipeline.stages.feature_check.spec.execution.steps.metric_check.status> == "IGNORE_FAILED"
```

3) Review the proposed changes, click **Accept**, and click **Save** at the top right

<!-- yaml-backup:start -->
<details>
<summary>Agent stuck? Use the backup pipeline YAML</summary>

If the agent can't get the FME steps right after a couple of tries, open **Pipelines** → **quicksend-release-gate**, switch from **Visual** to **YAML** at the top, click **Edit YAML** if it's read-only, replace everything with the YAML below, and click **Save**. Then click **Run**.

```yaml
pipeline:
  name: quicksend-release-gate
  identifier: quicksend_release_gate
  orgIdentifier: [[ Instruqt-Var key="HARNESS_ORG_ID" hostname="sandbox" ]]
  projectIdentifier: [[ Instruqt-Var key="HARNESS_PRJ_ID" hostname="sandbox" ]]
  description: Roll out quicksend_redesign 50/50, exercise it with synthetic users, and kill the flag if an FME Metric Check finds failed transfers on QuickSend.
  delegateSelectors:
    - [[ Instruqt-Var key="DELEGATE" hostname="sandbox" ]]
  variables:
    - name: fme_environment
      type: String
      description: Production FME environment ID for your project.
      value: [[ Instruqt-Var key="FME_ENV_ID" hostname="sandbox" ]]
    - name: synthetic_users
      type: String
      description: How many synthetic users the traffic stage sends.
      value: "250"
    - name: quicksend_url
      type: String
      description: In-cluster URL of the QuickSend service.
      value: http://quicksend.[[ Instruqt-Var key="HARNESS_PRJ_ID" hostname="sandbox" ]].svc.cluster.local:8080
  stages:
    - stage:
        name: feature rollout
        identifier: feature_rollout
        description: Restores quicksend_redesign if a previous run killed it, puts the QA users on "on", and sets the 50/50 split.
        type: Custom
        spec:
          execution:
            steps:
              - step:
                  type: FmeFlagRestore
                  name: restore flag
                  identifier: restore_flag
                  timeout: 2m
                  spec:
                    flagName: quicksend_redesign
                    environment: <+pipeline.variables.fme_environment>
                  failureStrategies:
                    - onFailure:
                        errors:
                          - AllErrors
                        action:
                          type: Ignore
              - step:
                  type: FmeFlagSetIndividualTargets
                  name: QA users on
                  identifier: qa_users_on
                  timeout: 2m
                  spec:
                    flagName: quicksend_redesign
                    environment: <+pipeline.variables.fme_environment>
                    treatments:
                      - treatment: "on"
                        keys:
                          - qa-alice
                          - qa-bob
                        segments: []
              - step:
                  type: FmeFlagDefaultAllocation
                  name: 50-50 split
                  identifier: split_50_50
                  timeout: 2m
                  spec:
                    flagName: quicksend_redesign
                    environment: <+pipeline.variables.fme_environment>
                    allocation:
                      - treatment: "on"
                        amount: 50
                      - treatment: "off"
                        amount: 50
        tags: {}
    - stage:
        name: traffic
        identifier: traffic
        description: Drive synthetic users against QuickSend so FME receives impressions and events.
        type: Custom
        spec:
          execution:
            steps:
              - step:
                  type: ShellScript
                  name: synthetic users
                  identifier: synthetic_users
                  timeout: 5m
                  spec:
                    shell: Bash
                    onDelegate: true
                    delegateSelectors:
                      - [[ Instruqt-Var key="DELEGATE" hostname="sandbox" ]]
                    source:
                      type: Inline
                      spec:
                        script: |-
                          set -euo pipefail
                          echo "Waiting 15s for QuickSend SDK to receive the new flag version..."
                          sleep 15
                          curl -fsS "<+pipeline.variables.quicksend_url>/api/flag-info" || true
                          echo ""
                          echo "Sending <+pipeline.variables.synthetic_users> synthetic users to <+pipeline.variables.quicksend_url>..."
                          curl -fsS -X POST "<+pipeline.variables.quicksend_url>/api/simulate?users=<+pipeline.variables.synthetic_users>&duration=12&reset=1&prefix=gate<+pipeline.sequenceId>"
                          echo ""
                          echo "Waiting 20s for SDK impressions and events to flush to FME..."
                          sleep 20
                    environmentVariables: []
                    outputVariables: []
        tags: {}
    - stage:
        name: feature check
        identifier: feature_check
        description: Wait for events to land in FME, then check transfer_failures on "on" and kill the flag if over 2%.
        type: Custom
        spec:
          execution:
            steps:
              - step:
                  type: Wait
                  name: let events land
                  identifier: let_events_land
                  spec:
                    duration: 3m

              - step:
                  type: FmeMetricCheck
                  name: metric check
                  identifier: metric_check
                  timeout: 15m
                  spec:
                    flagName: quicksend_redesign
                    environment: <+pipeline.variables.fme_environment>
                    lookbackWindow: 25m
                    metrics:
                      - ref: transfer_failures
                    failureCriteria:
                      type: Jexl
                      spec:
                        condition: <+metric("transfer_failures").treatment("on").mean> > 0.02
                  failureStrategies:
                    - onFailure:
                        errors:
                          - AllErrors
                        action:
                          type: Ignore
              - step:
                  type: FmeFlagKill
                  name: kill flag
                  identifier: kill_flag
                  timeout: 2m
                  spec:
                    flagName: quicksend_redesign
                    environment: <+pipeline.variables.fme_environment>
                  when:
                    stageStatus: All
                    condition: <+pipeline.stages.feature_check.spec.execution.steps.metric_check.status> == "IGNORE_FAILED"

        tags: {}
```
</details>
<!-- yaml-backup:end -->

Run the gate and watch it catch the bad release
===

1) Click **Run** (top right) → **Run Pipeline**
2) Watch the execution progress (~6–15 minutes depending on the next FME metric calculation window — `metric check` exits immediately as soon as the failure threshold triggers; while waiting, feel free to explore the [button label="Live Results" variant="success"](tab-2) tab or read ahead):
   - **`feature rollout`** restores the 50/50 split (check [button label="QuickSend" variant="success"](tab-1) — targeted users see QuickSend again)
   - **`traffic`** drives 250 users against the faulty release (open [button label="Live Results" variant="success"](tab-2) to see `⚠ failed transfers` climbing on the QuickSend arm!)
   - **`feature check`** waits 3 minutes for events to land, runs **`metric check`**, detects `transfer_failures > 0.02` on `on`, and triggers **`kill flag`**!
3) As soon as **`kill flag`** finishes, look at your [button label="QuickSend" variant="success"](tab-1) tab:
   - Within 4 seconds, it automatically drops back to **Classic** — with no human touching a button and no rollback deploy needed!

Click **Check** once the pipeline run finishes and `quicksend_redesign` has been automatically killed.
