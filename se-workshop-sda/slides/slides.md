---
theme: ../../slides/theme
title: Harness Software Delivery Agent · Hands-On Workshop
footer: Software Delivery Agent · Hands-on
info: |
  The show blocks for the 2-hour SDA workshop (Instruqt track `se-workshop-sda`).
  Talk track in the notes: /#/presenter, /#/notes (second screen) or talk-track.html (printable).
event: Hands-on workshop · 2 hours
inviteUrl: ''
layout: cover
---

# Ship it with the<br><span class="blue">Software Delivery Agent</span>

An AI agent builds, deploys and guards a real app. You stay in charge.

<!--
⏱ 0:00 · Kickoff block (10 min total) · this slide 30 s

- Welcome; who you are, 1 line
- 2 hours, about 90 minutes of it hands-on
- Everyone gets their own Harness project, cluster and app

**Say:** "Today you're going to ship a real app to Kubernetes without writing a line of pipeline YAML. An agent does the typing. You make every call."

**Transition:** "First, let's get your lab spinning up. It takes about five minutes, so we start it now."
-->

---
layout: center
class: text-center
---

# 🚀 Launch your lab <span class="blue">now</span>

<div class="grid grid-cols-[auto_1fr] gap-14 items-center text-left mt-8">
<Invite />
<div>

1. Open the link in a **private / incognito** window 🔒
2. Sign in to Instruqt, click **Start**
3. Leave it running: it takes **about 5 minutes** ☕

<p class="hand mt-6">We'll keep talking while it builds →</p>
</div>
</div>

<!--
⏱ 0:01 · 1 min

- Wait until most hands are on the link; read the 3 steps out loud
- Private window matters: a logged-in Harness session in the same browser confuses the lab's login
- Pass the link in chat too (open this deck once with `?invite=<link>` and the QR code fills in)
- Don't wait for provisioning to finish; it runs while you talk

**Say:** "Private window, click Start, then ignore it. By the time I'm done talking, your lab is ready."

**Transition:** "While those spin up, here's why we're here."
-->

---
src: ./customer/kickoff.md
---

---

# The next 2 hours

<div class="agenda mt-6">
  <div class="show"><b>Show</b> 10</div><div class="do"><b>Lab 0 + 1</b> Log in · brand your app · open a PR</div>
  <div class="show"><b>Show</b> 4</div><div class="do"><b>Lab 2</b> The agent builds CI 🏗️</div>
  <div class="show"><b>Show</b> 4</div><div class="do"><b>Lab 3</b> The agent deploys to Kubernetes 🚀</div>
  <div class="show"><b>Show</b> 4</div><div class="do"><b>Lab 4</b> Canary + automatic rollback 🛡️</div>
  <div class="show"><b>Show</b> 2</div><div class="do"><b>Lab 5</b> Guardrails: policy as code 👮</div>
  <div class="show"><b>Show</b> 4</div><div class="do muted"><b>Wrap</b> + bonus labs 🎁</div>
</div>

<p class="mt-6"><span class="blue font-bold">28 minutes</span> of slides. <span class="green font-bold">92 minutes</span> of you doing it. 🙌</p>

<style>
.agenda { display: grid; grid-template-columns: 8rem 1fr; gap: 0.45rem 0.8rem; font-size: 1.15rem; }
.agenda .show { background: rgba(0,173,228,0.14); border: 1px solid rgba(0,173,228,0.35); border-radius: 10px; padding: 0.35rem 0.8rem; color: var(--h-blue-pale); }
.agenda .do { background: rgba(61,220,132,0.10); border: 1px solid rgba(61,220,132,0.3); border-radius: 10px; padding: 0.35rem 0.8rem; }
.agenda b { margin-right: 0.6rem; }
.green { color: var(--h-green); }
</style>

<!--
⏱ 0:03 · 30 s

