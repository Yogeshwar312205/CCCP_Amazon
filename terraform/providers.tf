provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "CCCP-Amazon"
      ManagedBy   = "Terraform"
      Environment = var.environment
      Owner       = "DevOps-Team"
    }
  }
}
