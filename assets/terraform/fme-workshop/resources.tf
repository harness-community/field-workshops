// FME workshop: project-scoped Harness resources for QuickSend.
// FME environments, SDK keys and pre-created metrics are provisioned via the FME API in setup-sandbox.

// ---------------------------------------------------------------------------------------
// Harness Code repo. Seeded with the QuickSend source so students can inspect src/server.js.
// ---------------------------------------------------------------------------------------
resource "harness_platform_repo" "quicksend" {
  identifier     = var.repo_id
  org_id         = var.org_id
  project_id     = var.project_id
  default_branch = "main"
  description    = "quicksend: the send-money app wired to Harness FME"
  readme         = false
}

// ---------------------------------------------------------------------------------------
// Kubernetes: the student's namespace on the sandbox k3s cluster, through their delegate
// ---------------------------------------------------------------------------------------
resource "harness_platform_connector_kubernetes" "workshop_k8s" {
  identifier  = "workshop_k8s"
  name        = "Workshop K8s"
  org_id      = var.org_id
  project_id  = var.project_id
  description = "Your namespace (${var.namespace}) on the sandbox cluster"

  inherit_from_delegate {
    delegate_selectors = [var.delegate_selector]
  }
}

// ---------------------------------------------------------------------------------------
// Project variables
// ---------------------------------------------------------------------------------------
resource "harness_platform_variables" "sandbox_id" {
  identifier = "sandbox_id"
  name       = "sandbox_id"
  org_id     = var.org_id
  project_id = var.project_id
  type       = "String"
  spec {
    value_type  = "FIXED"
    fixed_value = lower(var.instruqt_sandbox_id)
  }
}

resource "harness_platform_variables" "fme_environment" {
  identifier  = "fme_environment"
  name        = "fme_environment"
  description = "UUID of your Production FME environment"
  org_id      = var.org_id
  project_id  = var.project_id
  type        = "String"
  spec {
    value_type  = "FIXED"
    fixed_value = var.fme_env_id
  }
}

resource "harness_platform_variables" "quicksend_url" {
  identifier  = "quicksend_url"
  name        = "quicksend_url"
  description = "In-cluster URL of the QuickSend service"
  org_id      = var.org_id
  project_id  = var.project_id
  type        = "String"
  spec {
    value_type  = "FIXED"
    fixed_value = "http://quicksend.${var.namespace}.svc.cluster.local:8080"
  }
}