- Rhythm: a few minutes of slides, then you do it
- Every lab has **Check** and **Skip**; nobody gets left behind
- Bonus labs for the fast finishers

**Say:** "I talk for about four minutes at a time, then you drive."

**Transition:** "So why an agent, and why now?"
-->

---
layout: center
---

<div class="text-center">
<div class="big-emoji">⚡ → 🐢</div>

# Writing code got <span class="blue">fast</span>.<br>Shipping it <span class="hand text-6xl">didn't.</span>

<p class="muted mt-6 text-2xl">AI assistants sped up the inner loop. The bottleneck moved to everything after the commit.</p>
</div>

<!--
⏱ 0:03 · 1 min

- Coding assistants made writing code much faster
- The code still has to be built, tested, deployed, verified and approved
- That "after the commit" work is where teams lose days: tickets, YAML, waiting

**Say:** "Your developers got faster. Your release process didn't. That's the gap the Software Delivery Agent closes."

**Transition:** "Let's put names on those two halves."
-->

---

# The inner loop and the <span class="blue">outer loop</span>

<div class="grid grid-cols-2 gap-8 mt-6">
<div class="card">

### 💻 Inner loop · the developer

Code → test → commit

<p class="muted">Fast, local, already AI-assisted</p>
</div>
<div class="card glow">

### 🔁 Outer loop · the delivery

Build → deploy → verify → govern

<p class="muted">Where releases get slow and risky. <b class="blue">This is today.</b></p>
</div>
</div>

<v-click>

<div class="mt-8 text-2xl">🤖 The agent does the outer-loop work. <b>You review and accept</b> every change. Policy checks all of it.</div>

<p class="hand mt-3">= the autonomous SDLC, with a human in charge</p>

</v-click>

<!--
⏱ 0:04 · 1 min

- Inner loop: what one developer does at their desk
- Outer loop: everything that turns a commit into running, verified software
- Click: the agent does that work, you approve it, policy guards it

**Say:** "Autonomous doesn't mean unsupervised. The agent proposes, you accept, and the rules apply to the agent exactly like they apply to you."

**Transition:** "Here's what you'll have built by the end of today."
-->

---

# What you'll build today

```mermaid
flowchart LR
  code["📝 Your repo<br/>Harness Code"]:::lab1 --> build["🏗️ Build<br/>unit tests · image to HAR"]:::lab2
  build --> approve["👮 Approve release<br/>required by policy"]:::lab5
  approve --> canary["🐤 Canary<br/>1 pod + health check"]:::lab4
  canary -->|healthy| roll["🚀 Rolling deploy<br/>every pod"]:::lab3
  canary -.->|unhealthy| back["↩️ Auto rollback"]:::bad
  classDef lab1 stroke:#8fceff
  classDef lab2 stroke:#00ade4
  classDef lab3 stroke:#3ddc84
  classDef lab4 stroke:#f9bb26
  classDef lab5 stroke:#9e5aff
  classDef bad stroke:#ff5a5f,stroke-dasharray:5 4
```

<div class="legend mt-6">
<span style="--c:#8fceff">Lab 1 · PR</span><span style="--c:#00ade4">Lab 2 · CI</span><span style="--c:#3ddc84">Lab 3 · CD</span><span style="--c:#f9bb26">Lab 4 · canary</span><span style="--c:#9e5aff">Lab 5 · policy</span>
</div>

<p class="muted mt-4">One pipeline, built a lab at a time. <b class="blue">The agent writes every piece of it.</b></p>

<style>
.legend { display: flex; gap: 1.4rem; font-size: 1rem; justify-content: center; }
.legend span::before { content: ''; display: inline-block; width: 0.8rem; height: 0.8rem; border-radius: 3px; margin-right: 0.4rem; background: var(--c); vertical-align: -1px; }
</style>

<!--
⏱ 0:05 · 1 min

