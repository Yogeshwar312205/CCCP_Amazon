# ============================================
# CloudWatch Log Groups Configuration
# ============================================

# Frontend Log Group
resource "aws_cloudwatch_log_group" "frontend" {
  name              = "/ecs/cccp-amazon-client"
  retention_in_days = 0 # 0 = unlimited retention (preserve existing)

  tags = merge(
    local.common_tags,
    {
      Name        = "/ecs/cccp-amazon-client"
      Application = "Frontend"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}

# Backend Log Group
resource "aws_cloudwatch_log_group" "backend" {
  name              = "/ecs/cccp-amazon-server"
  retention_in_days = 0 # 0 = unlimited retention (preserve existing)

  tags = merge(
    local.common_tags,
    {
      Name        = "/ecs/cccp-amazon-server"
      Application = "Backend"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}
