# ============================================
# IAM Roles and Policies Configuration
# ============================================

# ============================================
# ECS Task Execution Role
# ============================================

resource "aws_iam_role" "ecs_task_execution" {
  name        = "${local.name_prefix}-ECS-TaskExecutionRole"
  description = "Allows ECS tasks to call AWS services on your behalf."

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = ""
        Effect = "Allow"
        Principal = {
          Service = "ecs-tasks.amazonaws.com"
        }
        Action = "sts:AssumeRole"
      }
    ]
  })

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-ECS-TaskExecutionRole"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}

# Attach AWS managed policy for ECS Task Execution
resource "aws_iam_role_policy_attachment" "ecs_task_execution" {
  role       = aws_iam_role.ecs_task_execution.name
  policy_arn = data.aws_iam_policy.ecs_task_execution_role_policy.arn

  lifecycle {
    prevent_destroy = true
  }
}

# ============================================
# GitHub Actions OIDC Role
# ============================================

resource "aws_iam_openid_connect_provider" "github" {
  url             = "https://${local.github_oidc_url}"
  client_id_list  = ["sts.amazonaws.com"]
  thumbprint_list = [local.github_oidc_thumbprint]

  tags = merge(
    local.common_tags,
    {
      Name = "GitHub-OIDC-Provider"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_iam_role" "github_actions" {
  name        = "${local.name_prefix}-GitHubActions-Role"
  description = "OIDC role for GitHub Actions CI/CD deployment of CCCP Amazon"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Federated = aws_iam_openid_connect_provider.github.arn
        }
        Action = "sts:AssumeRoleWithWebIdentity"
        Condition = {
          StringEquals = {
            "${local.github_oidc_url}:aud" = "sts.amazonaws.com"
            "${local.github_oidc_url}:sub" = local.github_repo_full
          }
        }
      }
    ]
  })

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-GitHubActions-Role"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}

# WARNING: This role currently has AdministratorAccess
# TODO: Replace with least-privilege custom policy
resource "aws_iam_role_policy_attachment" "github_actions_admin" {
  role       = aws_iam_role.github_actions.name
  policy_arn = data.aws_iam_policy.admin_access.arn

  lifecycle {
    prevent_destroy = true
  }
}

# ============================================
# Future: Least-Privilege GitHub Actions Policy
# ============================================

# Uncomment and customize this policy to replace AdministratorAccess
# resource "aws_iam_policy" "github_actions_deployment" {
#   name        = "${local.name_prefix}-GitHubActions-Deployment-Policy"
#   description = "Least-privilege policy for GitHub Actions deployments"
#
#   policy = jsonencode({
#     Version = "2012-10-17"
#     Statement = [
#       {
#         Sid    = "ECRAccess"
#         Effect = "Allow"
#         Action = [
#           "ecr:GetAuthorizationToken",
#           "ecr:BatchCheckLayerAvailability",
#           "ecr:GetDownloadUrlForLayer",
#           "ecr:BatchGetImage",
#           "ecr:PutImage",
#           "ecr:InitiateLayerUpload",
#           "ecr:UploadLayerPart",
#           "ecr:CompleteLayerUpload"
#         ]
#         Resource = "*"
#       },
#       {
#         Sid    = "ECSDeployment"
#         Effect = "Allow"
#         Action = [
#           "ecs:UpdateService",
#           "ecs:DescribeServices",
#           "ecs:DescribeTaskDefinition",
#           "ecs:RegisterTaskDefinition",
#           "ecs:ListTaskDefinitions",
#           "ecs:DescribeClusters"
#         ]
#         Resource = "*"
#       },
#       {
#         Sid    = "IAMPassRole"
#         Effect = "Allow"
#         Action = "iam:PassRole"
#         Resource = aws_iam_role.ecs_task_execution.arn
#       }
#     ]
#   })
# }
#
# resource "aws_iam_role_policy_attachment" "github_actions_deployment" {
#   role       = aws_iam_role.github_actions.name
#   policy_arn = aws_iam_policy.github_actions_deployment.arn
# }
