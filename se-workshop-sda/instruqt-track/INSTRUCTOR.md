# Instructor Runbook: Software Delivery Agent Hands-On Workshop

A 2-hour, show-then-do workshop. Students brand a small app, then have the Harness Software
Delivery Agent build its CI pipeline, deploy it to Kubernetes, convert it to a canary with
automatic rollback, and make it pass an OPA policy. Every lab has **Skip** (a solve script that
leaves the student in the correct end state) and **Check** (validates outcomes, not exact YAML,
because the agent is nondeterministic).

- **Track:** `se-workshop-sda` in the `harness-se` Instruqt org
- **Account:** `UL037itkT6SA3IDdIIXWcQ` (Keycloak SSO, a temp user and project per sandbox)
- **Cluster:** each sandbox VM's own k3s. Setup creates the student's namespace and delegate there,
  and the **Your App** tab opens the app's NodePort (30080) on the VM. No shared cluster
- **Assets:** `harness-community/field-workshops` `main`:
  `se-workshop-sda/assets/{app,yaml_spec,lib}` and `assets/terraform/sda-workshop/`
- **Slides and talk track:** [`se-workshop-sda/slides/`](../slides/), published at
  <https://harness-community.github.io/field-workshops/se-workshop-sda/>. Present from `/#/presenter`
  (notes, next slide, timer). `talk-track.html` is the printable copy. Add `?invite=<invite link>` once
  and the launch slide shows a QR code. For a named customer, use a private overlay (`--customer`;
  see `slides/README.md`). The slide timings follow the agenda below

---

## Agenda (120 minutes: 28 show, 92 do)

| Clock | Block | Type | Lab |
|---|---|---|---|
| 0:00 | Kickoff: the SDA story and the autonomous SDLC. **Everyone launches the track at 0:02** (provisioning takes about 5 minutes) | Show 10 | — |
| 0:10 | Log in, brand the app, PR with an AI summary | Do 12 | 0 + 1 |
| 0:22 | How the agent works: prompt → proposal → accept → audit trail | Show 4 | — |
| 0:26 | Agent builds CI; run fails on a seeded bug; Analyze Error; fix; green | Do 25 | 2 |
| 0:51 | Service, Environment, Infrastructure, strategies | Show 4 | — |
| 0:55 | Agent creates Service/Env/Infra and a rolling deploy; app goes live | Do 25 | 3 |
| 1:20 | **The outer loop**: what happens after code leaves a developer's hands. Canary, health gates, automatic rollback | Show 4 | — |
| 1:24 | Agent converts to canary; ship good; ship bad, watch it roll back | Do 20 | 4 |
| 1:44 | Governance: policy as code checks every change, whoever made it | Show 2 | — |
| 1:46 | Policy blocks the run; view the rule; agent adds an approval; approve; ship | Do 10 | 5 |
| 1:56 | Wrap: what you built, the outer loop (safe release, auto rollback, policy on every change), the audit trail, how it maps to your team, next steps | Show 4 | — |
| — | Bonus: explain, audit, extend, ship on every commit | Do | Bonus |

**Running behind at 1:20?** In Lab 4, skip the good release and go straight to the bad one.
**Way behind?** Have stragglers click **Skip**; every solve leaves them exactly where the next
lab expects.

---

## Before the workshop

### Day-0 checks (do these in a play session, as the temp user, not as an admin)

These were not verifiable from outside the UI. Fix the assignment wording for any that differ.
All passed in a full run-through on 2026-12-01. Rerun them before a delivery if the track, the
agent or the account has changed since.

- [x] **Where the agent lives.** It's the floating **Ask AI** button at the bottom right, not
      the **AI Agents** item in the left nav. Assignments say "Click **Ask AI**" and "start a **new chat**".