- Walk left to right; each colour is a lab
- Lab 1 is your PR; Lab 2 builds and pushes an image to Harness Artifact Registry
- Lab 3 deploys it; Lab 4 makes it a canary that rolls itself back; Lab 5 adds the approval policy demands
- You never write this YAML; you ask for it in plain English

**Say:** "By the end of today you'll have a pipeline most teams take weeks to get right, and you won't have typed a line of it."

**Transition:** "And here's the app you'll be shipping."
-->

---

# Meet your app 👋

<div class="grid grid-cols-[1.5fr_1fr] gap-8 mt-2 items-start">
<div class="shots">
  <img class="shot" src="/img/app-ticker.png" alt="The showcase app, ticker flavor">
  <img class="shot" src="/img/app-billboard.png" alt="The showcase app, billboard flavor">
</div>
<div>

A small Go web app. You make it yours with one file:

```yaml
# showcase.yaml
name: Global FX Desk
flavor: ticker     # or billboard
accent: "#00ADE4"  # quote it!
emoji: chart
version: 1.2.0
```

<p class="muted">The strip along the bottom shows every pod and the version it runs. 👀 Keep an eye on it.</p>
</div>
</div>

<style>
.shots { position: relative; height: 23rem; }
.shots img { position: absolute; width: 78%; }
.shots img:first-child { top: 0; left: 0; z-index: 1; }
.shots img:last-child { top: 7.5rem; left: 22%; z-index: 2; }
</style>

<!--
⏱ 0:06 · 30 s

- One file, `showcase.yaml`, controls the name, flavor (ticker or billboard), colour and version
- Quote the colour: YAML reads an unquoted `#` as a comment
- The pod strip at the bottom matters in Lab 4: it shows a canary appear and vanish

**Say:** "You'll brand it in the first lab, so start thinking about a name."

**Transition:** "Before you drive, let me show you the agent doing it once."
-->

---
layout: center
---

<div class="grid grid-cols-[1fr_1.1fr] gap-12 items-center">
<div>

<span class="kicker">Live demo · 3 min</span>

# 🎬 Watch the agent<br>ship a change

1. 💬 Ask for a change, in plain English
2. 🔍 Read the proposal
3. ✅ Accept it
4. ▶️ Run it, then find it in the **audit trail**

</div>
<AgentChat
  prompt="Add a Run step named 'Lint' before 'Unit tests' that runs go vet ./..."
  title="Update pipeline: showcase"
  :lines="['  - step:', '      type: Run', '      name: Lint', '      spec:', '        image: golang:1.27-alpine', '        command: go vet ./...']"
/>
</div>

<!--
⏱ 0:06 · 3 min · DEMO (in your own account, before the day: a project with a working showcase-style pipeline)

Demo script:
1. Open the pipeline in Pipeline Studio, so they see the "before"
2. Click **Ask AI** (bottom right). Paste: *"In the showcase pipeline, add a Run step named Lint before Unit tests that uses golang:1.27-alpine and runs go vet ./..."*
3. Read the proposal out loud: "it shows me the change before it touches anything"
4. **Accept**. Refresh the pipeline: the new step is there
5. **Run** it; let the Build stage start, don't wait for it to finish
6. Account Settings → Security and Governance → **Audit Trail**: the pipeline update has *your* name on it

Fallback if the demo misbehaves: click through this slide (2 clicks show the proposal and the accept), then say "you'll see the real thing in five minutes".

**Say:** "Notice who did that. The agent proposed it, but I accepted it, so it's my name in the audit trail. That's the deal all day."

**Transition:** "Your turn is next. First, a 60-second tour of the lab."
-->

---

# Your lab, in 60 seconds 🧭

<div class="grid grid-cols-2 gap-x-10 gap-y-3 mt-4 text-xl">
<div><Tab>Harness</Tab> your own project: pipelines, Ask AI</div>
<div><Tab>Editor</Tab> the app's code, in your browser</div>
<div><Tab>Commit</Tab> commit and push what you edited</div>
<div><Tab>Your App</Tab> the live app, once you deploy it</div>
<div><Tab>Lab Credentials</Tab> username and password</div>
<div><Tab>Harness (new window)</Tab> more room, same login</div>
</div>

