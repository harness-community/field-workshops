// Open Lab: what each student's project starts with. Everything a pipeline needs to point
// at, and no pipelines, services or environments: building those is the lab.

// ---------------------------------------------------------------------------------------
// Harness Code repos, created empty; setup-sandbox pushes an app into each
// ---------------------------------------------------------------------------------------
resource "harness_platform_repo" "app" {
  for_each       = local.repos
  identifier     = each.key
  org_id         = var.org_id
  project_id     = var.project_id
  default_branch = "main"
  description    = each.value
  readme         = false
}

// ---------------------------------------------------------------------------------------
// Kubernetes: the student's namespace on the sandbox VM's k3s, through their delegate
// ---------------------------------------------------------------------------------------
resource "harness_platform_connector_kubernetes" "workshop_k8s" {
  identifier  = "workshop_k8s"
  name        = "Workshop K8s"
  org_id      = var.org_id
  project_id  = var.project_id
  description = "Your namespace (${var.namespace}) on the sandbox's Kubernetes cluster"

  inherit_from_delegate {
    delegate_selectors = [var.delegate_selector]
  }
}

// ---------------------------------------------------------------------------------------
// Harness Artifact Registry. Identifiers are account-wide, so it's named for the project.
// ---------------------------------------------------------------------------------------
resource "harness_platform_har_registry" "lab" {
  identifier   = var.project_id
  description  = "Images built by your pipelines"
  space_ref    = local.scope
  parent_ref   = local.scope
  package_type = "DOCKER"

  config {
    type = "VIRTUAL"
  }
}

// A project-scoped service account token for pushing and pulling images, so the
// workshop's admin PAT never lands in a student-visible secret
resource "harness_platform_service_account" "har" {
  identifier  = "har_robot"
  name        = "HAR robot"
  email       = "har_robot@service.harness.io"
  description = "Pushes and pulls images in your registry"
  account_id  = var.account_id
  org_id      = var.org_id
  project_id  = var.project_id
}

resource "harness_platform_role_assignments" "har" {
  org_id                    = var.org_id
  project_id                = var.project_id
  resource_group_identifier = "_all_project_level_resources"
  role_identifier           = "_project_admin"
  principal {
    identifier = harness_platform_service_account.har.identifier
    type       = "SERVICE_ACCOUNT"
  }
}

resource "harness_platform_apikey" "har" {
  identifier  = "har_robot_key"
  name        = "HAR robot key"
  parent_id   = harness_platform_service_account.har.identifier
  apikey_type = "SERVICE_ACCOUNT"
  account_id  = var.account_id
  org_id      = var.org_id
  project_id  = var.project_id
}

resource "harness_platform_token" "har" {
  identifier  = "har_robot_token"
  name        = "HAR robot token"
  parent_id   = harness_platform_service_account.har.identifier
  apikey_id   = harness_platform_apikey.har.identifier
  apikey_type = "SERVICE_ACCOUNT"
  account_id  = var.account_id
  org_id      = var.org_id
  project_id  = var.project_id

  depends_on = [harness_platform_role_assignments.har]
}

resource "harness_platform_secret_text" "har_token" {
  identifier                = "har_token"
  name                      = "har_token"
  description               = "Token for the Harness Artifact Registry"
  org_id                    = var.org_id
  project_id                = var.project_id
  secret_manager_identifier = "harnessSecretManager"
  value_type                = "Inline"
  value                     = harness_platform_token.har.value
}

// Docker connector to HAR, for CI to push and Services to pull
resource "harness_platform_connector_docker" "har" {
  identifier          = "har"
  name                = "Harness Artifact Registry"
  org_id              = var.org_id
  project_id          = var.project_id
  description         = "Your registry: ${local.har_prefix}"
  type                = "Other"
  url                 = "https://${local.har_host}"
  execute_on_delegate = false

  credentials {
    username     = "harness"
    password_ref = harness_platform_secret_text.har_token.identifier
  }
}

// ---------------------------------------------------------------------------------------
// Project variables, so pipelines can say <+variable.registry>/harness-doom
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

resource "harness_platform_variables" "registry" {
  identifier  = "registry"
  name        = "registry"
  description = "Your HAR registry (<host>/<account>/<registry>); add /<image>:<tag> for an image"
  org_id      = var.org_id
  project_id  = var.project_id
  type        = "String"
  spec {
    value_type  = "FIXED"
    fixed_value = local.har_prefix
  }
}

resource "harness_platform_variables" "namespace" {
  identifier  = "namespace"
  name        = "namespace"
  description = "Your Kubernetes namespace: the delegate can only deploy here"
  org_id      = var.org_id
  project_id  = var.project_id
  type        = "String"
  spec {
    value_type  = "FIXED"
    fixed_value = var.namespace
  }
}

resource "harness_platform_variables" "delegate" {
  identifier  = "delegate"
  name        = "delegate"
  description = "Your delegate's selector"
  org_id      = var.org_id
  project_id  = var.project_id
  type        = "String"
  spec {
    value_type  = "FIXED"
    fixed_value = var.delegate_selector
  }
}

// ---------------------------------------------------------------------------------------
// An OPA policy to play with: created disabled, so nothing is enforced until you switch it on
// ---------------------------------------------------------------------------------------
resource "harness_platform_policy" "deploy_needs_approval" {
  identifier  = "deploy_needs_approval"
  name        = "Deploys need an approval"
  description = "Every Deployment stage needs a human approval first"
  org_id      = var.org_id
  project_id  = var.project_id
  rego        = file("${path.module}/policies/deploy_needs_approval.rego")
}

resource "harness_platform_policyset" "guardrails" {
  identifier  = "guardrails"
  name        = "Guardrails"
  description = "Off to start with. Switch it on to require approvals before deploys."
  org_id      = var.org_id
  project_id  = var.project_id
  action      = "onrun"
  type        = "pipeline"
  enabled     = false

  policy_references {
    identifier = harness_platform_policy.deploy_needs_approval.identifier
    severity   = "error"
  }
}
