# ============================================
# ECR Repository Configuration
# ============================================

# Frontend Repository
resource "aws_ecr_repository" "frontend" {
  name                 = "cccp-amazon-client"
  image_tag_mutability = "MUTABLE"

  image_scanning_configuration {
    scan_on_push = false
  }

  encryption_configuration {
    encryption_type = "AES256"
  }

  tags = merge(
    local.common_tags,
    {
      Name        = "cccp-amazon-client"
      Application = "Frontend"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}

# Backend Repository
resource "aws_ecr_repository" "backend" {
  name                 = "cccp-amazon-server"
  image_tag_mutability = "MUTABLE"

  image_scanning_configuration {
    scan_on_push = false
  }

  encryption_configuration {
    encryption_type = "AES256"
  }

  tags = merge(
    local.common_tags,
    {
      Name        = "cccp-amazon-server"
      Application = "Backend"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}