<div class="grid grid-cols-2 gap-8 mt-10">
<div class="card"><Tab kind="check">Check</Tab> tells you if you got it right, and what's missing if not</div>
<div class="card"><Tab kind="skip">Skip</Tab> does the lab for you and leaves you <b>exactly</b> where the next one starts</div>
</div>

<!--
⏱ 0:09 · 1 min

- Labs are on the left, tabs are along the top
- Harness tab is your own project; nobody else can see it
- Editor + Commit: you change code without installing anything
- Check is your friend; Skip is never cheating. If you fall behind, Skip and you're caught up

**Say:** "If you get stuck for more than a couple of minutes, click Skip. You lose nothing: the next lab starts from exactly the right place."

**Transition:** "Your lab should be about ready. Let's go."
-->

---
layout: lab
lab: 0 + 1
minutes: 12
emoji: 🎨
---

# Log in, then brand your app

1. **Welcome:** log in with the <Tab>Lab Credentials</Tab>
2. **Lab 1:** edit `showcase.yaml` in the <Tab>Editor</Tab>
3. Commit to a branch `brand-my-app` from the <Tab>Commit</Tab> tab
4. Open a pull request, let ⚡ **AI** write the summary, squash and merge

::watch::

- 🔒 Use the **private** window from before
- 🎨 Quote your colour: `accent: "#F9BB26"`
- 🤖 Read the AI summary: is it right?

<!--
⏱ 0:10 → 0:22 · 12 min hands-on

- Walk the room; the common snag is the login (a non-private window) and unquoted colours
- The PR summary is the first AI moment: ask a couple of people to read theirs out
- At ~0:20 call 2 minutes; at 0:22 bring everyone back, Skip if needed

**Say:** "Go make it yours. Name it, colour it, ship the PR. Twelve minutes."

**Transition (when you bring them back):** "Nice work. Now let's look at what the agent actually does."
-->

---
layout: section
block: How the agent works
minutes: 4
emoji: 🤖
---

# Prompt → proposal → accept → audit

You ask in plain English. The agent shows its work first. Nothing changes until you say so.

<!--
⏱ 0:22 · Show block (4 min) · 15 s

**Say:** "Lab 2 is where the agent starts doing real work. Here's how to work with it."
-->

---

# One change, four steps

<div class="grid grid-cols-[1.15fr_1fr] gap-10 items-center mt-2">
<AgentChat
  prompt="Create a pipeline named showcase that runs the unit tests and pushes an image to HAR"
  title="Create pipeline: showcase"
  :lines="['pipeline: showcase', '  stage: Build (CI, Harness Cloud)', '    - Unit tests', '    - Build and push to HAR']"
  accepted="Created by you. Recorded in the audit trail."
/>
<div>

1. 💬 **Prompt** · say what you want, with names
2. 🔍 **Proposal** · the agent shows the YAML first
3. ✅ **Accept** · only now does anything change
4. 🧾 **Audit** · the change is yours, on the record

<p class="hand mt-6">It's a colleague who types fast, not an autopilot.</p>
</div>
</div>

<!--
⏱ 0:22 · 1.5 min · 2 clicks (proposal, then accept)

- Click 1: the proposal. The agent never changes anything silently
- Click 2: accept. It acts with *your* permissions, so it can only do what you can
- The audit trail records you as the author: accountability doesn't move to the robot

**Say:** "The agent never has more power than the person using it. It does what you could do, faster, and it waits for your OK."

**Transition:** "A few tips that will save you time in the lab."
-->

---

# Working with the agent 💡

<v-clicks>

