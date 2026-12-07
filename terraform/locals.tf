# ============================================
# Local Values
# ============================================

locals {
  # Common naming prefix
  name_prefix = var.project_name

  # Subnet CIDR blocks (must match existing)
  public_subnet_cidrs  = ["10.0.0.0/20", "10.0.16.0/20"]
  private_subnet_cidrs = ["10.0.128.0/20", "10.0.144.0/20"]

  # Existing resource identifiers (for import)
  vpc_id = "vpc-0917e9782a133e9df"

  subnet_ids = {
    public_1  = "subnet-0edf212ff0ecede80"
    public_2  = "subnet-01bbd4a84d9636351"
    private_1 = "subnet-038a7dc18476ef1f3"
    private_2 = "subnet-01d11e8635473215c"
  }

  # GitHub OIDC configuration
  github_oidc_url        = "token.actions.githubusercontent.com"
  github_oidc_thumbprint = "ab9d0263244dd0326eb67015705a667e79cfe998"
  github_repo_full       = "repo:${var.github_org}/${var.github_repo}:ref:refs/heads/${var.github_branch}"

  # Common tags
  common_tags = merge(
    var.common_tags,
    {
      Environment = var.environment
      Terraform   = "true"
    }
  )
}