- [x] **Temp users can use the agent**, and its proposals are accepted with an Accept button.
- [x] **The agent creates entities from chat**: pipeline, Service, Environment, Infrastructure,
      and it keeps the pinned names and identifiers. Run each lab's prompt **3 times**; rewrite
      any prompt that fails more than once. Fallback if entity creation fails: pre-create
      Service/Env/Infra in track setup (the solve's `upsert_entity` calls already do this) and
      have the agent author only the pipeline.
- [x] **Analyze Error** appears on a failed CI step (Lab 2) and on a failed Shell Script step
      (Lab 4).
- [x] **PR AI summary**: the AI button (a ⚡ lightning bolt) in the pull request description box (Lab 1).
- [x] **Harness Cloud CI** builds run in this account, without quota or credit errors.
- [x] **HAR URL on prod-1.** Setup derives the host from the registry's `url` field. Confirm
      the `IMAGE_PATH` shown in Lab 3's service prompt looks right, and that Lab 2's Check finds
      tags.
- [x] **Instruqt-Var renders inside code blocks** (Lab 3's service prompt).
- [x] **Backup pipeline YAML** (the "Agent stuck?" block in Labs 2–5): the org and project
      IDs are filled in, the copy button works inside the collapsed block, and pasting it into
      the pipeline's YAML view and saving gives a pipeline that passes the lab's Check. Try it
      in at least one lab. The blocks are generated from `pipeline.yaml.template`: after
      changing the template, re-run `uv run --with jinja2 tools/sda_yaml_backups.py` from the
      repo root.
- [x] **Policy-blocked run** shows the `deploy_needs_approval` message where Lab 5 says it does.
- [x] **Policies path**: a temp user finds **Deploys need an approval** under **Project Settings** →
      **Policies** (Lab 5) and can open it read-only.
- [x] **Audit Trail path**: a temp user (project admin, not account admin) can open
      **Account Settings** → **Security and Governance** → **Audit Trail** (the bonus), and the
      agent's changes show as made by that user. Don't send them to the project filter: it fails
      with "Missing permission core_audit_view", which exists only at org and account scope
- [x] **Approval button**: the approver is the person who ran the pipeline
      (`disallowPipelineExecutor: false` in the solve template).
- [x] **Editor and Commit tabs** (Labs 1, 2 and 4, bonus): save in the Editor, commit to a branch and
      to `main` from the Commit tab, and see the commit in Harness Code. Paste an emoji too. In Lab 2,
      the Commit tab shows only the `market.go` fix, not `showcase.yaml`.
- [x] **Canary in the pod strip** (Lab 4): on the bad release, the canary pod shows up in the
      **Your App** strip marked ✕, then the page announces the rollback.
- [x] **Agent creates a trigger** (bonus): the "Ship on commit" prompt gives a Harness Code push
      trigger on `main` with a `showcase.yaml` changed-files condition, and a commit from the
      Commit tab starts a run.

### Customer network pre-flight (send 1 week ahead)

Students need only Instruqt. Harness runs inside the Instruqt virtual browser, and the
**Your App** tab is proxied by Instruqt too. Ask the customer's IT to allow, and to test with an
invite link:

- `play.instruqt.com` and `*.instruqt.com`, including websockets

The **Harness (new window)** escape route skips the virtual browser, so it also needs:

- `app.harness.io` and `university-identity.harness.io` (the Keycloak sign-in page)
- Private browsing allowed in their managed browser. Banks often turn off Chrome Incognito and Edge
  InPrivate by policy. If it's off, students sign out of their own Harness account instead (below)

Plan B: guest Wi-Fi or hotspots.

### Say this at kickoff

Anyone who uses Harness at work is probably signed in to app.harness.io already. The embedded
Harness tab doesn't care, but the **Harness (new window)** tab would open their own session and
show "You are not authorized to access Next Gen". Before launching the track, they either:

- **A (recommended).** Open the invite link in a private/incognito window and stay in it for the
  whole workshop. Their work session is untouched.
- **B.** Sign out of their own Harness account in their normal browser.

### Instruqt

- `instruqt track validate se-workshop-sda`
- `instruqt track test --skip-fail-check se-workshop-sda` (runs every setup → solve → check)
- Hot-start pool: attendees + 10%, started 30 minutes before kickoff
- Don't push or deploy the track without the track owner's OK

---

## Lab by lab

### Lab 0: Log in
SSO with the credentials on the **Lab Credentials** tab, then select the project named in the
assignment. **Stuck:** credentials tab blank → wait 30 s and refresh it; it's written by setup.

### Lab 1: Brand your app
Students edit `showcase.yaml` in the **Editor** tab (Instruqt's code editor, on
`/root/sda-showcase` on the VM), commit it to a branch from the **Commit** tab, then open a PR in
Harness Code, use the AI summary, and squash-merge. The two tabs stand in for an IDE and
`git push`, and keep the Harness tab on the pipeline in later labs.
**Check:** main differs from the seed, the file is valid (same rules as the app's Go
validation), and a merged PR exists.
**Common miss:** an unquoted `accent: #D7282F`. YAML reads it as a comment. The Commit tab
refuses to commit it, and Check says so too.
**Emoji:** paste one, or use a standard name (`fire`, `tada`, `chart`; the full list is
`internal/brand/emoji.json`). The Harness Code web editor drops pasted emoji (CODE-6924), which is
one reason the lab edits in the Editor tab.
**Talk track:** the AI summary is the first agent touchpoint: it writes the PR description for you.

### Lab 2: Build with the agent
The agent creates the `showcase` pipeline: Run step (`go test`) + Build and Push to HAR. The
first run fails on purpose: `internal/market/market.go` line 33 uses `HasPrefix(s, "JPY")`;
yen pairs end with JPY, so the fix is `HasSuffix`. Analyze Error should find it. Students fix it in
the Editor tab and commit from the Commit tab, which commits only the files they changed.
**Check:** a CI stage with Run and BuildAndPush steps, a green run, and tags in the student's
registry. **Common miss:** the agent names the pipeline differently. Check accepts the only
pipeline in the project, but later Skips assume `showcase`; have them ask the agent to rename.

### Lab 3: Deploy with the agent
Three prompts: Environment + Infrastructure, Service, then a rolling Deploy stage. The manifests
are in the repo under `deploy/`; the image and pull secret come from `<+artifacts.primary.*>`,
and HAR pull credentials are generated per run.
**Check:** `showcase`, `dev`, `k8s_dev` exist; a Deployment stage succeeded; the app's
`/health` returns 200 on the VM's NodePort (30080).
**Talk track:** point at the pod strip at the bottom of the app; the next lab uses it. **Build #**
is `<+pipeline.sequenceId>`, the image tag, so a rerun without a version bump still shows as a
new build.

### Lab 4: Ship safely
The agent converts Deploy to canary: canary deploy (1 pod) → health check → canary delete →
rolling deploy → health check; rollback is canary delete + rolling rollback. Students ship a
good release, then `release.healthy: false`. That build's `/health` returns 503 while `/ready`
stays 200, so pods go Ready and the health check (20 calls through the Service) fails in
seconds. The stage rolls back; only the canary ever ran the bad version. Students edit and commit
in the Editor and Commit tabs, so the Harness tab stays on the run. In **Your App**, the canary pod
(`showcase-canary-…`) appears in the strip marked ✕ and the page briefly picks up 1.3.0, then
announces the rollback. **Release history** on the page keeps the record for anyone who was on
another tab.
**Check:** the pipeline has a canary, one green canary run, one rolled-back run, and a healthy
app. **Skip** ships 1.2.0 and the bad 1.3.0 (two pipeline runs, about 10 minutes); Lab 5's setup
fixes main forward.

### Lab 5: Guardrails
Setup switches on the `guardrails` policy set (policy `deploy_needs_approval`: every Deployment
stage needs a prior Approval stage or a Harness Approval step) and, if main still has
`healthy: false`, fixes it forward. The first run is denied. The agent adds an "Approve release"
Approval stage between Build and Deploy (a stage, not a step, so the gate has its own shape in
the pipeline view, as in other Harness demos); the student runs, approves, and ships. Students **view** the policy (Project Settings →
Policies) but never write Rego: this is an intro workshop with a mixed audience.
**Check:** policy set on, approval before deploy, and a green run since the lab started.

### Bonus
Audit trail, "explain this run", and extend prompts, then **Ship on commit**: the agent adds a
push trigger on `main` for changes to `showcase.yaml`, and a commit from the Commit tab ships
through the same approval, canary and health checks. It's only in the bonus because in the core
labs a trigger would double every "commit, then click Run" and every Skip. No Check.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Harness (new window) says "You are not authorized to access Next Gen" | The student's own browser is already signed in to app.harness.io as a different user | Open the tab's link in a private/incognito window and sign in with the Lab Credentials |
| Check says it can't find an entity | The agent used a different identifier | Ask the agent to rename it, or Skip |
| Build fails pushing to HAR | Wrong connector or repository in the step | Connector `har`, repository `<+variable.image_repo>` |
| Deploy fails pulling the image | Service artifact path is wrong | Path must be the Lab 3 `IMAGE_PATH`, tag `<+pipeline.sequenceId>` |
| Your App tab blank or a proxy error | No deploy has succeeded yet, or pods are still starting | Wait 30 s and click the tab's refresh icon. Before Lab 3 there's nothing to show |
| Health check fails on a "good" release | `release.healthy` left false | Set it true, bump version, rerun |
| Health check shows `HTTP 000`, and the "Checking …" line names a delegate other than `<project>-delegate` (for example the account-level `chaos-delegate`) | The step ran on a delegate outside this sandbox, which can't resolve its k3s DNS. Each lab's setup pins the pipeline to `<project>-delegate`, but the agent may have removed that line | Ask the agent to set the pipeline's delegate selector to `<project>-delegate`, then rerun. Or Skip |
| Rolling deploy fails: `spec.selector ... field is immutable` | Someone removed `harness.io/track: stable` from `deploy/manifests/deployment.yaml` (it's there so the switch from rolling to canary works) | Put the label back, or delete the `showcase` Deployment in the namespace and rerun |
| App flaps between healthy and 503 after a rollback | The agent's canary has no Canary Delete in its rollback steps, so the bad canary pod stays behind the Service | Ask the agent to add Canary Delete to the rollback steps, then rerun |
| Lab 5 run never asks for approval | No Approval stage before Deploy | Ask the agent again, or Skip |
| Commit tab says a file "was changed outside this panel" | Skip, a lab setup or the Harness Code web editor changed that file on `main` | Click **Get the latest from main**, reopen the file in the Editor tab, and make the change again |
| Commit tab blank or a proxy error | The panel service isn't running | On the VM: `systemctl restart sda-commit-panel` (logs: `journalctl -u sda-commit-panel`). Meanwhile, edit in the Harness Code web editor |
| Any lab hopelessly stuck | — | Skip. Every solve is idempotent and leaves the next lab's start state |

---

## What setup provisions (per sandbox)

Track setup (`track_scripts/setup-sandbox`): Keycloak user, Harness project, a namespace and
delegate on the VM's k3s, then `tofu apply` of `assets/terraform/sda-workshop/`:

- Harness Code repo `sda-showcase` (seeded by git push from `assets/app/`)
- The Commit tab: `commit_panel.py` as the `sda-commit-panel` systemd service on port 8020, with
  main's `showcase.yaml` and `internal/market/market.go` copied to `/root/sda-showcase` for the
  Editor tab (`FILES` in the panel). Lab setups and Skips
  that change `main` copy it again
- HAR registry (identifier = project), service account `har_robot` + token secret, Docker
  connector `har`
- Kubernetes connector `workshop_k8s` (inherits from the delegate)
- Project variables `sandbox_id` and `image_repo`
- OPA policy `deploy_needs_approval` and policy set `guardrails` (created **disabled**)

Labs 3, 4, 5 and the bonus start by adding `delegateSelectors: [<project>-delegate]` at pipeline level
(`pin_delegate` in `sda_checks.py`). The agent doesn't reliably set selectors on Shell Script steps,
and without one a step can land on an account-level delegate such as `chaos-delegate`, which can't
reach the sandbox's k3s. Harness Cloud CI stages ignore the selector.

Cleanup deletes the Keycloak user and the project. The namespace, delegate and app go away with the VM.

## Reusing this for another customer

The track is customer-neutral. Tailor the kickoff and wrap slides with a private overlay (see
`slides/README.md`), and tell the customer's own deploy story during Lab 4's "rollback" moment. To
add an app flavor, add `web/<flavor>.html` and the name to `brand.Flavors` in the app, and to
`FLAVORS` in `assets/lib/sda_checks.py`.