- 🎯 **Be specific.** Names, images, connectors: the labs give you the exact prompt
- 🏷️ **Keep the names.** Later labs (and **Check**) look for `showcase`, `dev`, `k8s_dev`
- 🗣️ **Correct it like a colleague.** *"Rename the pipeline to showcase."*
- 🆕 **New task, new chat.** It keeps each conversation focused
- 🩺 **Run fails? Click Analyze Error.** AI reads the logs and tells you why

</v-clicks>

<v-click>

<div class="card glow mt-6 text-xl">⚠️ Spoiler: <b>your first build fails on purpose.</b> There's a bug in the code. Finding it is the lab.</div>

</v-click>

<!--
⏱ 0:24 · 1.5 min · 6 clicks

- Prompts are copy-paste in the lab; the names in them matter because later labs and Check rely on them
- The agent is nondeterministic: if it picks a different name or skips a step, just tell it
- The failing build is deliberate: one bug in `internal/market/market.go`. Analyze Error points at it; they fix it in the Editor and commit straight to main

**Say:** "When your first run goes red, don't panic and don't Skip. That's the lab working. Click Analyze Error."

**Transition:** "Go build your CI pipeline."
-->

---
layout: lab
lab: 2
minutes: 25
emoji: 🏗️
---

# Build with the agent

1. **Ask AI** for the `showcase` pipeline (copy the prompt)
2. Read the proposal, accept, then **Run** it
3. It fails 💥 → **Analyze Error**
4. Fix `internal/market/market.go` in the <Tab>Editor</Tab>, commit to `main`
5. Run again → green ✅ → find your image in **Artifact Registries**

::watch::

- 👀 The agent shows the YAML **before** it creates anything
- 🧪 Which test failed, and why?
- 📦 Your image tag is the run number

<!--
⏱ 0:26 → 0:51 · 25 min hands-on

- Common snags: the agent names something differently (tell it to fix it), or people commit the fix to a branch instead of main
- The bug: `HasPrefix(s, "JPY")` should be `HasSuffix` on line 33. Don't give it away; point people at Analyze Error
- At ~0:45 call 5 minutes; anyone not green by 0:50, Skip

**Say:** "Twenty-five minutes. Get to green and find your image."

**Transition (bring them back):** "You've got an image in a registry. Now let's run it somewhere."
-->

---
layout: section
block: Where your code runs
minutes: 4
emoji: 🗺️
---

# Service · Environment · Infrastructure

Three small objects. Define them once, deploy anywhere.

<!--
⏱ 0:51 · Show block (4 min) · 15 s

**Say:** "Before the agent can deploy, Harness needs to know three things: what you're deploying, where, and onto what."
-->

---

# What, where, and onto what

<div class="grid grid-cols-3 gap-6 mt-6">
<div class="card">

### 📦 Service · what

`showcase`

Manifests from **your repo** (`deploy/`) + the image from **HAR**
</div>
<div class="card">

### 🌍 Environment · where

`dev`

The logical stage: dev, QA, prod. Rules and approvals hang here
</div>
<div class="card">

### 🖥️ Infrastructure · onto what

`k8s_dev`

The real cluster (`workshop_k8s`) and your namespace
</div>
</div>

<v-click>

<p class="mt-8 text-xl">🔁 Same service, many environments. Promoting to prod is a new environment, <b>not a new pipeline.</b></p>

</v-click>

<!--
⏱ 0:51 · 1.5 min · 1 click

- Service = the thing you ship. Its manifests live next to the code, in `deploy/`; Harness fills in the exact image the run built (`<+artifacts.primary...>`)
- Environment = a logical stage, where you hang approvals, freeze windows and overrides
- Infrastructure = the physical target: cluster connector + namespace
- Click: this split is why one pipeline can deploy to dev and prod

**Say:** "Your pipeline says 'deploy showcase to dev.' It never hard-codes a cluster. That's what lets the same pipeline go to prod tomorrow."

