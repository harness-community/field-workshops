---
slug: logging-in
id: 3e8qcltb18ox
type: challenge
title: "\U0001F44B Welcome: Log In & Meet QuickSend"
teaser: Log in to your Harness project and see QuickSend running on its safe default
notes:
- type: text
  contents: "<div style=\"max-width: min(92%, 960px); margin: 3vh auto; text-align:
    left; line-height: 1.5;\">\n  <div style=\"display: flex; align-items: center;
    gap: 10px; font-weight: 700; font-size: 1.2em;\">\n    <img src=\"https://raw.githubusercontent.com/harness-community/field-workshops/harness-se/assets/modules/harness.png\"
    width=\"35\"> harness\n  </div>\n  <h1 style=\"font-size: clamp(1.4em, 3.2vw,
    1.8em); line-height: 1.15; margin: .3em 0 .6em;\">Feature Management &amp; Experimentation
    Workshop</h1>\n  <p style=\"margin: 0 0 .4em;\">In the next 90–120 minutes you'll
    separate <strong>deploy</strong> from <strong>release</strong> on a live app:</p>\n
    \ <ul style=\"list-style: none; padding: 0; margin: 0 0 1em; line-height: 1.7;\">\n
    \   <li>\U0001F3AF Ship dark behind a flag, target specific users, and restyle
    the UI live</li>\n    <li>\U0001F6A6 Roll out 50/50 with sticky bucketing, then
    pull the 2 a.m. kill switch</li>\n    <li>\U0001F4CA Measure conversion and guardrails
    in a statistical A/B experiment</li>\n    <li>\U0001F916 Use Harness AI to wire
    a Metric Check release gate that kills a bad build automatically</li>\n  </ul>\n
    \ <p><strong>Your sandbox takes a few minutes to set up. Hang tight.</strong></p>\n</div>"
tabs:
- id: 9euqxn1osauq
  title: Harness
  type: browser
  hostname: harness
- id: bzaxc5ouh9iq
  title: QuickSend
  type: service
  hostname: sandbox
  path: /
  port: 30080
- id: g8l0mofkjgna
  title: Live Results
  type: service
  hostname: sandbox
  path: /results
  port: 30080
- id: uynjgm879b2q
  title: Lab Credentials
  type: service
  hostname: sandbox
  path: /credential_tab.html
  port: 8000
- id: nyydrxefqjhs
  title: Harness (new window)
  type: website
  url: https://app.harness.io/ng/account/UL037itkT6SA3IDdIIXWcQ/main-dashboard
  new_window: true
difficulty: basic
timelimit: 600
enhanced_loading: null
---

<style type="text/css" rel="stylesheet">
hr.cyan { background-color: cyan; color: cyan; height: 2px; margin-bottom: -10px; }
h2.cyan { color: cyan; }
</style><h2 class="cyan">Welcome: Log In & Meet QuickSend</h2>
<hr class="cyan">
<br>

Most teams treat **deploying code** and **releasing a feature** as the same event — so the only way to find out whether a redesign works is to ship it to 100% of users and watch the support queue.

In your sandbox, **QuickSend** — a bank's send-money web app — is already deployed and connected to Harness Feature Management & Experimentation (FME). Both the old **Classic** transfer form and a new one-tap **QuickSend** redesign are in the running code behind one feature flag: `quicksend_redesign`.

Sign in to Harness
===

| | |
| ----- | ----- |
| **Username** |<pre>`[[ Instruqt-Var key="HARNESS_USER" hostname="sandbox" ]]`</pre>|
| **Password** |<pre>`[[ Instruqt-Var key="HARNESS_PWD" hostname="sandbox" ]]`</pre>|
| **Project** |<pre>`[[ Instruqt-Var key="HARNESS_PRJ_ID" hostname="sandbox" ]]`</pre>|

> [!NOTE]
> Your credentials are always on the [button label="Lab Credentials" variant="success"](tab-3) tab.
> If the embedded browser feels cramped, open [button label="Harness (new window)" variant="success"](tab-4).
> If it says you're not authorized, your browser is signed in to another Harness account — open the link in a private/incognito window.

1) In the [button label="Harness" variant="success"](tab-0) tab, click **Single sign-on** and log in with the credentials above \
   ![](https://raw.githubusercontent.com/harness-community/field-workshops/harness-se/assets/images/sso_login.png)
2) Click **Select a Project** and pick `[[ Instruqt-Var key="HARNESS_PRJ_ID" hostname="sandbox" ]]` \
   ![](https://raw.githubusercontent.com/harness-community/field-workshops/harness-se/assets/images/platform_project_selection.png)

Meet QuickSend (and its safe default)
===

1) Open the [button label="QuickSend" variant="success"](tab-1) tab
2) Notice you're seeing **Acme Bank Online Banking — Pay a Person** (the **Classic** 4-field form)
3) Look at the footer at the bottom of the page:
   - It says `You're on Classic · quicksend_redesign: off`
   - It shows your **user id** (for example `u-4a8c19`) — remember where that is; you'll target it in Lab 1
4) Try completing the task (**Send $20 to Alex Kim**) to feel how many clicks the Classic form takes

> [!NOTE]
> **Why didn't the app crash when `quicksend_redesign` doesn't exist in Harness yet?**
> The FME SDK evaluates rules in your app's own memory. When a flag doesn't exist yet (or if FME were unreachable at startup), `getTreatmentWithConfig` immediately returns `"control"`, and the app safely serves **Classic**. That's how you merge new code to production **dark** before anyone creates the flag.

Click **Check** to continue.
