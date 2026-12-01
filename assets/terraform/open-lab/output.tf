output "repo_git_urls" {
  value = { for k, r in harness_platform_repo.app : k => r.git_url }
}

output "har_registry_url" {
  value = harness_platform_har_registry.lab.url
}

// <host>/<account>/<registry>: append /<image> for a full image path
output "registry" {
  value = local.har_prefix
}

output "har_host" {
  value = local.har_host
}

// setup-sandbox turns this into an image pull secret in the student's namespace
output "har_token" {
  value     = harness_platform_token.har.value
  sensitive = true
}
