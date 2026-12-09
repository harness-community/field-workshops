# Instructor Runbook: Feature Management & Experimentation Hands-On Workshop

A 90–120 minute, show-then-do workshop built around **QuickSend** (`quicksend_redesign`). Students
never build Dockerfiles, K8s connectors or CI boilerplate: QuickSend and a starter release pipeline
come pre-installed so 100% of hands-on time goes into Feature Management & Experimentation (FME)
and AI-assisted release gating. Every core lab has **Skip** (a real solve script) and **Check**
(outcome-based validation).

- **Track:** `se-workshop-fme` in the `harness-se` Instruqt org
- **Account:** `UL037itkT6SA3IDdIIXWcQ` (`WorkshopOrg`, Keycloak SSO, a temp user and project per sandbox)
- **Cluster:** each sandbox VM's own k3s. Setup deploys QuickSend on NodePort `30080` (`QuickSend`
  tab = `/`, `Live Results` tab = `/results`) and `<project>-delegate` in the student's namespace.
  No shared cluster, no external ingress
- **Assets:** `harness-community/field-workshops` `main`:
  `se-workshop-fme/assets/{app,k8s,yaml_spec,lib}` and `assets/terraform/fme-workshop/`

---

## Agenda (105 minutes: 25 show, 80 do)

| Clock | Block | Type | Lab |
|---|---|---|---|
| 0:00 | Kickoff: separating **deploy** from **release**, and replacing opinions with evidence. **Everyone launches the track at 0:02** (~4 min provisioning) | Show 8 | — |
| 0:08 | Log in via SSO, open QuickSend, see Classic via safe SDK `"control"` fallback | Do 7 | 0 |
| 0:15 | How FME evaluates in-memory: flags, treatments, targeting, dynamic config | Show 4 | — |
| 0:19 | Create `quicksend_redesign`, target `qa-alice` + own `uid`, restyle live with Dynamic Config | Do 18 | 1 |
| 0:37 | Sticky percentage rollouts & the 2 a.m. Kill Switch | Show 4 | — |
| 0:41 | 50/50 split, **Simulate 50 Users** on Live Results, manual Kill → Restore | Do 14 | 2 |
| 0:55 | Cloud Experimentation: conversion vs. guardrails, flag versions, AI Summarize | Show 5 | — |
| 1:00 | Create `transfer_completion`, configure `QuickSend_Redesign` experiment, Recalculate, AI Summarize | Do 20 | 3 |
| 1:20 | Automated release gates: FME steps inside Harness pipelines + Harness AI | Show 4 | — |
| 1:24 | Faulty build (`ON_ERROR_RATE=0.5`) is live; Ask AI adds `FmeMetricCheck` + `FmeFlagKill`; run & watch auto-kill | Do 17 | 4 |
| 1:41 | Wrap: deploy when ready, release when the evidence says so; Release Agent & governance | Show 4 | Bonus |

**Running behind?** Have stragglers click **Skip**; every solve leaves their flag, metrics, experiment and pipeline in the exact state the next lab expects.

---

## Day-0 checks (run in a play session as the temp user before delivery)

- [ ] **FME module & permissions:** Temp user (`_project_admin` + `_fme_administrator`) can create `quicksend_redesign`, edit `Production-<project>`, kill/restore, create metrics, and create experiments.
- [ ] **Live 4-second poll:** Saving an individual target or dynamic config in `Production-<project>` updates the **QuickSend** tab within ~5 seconds without manual refresh.
- [ ] **Test Bench on Live Results (`/results`):** Clicking **▶ Simulate 50 Users** streams filled/unfilled dots onto both arms and updates median send times.
- [ ] **Experiment metrics & AI Summarize (Lab 3):** Lab 3 setup seeds 900 synthetic users automatically (about 450 per treatment; FME shows "Needs more data" until each treatment reaches the 355-user minimum sample size); clicking **Recalculate** populates `transfer_completion`, `time_to_send`, `transfer_failures`, and `send_latency`, and **Summarize** works.
- [ ] **Ask AI prompt in Lab 4:** Run the Lab 4 prompt in Pipeline Studio on `quicksend-release-gate` and confirm it adds `FmeMetricCheck` + `FmeFlagKill` cleanly; verify the `<details>` backup YAML also saves and passes Check. Re-generate backup YAML after template edits with `uv run --with jinja2 tools/fme_yaml_backups.py`.
- [ ] **QuickSend image:** `ghcr.io/harness-community/quicksend` is public, so `setup-sandbox` pulls the tag pinned in `QUICKSEND_GHCR_IMAGE` (`assets/lib/fme_checks.py`). If that tag isn't pullable, setup falls back to `node:24-alpine` plus a one-time `npm ci` pod, which is slower but works. The `quicksend-image` workflow takes the tag from `assets/app/package.json` and refuses to overwrite a published tag, so every app change needs a version bump there and a matching bump of the pin.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| QuickSend stays on Classic after Lab 1 save | Student edited `Staging-<project>` instead of `Production-<project>`, or mistyped their `u-...` user id | Switch environment dropdown to `Production-<project>`, verify `qa-alice` and their footer `u-...` are under `on` Individual Targets |
| Dynamic config didn't change button color | Invalid JSON or non-hex color (QuickSend validates `#rrggbb` so typos never break the UI) | Paste `{"accent":"#e8476a","cta":"Pay now"}` |
| Experiment shows 0 impressions in Lab 3 | Student edited `quicksend_redesign` *after* Lab 3 started (every flag edit creates a new flag version starting from 0), or hasn't clicked **Recalculate** | Open **Live Results**, click **▶ Simulate 50 Users** once (each synthetic user repeats the same outcome, so a second click adds nothing), wait 90 seconds, then click **Recalculate** on the Experiment |
| Lab 4 pipeline passes without killing the flag | `metric_check` failure strategy wasn't set to `Ignore`, or `kill_flag` condition step identifier didn't match | Paste the `<details>` backup YAML in Lab 4 and re-run |
| Harness (new window) says "not authorized" | Student's browser is already signed into their corporate Harness account | Open the link in an Incognito / InPrivate window |

---

## Cleanup architecture (important!)

Deleting a Harness project (`delete_harness_project`) **does not** automatically delete FME objects.
`track_scripts/cleanup-sandbox` calls `fme_checks.cleanup_fme_project()` **before** deleting the
project, tearing down experiments → per-environment flag definitions → feature flags → metrics →
server-side SDK key. Never remove that call from `cleanup-sandbox`.