**Transition:** "And the deploy itself: today we start simple."
-->

---

# How the deploy works

```mermaid
flowchart LR
  repo["📁 deploy/ manifests<br/>your repo"] --> render["🧩 Harness renders<br/>image = this run's build"]
  har["📦 Image<br/>Artifact Registry"] --> render
  render --> k8s["☸️ Rolling deploy<br/>3 pods, one at a time"]
  k8s --> app["🌐 Your App tab"]
```

<div class="grid grid-cols-3 gap-6 mt-8 text-lg">
<div class="card glow">🔄 <b>Rolling</b> · Lab 3<br><span class="muted">replace pods a few at a time</span></div>
<div class="card">🐤 <b>Canary</b> · Lab 4<br><span class="muted">try 1 pod first, check it, then go</span></div>
<div class="card">🔵🟢 <b>Blue-green</b><br><span class="muted">stand up a copy, flip traffic</span></div>
</div>

<!--
⏱ 0:53 · 1.5 min

- Harness pulls the manifests from the repo and the image from HAR, renders them, and applies them
- Rolling: Kubernetes swaps pods a few at a time. Fine, but every pod gets the new version, good or bad
- Canary is Lab 4. Blue-green is the other common strategy; the agent can set up either

**Say:** "Rolling is the default most teams use. Remember its weakness: if the new version is broken, every pod gets it. We fix that in Lab 4."

**Transition:** "Go deploy your app."
-->

---
layout: lab
lab: 3
minutes: 25
emoji: 🚀
---

# Deploy with the agent

1. **Ask AI** (new chat) for the environment `dev` and infrastructure `k8s_dev`
2. Then the service `showcase`
3. Then a **Deploy** stage after **Build**: rolling, with rollback
4. **Run** it, then open <Tab>Your App</Tab> 🎉

::watch::

- 🧩 How Harness fills in the image in `deploy/values.yaml`
- ☸️ 3 pods roll out, one at a time
- 🟢 The pod strip: **Build #** = your run number

<!--
⏱ 0:55 → 1:20 · 25 min hands-on

- Three prompts, all copy-paste; accept each one
- If Your App shows nothing, the deploy may still be rolling: wait for the stage to go green and refresh
- Fast finishers: change `version` in showcase.yaml, commit, run again, watch the strip
- At ~1:15 call 5 minutes; Skip by 1:20

**Say:** "When you see your app with your name on it, you've shipped. Twenty-five minutes."

**Transition (bring them back):** "Your app is live. Now: what happens when you ship a bad one?"
-->

---
layout: section
block: The outer loop
minutes: 4
emoji: 🛡️
---

# Ship safely: canary, health gates, automatic rollback

Catch a bad release in seconds, on one pod, before anyone notices.

<!--
⏱ 1:20 · Show block (4 min) · 15 s

- Running behind? Tell them now: in Lab 4, skip the good release and go straight to the bad one

**Say:** "This is the part most scripted pipelines can't do."
-->

---
clicks: 4
---

# A bad release, caught by a canary 🐤

<div class="grid grid-cols-[1.2fr_1fr] gap-10 mt-4 items-start">
<CanaryStrip :step="$clicks" mode="bad" from="1.2.0" to="1.3.0" />
<div class="text-xl">

<div :class="$clicks >= 1 ? '' : 'opacity-30'">1. 🐤 <b>Canary deploy</b>: one pod gets 1.3.0</div>
<div class="mt-3" :class="$clicks >= 2 ? '' : 'opacity-30'">2. 🩺 <b>Health check</b>: 20 calls to <code>/health</code></div>
<div class="mt-3" :class="$clicks >= 3 ? '' : 'opacity-30'">3. ↩️ <b>Fails → rollback</b>: delete the canary</div>
<div class="mt-3" :class="$clicks >= 4 ? '' : 'opacity-30'">4. 😴 Stable pods <b>never changed</b></div>
</div>
</div>

