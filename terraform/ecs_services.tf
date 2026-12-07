# ============================================
# ECS Services Configuration
# ============================================
# NOTE: Task definitions are managed by GitHub Actions CI/CD
# This file manages only the ECS services, not task definitions

# ============================================
# Frontend ECS Service
# ============================================

resource "aws_ecs_service" "frontend" {
  name             = "${local.name_prefix}-Frontend-service"
  cluster          = aws_ecs_cluster.main.id
  launch_type      = "FARGATE"
  platform_version = "LATEST"

  # Task definition is managed externally by GitHub Actions
  # Reference the latest revision of the task family
  task_definition = "${local.name_prefix}-Frontend"

  desired_count                      = var.ecs_frontend_desired_count
  deployment_maximum_percent         = 200
  deployment_minimum_healthy_percent = 100
  health_check_grace_period_seconds  = 0

  scheduling_strategy = "REPLICA"

  # Keep AZ rebalancing enabled (matches existing AWS configuration)
  availability_zone_rebalancing = "ENABLED"

  enable_ecs_managed_tags = false # Preserve existing AWS value (false)
  propagate_tags          = "NONE"
  enable_execute_command  = false

  network_configuration {
    subnets = [
      aws_subnet.public_1.id,
      aws_subnet.public_2.id
    ]
    security_groups  = [aws_security_group.ecs.id]
    assign_public_ip = true
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.frontend.arn
    container_name   = "client"
    container_port   = 80
  }

  deployment_controller {
    type = "ECS"
  }

  tags = merge(
    local.common_tags,
    {
      Name        = "${local.name_prefix}-Frontend-service"
      Application = "Frontend"
    }
  )

  lifecycle {
    prevent_destroy = true
    ignore_changes = [
      # Ignore task definition changes - managed by GitHub Actions
      task_definition,
      # Ignore desired count if manually scaled
      desired_count
    ]
  }

  depends_on = [
    aws_lb_listener.http,
    aws_iam_role.ecs_task_execution
  ]
}

# ============================================
# Backend ECS Service
# ============================================

resource "aws_ecs_service" "backend" {
  name             = "${local.name_prefix}-Backend-service-qd0nfiny"
  cluster          = aws_ecs_cluster.main.id
  launch_type      = "FARGATE"
  platform_version = "LATEST"

  # Task definition is managed externally by GitHub Actions
  # Reference the latest revision of the task family
  task_definition = "${local.name_prefix}-Backend"

  desired_count                      = var.ecs_backend_desired_count
  deployment_maximum_percent         = 200
  deployment_minimum_healthy_percent = 100
  health_check_grace_period_seconds  = 0

  scheduling_strategy = "REPLICA"

  # Keep AZ rebalancing enabled (matches existing AWS configuration)
  availability_zone_rebalancing = "ENABLED"

  enable_ecs_managed_tags = true
  propagate_tags          = "NONE"
  enable_execute_command  = false

  network_configuration {
    subnets = [
      aws_subnet.public_1.id,
      aws_subnet.public_2.id
    ]
    security_groups  = [aws_security_group.ecs.id]
    assign_public_ip = true
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.backend.arn
    container_name   = "server"
    container_port   = 5000
  }

  deployment_controller {
    type = "ECS"
  }

  tags = merge(
    local.common_tags,
    {
      Name        = "${local.name_prefix}-Backend-service"
      Application = "Backend"
    }
  )

  lifecycle {
    prevent_destroy = true
    ignore_changes = [
      # Ignore task definition changes - managed by GitHub Actions
      task_definition,
      # Ignore desired count if manually scaled
      desired_count
    ]
  }

  depends_on = [
    aws_lb_listener.http,
    aws_iam_role.ecs_task_execution
  ]
}
