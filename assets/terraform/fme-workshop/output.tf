output "repo_git_url" {
  value = harness_platform_repo.quicksend.git_url
}

output "quicksend_url" {
  value = harness_platform_variables.quicksend_url.spec[0].fixed_value
}
