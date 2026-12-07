# ============================================
# ECS Cluster Configuration
# ============================================

resource "aws_ecs_cluster" "main" {
  name = "${local.name_prefix}-Cluster"

  setting {
    name  = "containerInsights"
    value = "disabled"
  }

  configuration {}

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-Cluster"
    }
  )

  lifecycle {
    prevent_destroy = true
    ignore_changes  = [configuration]
  }
}

# ECS Cluster Capacity Providers
resource "aws_ecs_cluster_capacity_providers" "main" {
  cluster_name = aws_ecs_cluster.main.name

  capacity_providers = ["FARGATE", "FARGATE_SPOT"]

  default_capacity_provider_strategy {
    capacity_provider = "FARGATE"
    weight            = 1
    base              = 0
  }

  lifecycle {
    prevent_destroy = true
  }
}