<!--
⏱ 1:20 · 2 min · 4 clicks

- Start: 3 pods on the good version
- Click 1: Canary deploy adds ONE pod with the new version, next to the old ones
- Click 2: Canary health check calls /health 20 times through the Service; the bad pod answers 503
- Click 3: the step fails, so Harness rolls back: deletes the canary. The stable pods never stopped serving
- Click 4: no page, no outage

**Say:** "Only the canary ever ran the bad version. Nobody got paged. Nobody had to decide to roll back: the pipeline did."

**Transition:** "Here's what that looks like in your app."
-->

---

# What you'll see ↩️

<div class="grid grid-cols-[1.6fr_1fr] gap-8 mt-2 items-center">
<img class="shot" src="/img/app-rollback.png" alt="The app announcing a rollback; the canary pod marked as failed">
<div>

**The pipeline:**

Canary deploy → Canary health check → Canary delete → Rolling deploy → Health check

**If anything fails:** canary delete + rolling rollback. Automatically. 🤖

<p class="muted mt-4">You'll ship 1.2.0 (good), then 1.3.0 with <code>healthy: false</code> (bad), then fix it with 1.3.1.</p>
</div>
</div>

<!--
⏱ 1:22 · 1.5 min

- The page polls /version every second: a canary pod shows up in the strip, gets marked ✕, then disappears, and a toast says it rolled back
- The bad release is simulated with `release.healthy: false` in showcase.yaml: /health returns 503 while /ready still says 200, so Kubernetes thinks it's fine. Only your health gate catches it
- Then Analyze Error on the failed run, and ship 1.3.1 to put it right
- Running behind? Skip the good release

**Say:** "Kubernetes thinks that pod is fine: it's ready, it's running. Your health check knows better. That's the gate."

**Transition:** "Go break production. Safely."
-->

---
layout: lab
lab: 4
minutes: 20
emoji: 🛡️
---

# Ship safely

1. **Ask AI** (new chat) to make **Deploy** a canary (copy the prompt)
2. Ship **1.2.0** ✅ watch the canary come and go
3. Ship **1.3.0** with `healthy: false` 💥 watch it roll back
4. **Analyze Error**, then fix it with **1.3.1**

::watch::

- 🐤 The canary pod in the strip at the bottom of <Tab>Your App</Tab>
- ✕ It's marked failed, then gone
- 🟢 The stable pods never change

<p class="hand mt-4">⏩ Behind? Skip step 2, go straight to the bad release</p>

<!--
⏱ 1:24 → 1:44 · 20 min hands-on

- Have the Your App tab open during the bad release: the strip is the payoff
- If someone's bad release goes green, check they set `release.healthy: false` and bumped the version
- At ~1:40 call it; Skip by 1:44

**Say:** "Ship a good one, then ship a bad one on purpose and watch the pipeline save you. Twenty minutes."

**Transition (bring them back):** "The agent can build and ship on its own now. So what stops it shipping something it shouldn't?"
-->

---
layout: section
block: Guardrails
minutes: 2
emoji: 👮
---

# Policy as code checks every change

Whoever made it. Person or agent.

<!--
⏱ 1:44 · Show block (2 min) · 10 s

**Say:** "Last piece of the outer loop: governance."
-->

---

# One rule, every pipeline

<div class="grid grid-cols-[1.25fr_1fr] gap-8 mt-2 items-start">

```python
package pipeline

# A Deployment stage passes if an Approval
# stage runs before it, or if its execution
# includes a Harness Approval step.
deny[msg] {
  some i
  stage := input.pipeline.stages[i].stage
  not approved(stage, i)
  msg := denial(stage)
}
```

<div class="text-xl">

- 🏛️ Your platform team writes it **once**
- ✅ Harness checks it on **every run**
- 🤖 The agent gets **no exemption**
- 🙅 You won't write Rego today. Just read the comment

