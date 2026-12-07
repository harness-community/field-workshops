---
slug: open-lab
id: cb05qxeayjlu
type: challenge
title: "\U0001F9EA Open Lab"
teaser: Your own Harness project, cluster and apps. No script; do stuff with Harness.
notes:
- type: text
  contents: "<div style=\"max-width: min(92%, 960px); margin: 3vh auto; text-align:
    left; line-height: 1.5;\">\n  <div style=\"display: flex; align-items: center;
    gap: 10px; font-weight: 700; font-size: 1.2em;\">\n    <img src=\"https://raw.githubusercontent.com/harness-community/field-workshops/harness-se/assets/modules/harness.png\"
    width=\"35\"> harness\n  </div>\n  <h1 style=\"font-size: clamp(1.4em, 3.2vw,
    1.8em); line-height: 1.15; margin: .3em 0 .6em;\">Harness Open Lab</h1>\n  <p
    style=\"margin: 0 0 .4em;\">Six hours, one sandbox, no script. You'll get:</p>\n
    \ <ul style=\"list-style: none; padding: 0; margin: 0 0 1em; line-height: 1.7;\">\n
    \   <li>\U0001F3D7️ Your own Harness project, with you as admin</li>\n    <li>☸️
    A Kubernetes cluster with a delegate already connected</li>\n    <li>\U0001F4E6
    An artifact registry, wired up to push and pull</li>\n    <li>\U0001F3AE Four
    apps to build and ship: a Go web app, DOOM, Lemmings and a Java service</li>\n
    \ </ul>\n  <p><strong>Your sandbox takes a few minutes to set up. Hang tight.</strong></p>\n</div>"
tabs:
- id: 1dwvvorlfhnq
  title: Harness
  type: browser
  hostname: harness
- id: hvplqpiujuaz
  title: Lab Credentials
  type: service
  hostname: sandbox
  path: /credential_tab.html
  port: 8000
- id: 4pympak2j3uz
  title: Showcase
  type: service
  hostname: sandbox
  port: 30080
- id: x8qvh66jb8my
  title: DOOM
  type: service
  hostname: sandbox
  port: 30666
- id: p9irxdex0f9x
  title: Lemmings
  type: service
  hostname: sandbox
  port: 30667
- id: xz9curz0tz1p
  title: Java Demo
  type: service
  hostname: sandbox
  port: 30081
- id: wusahncawo4v
  title: Harness (new window)
  type: website
  url: https://app.harness.io/ng/account/UL037itkT6SA3IDdIIXWcQ/main-dashboard
  new_window: true
difficulty: basic
timelimit: 21600
enhanced_loading: null
---

<style type="text/css" rel="stylesheet">
hr.cyan { background-color: cyan; color: cyan; height: 2px; margin-bottom: -10px; }
h2.cyan { color: cyan; }
</style><h2 class="cyan">Welcome to the Open Lab</h2>
<hr class="cyan">
<br>

There's nothing to follow here. You have six hours and a Harness project of your own, so
build whatever you like. Everything below is already set up and working.

> [!IMPORTANT]
> If the lab sits idle for 30 minutes, the sandbox shuts down and your project goes with it.

Log in
===

| | |
| ----- | ----- |
| **Username** |<pre>`[[ Instruqt-Var key="HARNESS_USER" hostname="sandbox" ]]`</pre>|
| **Password** |<pre>`[[ Instruqt-Var key="HARNESS_PWD" hostname="sandbox" ]]`</pre>|
| **Project** |<pre>`[[ Instruqt-Var key="HARNESS_PRJ_ID" hostname="sandbox" ]]`</pre>|

In the [button label="Harness" variant="success"](tab-0) tab, click **Single sign-on**, log in,
then pick your project under **Select a Project**.

> [!NOTE]
> Your credentials are also on the [button label="Lab Credentials" variant="success"](tab-1) tab.
> If the embedded browser misbehaves, use [button label="Harness (new window)" variant="success"](tab-6).
> If it says you're not authorized, you're already signed in to Harness as someone else: open
> the link in a private/incognito window.

Your apps
===

Each app is a Harness Code repo in your project with a Dockerfile and Kubernetes manifests. Its
tab shows an error until you deploy it; refresh the tab once you have.

| Repo | What it is | Tab | NodePort |
|------|------------|-----|----------|
| `sda-showcase` | Go web app: a live stock ticker or LED billboard, branded by `showcase.yaml`. K8s manifests with a values file in `deploy/` | [button label="Showcase"](tab-2) | 30080 |
| `harness-doom` | DOOM (1993 shareware) compiled to WebAssembly, on nginx. Helm chart in `helm/harness-doom` | [button label="DOOM"](tab-3) | 30666 |
| `harness-lemmings` | Lemmings (1991) via js-dos, on nginx. Helm chart in `helm/harness-lemmings` | [button label="Lemmings"](tab-4) | 30667 |
| `java-demo` | Java 25 + Javalin with JUnit tests and JaCoCo coverage. Helm chart in `helm/demo-app` | [button label="Java Demo"](tab-5) | 30081 |

> [!NOTE]
> The games want a big window. If one is cramped or won't load in its tab, use the tab's
> open-in-new-window button.

What's already in your project
===

| Thing | Identifier | Notes |
|-------|-----------|-------|
| Kubernetes connector | `workshop_k8s` | Your namespace on the sandbox's cluster, through your delegate |
| Delegate | `[[ Instruqt-Var key="DELEGATE" hostname="sandbox" ]]` | Runs in your cluster and is already connected |
| Namespace | `[[ Instruqt-Var key="NAMESPACE" hostname="sandbox" ]]` | The delegate can only deploy here, so use it in your infrastructure definitions |
| Artifact registry | `[[ Instruqt-Var key="HARNESS_PRJ_ID" hostname="sandbox" ]]` | `[[ Instruqt-Var key="REGISTRY" hostname="sandbox" ]]` |
| Docker connector | `har` | Pushes to and pulls from your registry. In an artifact source, the image path is `[[ Instruqt-Var key="IMAGE_PREFIX" hostname="sandbox" ]]/<image>` |
| Secret | `har_token` | The registry token behind `har` |
| Pull secret | `har-pull` | Already on your namespace's `default` service account, so pods pull from your registry with no extra setup |
| Project variables | `registry`, `namespace`, `delegate`, `sandbox_id` | For example, `<+variable.registry>/harness-doom:<+pipeline.sequenceId>` |
| OPA policy set | `guardrails` | Requires an approval before any deploy. It's **off**: switch it on under Project Settings → Policies |

CI builds can run on Harness Cloud with no setup, or on your cluster through `workshop_k8s`.

When you're done, click **Finish**. Your project and everything in it are deleted when the lab ends.
