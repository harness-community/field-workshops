provider "harness" {
  endpoint         = var.harness_endpoint
  account_id       = var.account_id
  platform_api_key = var.api_key
}

locals {
  scope = "${var.account_id}/${var.org_id}/${var.project_id}"
  // The registry's url is authoritative: pkg.harness.io/<account>/<registry> on app.harness.io,
  // a different shape on vanity-domain accounts
  har_prefix = trimprefix(harness_platform_har_registry.lab.url, "https://")
  har_host   = split("/", local.har_prefix)[0]

  // One Harness Code repo per app. setup-sandbox pushes each app into its repo over git.
  repos = {
    "sda-showcase"     = "Go web app: a live trading-desk ticker or LED billboard (NodePort 30080)"
    "harness-doom"     = "DOOM (1993 shareware) compiled to WebAssembly, served by nginx (NodePort 30666)"
    "harness-lemmings" = "Lemmings (1991) in the browser via js-dos, served by nginx (NodePort 30667)"
    "java-demo"        = "Java 25 + Javalin service with JUnit tests and JaCoCo coverage (NodePort 30081)"
  }
}