<p class="hand mt-6">Policy as code is what makes an autonomous SDLC safe.</p>
</div>
</div>

<!--
⏱ 1:44 · 1.5 min

- The policy `deploy_needs_approval` ("Deploys need an approval") is already switched on in their project
- Their pipeline will FAIL before any stage starts; that's the lab, not a bug
- They read the policy in Project Settings → Policies, then ask the agent to add an "Approve release" stage
- OPA checks the agent's change exactly like a person's

**Say:** "The agent is fast, so the guardrails can't be optional. It has to follow the same rules your engineers do, and it can't talk its way around them."

**Transition:** "Your pipeline is about to get blocked. Go fix it."
-->

---
layout: lab
lab: 5
minutes: 10
emoji: 👮
---

# Guardrails

1. **Run** `showcase` → blocked 🚫 by policy
2. Read the rule: **Project Settings → Policies**
3. **Ask AI** to add an **Approve release** stage
4. Run again, **approve** it yourself, ship 🚀

::watch::

- 📜 The policy evaluation says exactly why
- 🧱 Build → **Approve release** → Deploy
- 🧾 Who approved? It's on the record

<!--
⏱ 1:46 → 1:56 · 10 min hands-on

- The block happens before any stage runs; point people at the policy evaluation in the run
- The approval: they're in All Project Users and the executor may approve, so they can approve their own
- Fast finishers: start the bonus

**Say:** "Get blocked, read why, fix it with one prompt. Ten minutes."

**Transition (bring them back):** "Let's look at what you built."
-->

---
layout: section
block: Wrap
minutes: 4
emoji: 🏁
---

# What you built in 2 hours

<!--
⏱ 1:56 · Wrap (4 min) · 10 s
-->

---

# From a commit to a safe release 🎉

```mermaid
flowchart LR
  pr["📝 PR + AI summary"] --> build["🏗️ Build<br/>tests · image to HAR"]
  build --> approve["👮 Approve release"]
  approve --> canary["🐤 Canary + health gate"]
  canary --> roll["🚀 Rolling deploy"]
  canary -.-> back["↩️ Auto rollback"]
```

<div class="grid grid-cols-3 gap-6 mt-8 text-lg">
<div class="card">🤖 <b>The agent</b> wrote every pipeline change</div>
<div class="card">✅ <b>You</b> reviewed and accepted each one</div>
<div class="card">🧾 <b>The audit trail</b> shows who did what</div>
</div>

<!--
⏱ 1:56 · 1.5 min

- Recap left to right: PR, CI, approval, canary, rollback; the agent wrote all of it
- Outer loop: safe release, automatic rollback, policy on every change
- The audit trail (bonus lab) lists every change under their name

**Say:** "You built in two hours what usually takes a platform team weeks, and every change has a human's name on it."

**Transition:** "So what would this look like for your team?"
-->

---
src: ./customer/wrap.md
---

---

# Keep going 🎁

<div class="grid grid-cols-2 gap-8 mt-4">
<div>

### Bonus lab · in your sandbox now

- 🧾 Find your changes in the **Audit Trail**
- 💬 Ask the agent to **explain** your pipeline
- ➕ Ask it to **extend** it
- ⚡ Add a **Ship on commit** trigger

</div>
<div>

### After today

- 🔁 Try it on one of your real services
- 🏛️ Bring your platform team: policy, templates
- 🙋 Questions? Your Harness team is here

</div>
</div>

<!--
⏱ 1:58 · 1 min

- The sandbox stays up for the rest of the session; the bonus lab has no Check, it's free play
- Ask who wants a follow-up on their own services

**Say:** "Your lab's still running. Try the bonus: add a trigger and every commit ships itself, safely."

**Transition:** "Thank you."
-->

---
layout: end
---

# Thank you 🙌

Now go ship something.

<!--
⏱ 2:00

- Thank people; point to the bonus lab and the follow-up
-->
