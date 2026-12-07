# ============================================
# Terraform Import Blocks
# ============================================
# This file contains import blocks for existing AWS resources
# These will be used in Phase 5 to import resources into Terraform state
# DO NOT APPLY until all resources are properly configured

# ============================================
# Network Resources
# ============================================

import {
  to = aws_vpc.main
  id = "vpc-0917e9782a133e9df"
}

import {
  to = aws_subnet.public_1
  id = "subnet-0edf212ff0ecede80"
}

import {
  to = aws_subnet.public_2
  id = "subnet-01bbd4a84d9636351"
}

import {
  to = aws_subnet.private_1
  id = "subnet-038a7dc18476ef1f3"
}

import {
  to = aws_subnet.private_2
  id = "subnet-01d11e8635473215c"
}

import {
  to = aws_internet_gateway.main
  id = "igw-0a6d08b9ad1bf91a1"
}

import {
  to = aws_route_table.public
  id = "rtb-003fd08f83e9480f6"
}

import {
  to = aws_route_table.private_1
  id = "rtb-0fb72b61ca5b909f6"
}

import {
  to = aws_route_table.private_2
  id = "rtb-06ea7d098c83887d1"
}

import {
  to = aws_route.public_internet
  id = "rtb-003fd08f83e9480f6_0.0.0.0/0"
}

import {
  to = aws_route_table_association.public_1
  id = "subnet-0edf212ff0ecede80/rtb-003fd08f83e9480f6"
}

import {
  to = aws_route_table_association.public_2
  id = "subnet-01bbd4a84d9636351/rtb-003fd08f83e9480f6"
}

import {
  to = aws_route_table_association.private_1
  id = "subnet-038a7dc18476ef1f3/rtb-0fb72b61ca5b909f6"
}

import {
  to = aws_route_table_association.private_2
  id = "subnet-01d11e8635473215c/rtb-06ea7d098c83887d1"
}

import {
  to = aws_vpc_endpoint.s3
  id = "vpce-0abbbe58c2b1995ab"
}

import {
  to = aws_security_group.alb
  id = "sg-0afb251298ff5b3bf"
}

import {
  to = aws_security_group.ecs
  id = "sg-02d3fa43801dbce95"
}

import {
  to = aws_security_group.rds
  id = "sg-00ff9c29d6730199b"
}

# ============================================
# Load Balancer Resources
# ============================================

import {
  to = aws_lb_target_group.frontend
  id = "arn:aws:elasticloadbalancing:ap-south-1:463605761271:targetgroup/CCCP-Amazon-Frontend-TG/2087634b8d132504"
}

import {
  to = aws_lb_target_group.backend
  id = "arn:aws:elasticloadbalancing:ap-south-1:463605761271:targetgroup/CCCP-Amazon-Backend-TG/d32463bbbf40a6f1"
}

import {
  to = aws_lb.main
  id = "arn:aws:elasticloadbalancing:ap-south-1:463605761271:loadbalancer/app/CCCP-Amazon-ALB/58852597e80a73bc"
}

import {
  to = aws_lb_listener.http
  id = "arn:aws:elasticloadbalancing:ap-south-1:463605761271:listener/app/CCCP-Amazon-ALB/58852597e80a73bc/41d9d84ec0cc5016"
}

import {
  to = aws_lb_listener_rule.api
  id = "arn:aws:elasticloadbalancing:ap-south-1:463605761271:listener-rule/app/CCCP-Amazon-ALB/58852597e80a73bc/41d9d84ec0cc5016/960768855b2e9593"
}

import {
  to = aws_lb_listener_rule.uploads
  id = "arn:aws:elasticloadbalancing:ap-south-1:463605761271:listener-rule/app/CCCP-Amazon-ALB/58852597e80a73bc/41d9d84ec0cc5016/671c5f9feabd64f4"
}

# ============================================
# ECR Resources
# ============================================

import {
  to = aws_ecr_repository.frontend
  id = "cccp-amazon-client"
}

import {
  to = aws_ecr_repository.backend
  id = "cccp-amazon-server"
}

# ============================================
# IAM Resources
# ============================================

import {
  to = aws_iam_openid_connect_provider.github
  id = "arn:aws:iam::463605761271:oidc-provider/token.actions.githubusercontent.com"
}

import {
  to = aws_iam_role.github_actions
  id = "CCCP-Amazon-GitHubActions-Role"
}

import {
  to = aws_iam_role.ecs_task_execution
  id = "CCCP-Amazon-ECS-TaskExecutionRole"
}

import {
  to = aws_iam_role_policy_attachment.ecs_task_execution
  id = "CCCP-Amazon-ECS-TaskExecutionRole/arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

import {
  to = aws_iam_role_policy_attachment.github_actions_admin
  id = "CCCP-Amazon-GitHubActions-Role/arn:aws:iam::aws:policy/AdministratorAccess"
}

# ============================================
# ECS Resources
# ============================================

import {
  to = aws_ecs_cluster.main
  id = "CCCP-Amazon-Cluster"
}

import {
  to = aws_ecs_cluster_capacity_providers.main
  id = "CCCP-Amazon-Cluster"
}

import {
  to = aws_ecs_service.frontend
  id = "CCCP-Amazon-Cluster/CCCP-Amazon-Frontend-service"
}

import {
  to = aws_ecs_service.backend
  id = "CCCP-Amazon-Cluster/CCCP-Amazon-Backend-service-qd0nfiny"
}

# ============================================
# CloudWatch Resources
# ============================================

import {
  to = aws_cloudwatch_log_group.frontend
  id = "/ecs/cccp-amazon-client"
}

import {
  to = aws_cloudwatch_log_group.backend
  id = "/ecs/cccp-amazon-server"
}

# ============================================
# Database Resources
# ============================================

import {
  to = aws_db_subnet_group.main
  id = "cccp-amazon-private-db-subnet-group"
}

import {
  to = aws_db_instance.main
  id = "cccp-amazon-mysql"
}

# ============================================
# Notes on Import Process
# ============================================
# 1. Imports will be executed in Phase 5
# 2. Ensure all resource configurations match existing AWS state
# 3. Run 'terraform plan' after import to verify no changes
# 4. Security group rules are managed separately via aws_vpc_security_group_*_rule resources
# 5. Task definitions are NOT imported - managed by GitHub Actions
