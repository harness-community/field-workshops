# Harness Open Lab

A four-hour Instruqt track with one challenge and no steps: here's your environment, do
stuff with Harness. Use it for SE practice and demo prep, or for impromptu, freestyle
customer training.

The lifecycle scripts exist only to make sure the sandbox comes up clean. There are no
checks or solves. `track_scripts/setup-sandbox` fails the launch if anything isn't ready, so
the nightly `instruqt track test` catches a broken launch before a student does.

## What a student gets

- A Harness project (`openlab<suffix>`) in the workshop account, with the student as admin
- k3s on the sandbox VM, a delegate in the student's namespace, and the `workshop_k8s` connector
- A HAR registry, the `har` Docker connector and `har_token` secret, and a `har-pull` image pull
  secret on the namespace's `default` service account
- Project variables `registry`, `namespace`, `delegate` and `sandbox_id`
- The `guardrails` OPA policy set (approval before deploy), created disabled
- Four Harness Code repos, each with a fixed NodePort and an Instruqt tab:

| Repo | Source | NodePort |
|------|--------|----------|
| `sda-showcase` | [`se-workshop-sda/assets/app`](../se-workshop-sda/assets/app) | 30080 |
| `harness-doom` | [scarolan/harness-doom](https://github.com/scarolan/harness-doom) | 30666 |
| `harness-lemmings` | [scarolan/harness-lemmings](https://github.com/scarolan/harness-lemmings) | 30667 |
| `java-demo` | [`assets/apps/java-demo`](assets/apps/java-demo) | 30081 |

Setup clones DOOM and Lemmings from GitHub at launch, drops their `.harness/` pipeline and
Service YAML (they point at another account), and pins each chart's NodePort.

## Layout

- `instruqt-track/`: the track (`se-workshop-open-lab` in `harness-se`)
- `assets/apps/java-demo/`: the Java app
- `../assets/terraform/open-lab/`: everything in the project except the repo contents
