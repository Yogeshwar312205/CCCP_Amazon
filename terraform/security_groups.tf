# ============================================
# Security Groups Configuration
# Using inline rules to match imported state
# ============================================

# Application Load Balancer Security Group
resource "aws_security_group" "alb" {
  name        = "${local.name_prefix}-ALB-SG"
  description = "Security group for CCCP Amazon Application Load Balancer"
  vpc_id      = aws_vpc.main.id

  # Ingress Rules
  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  # Egress Rules
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-ALB-SG"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}

# ============================================
# ECS Security Group
# ============================================

resource "aws_security_group" "ecs" {
  name        = "${local.name_prefix}-ECS-SG"
  description = "Security group for CCCP Amazon ECS services"
  vpc_id      = aws_vpc.main.id

  # Ingress Rules
  ingress {
    from_port       = 80
    to_port         = 80
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }

  ingress {
    from_port       = 5000
    to_port         = 5000
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }

  # Egress Rules
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-ECS-SG"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}

# ============================================
# RDS Security Group
# ============================================

resource "aws_security_group" "rds" {
  name        = "${local.name_prefix}-RDS-SG"
  description = "Created by RDS management console"
  vpc_id      = aws_vpc.main.id

  # Ingress Rules
  ingress {
    from_port       = 3306
    to_port         = 3306
    protocol        = "tcp"
    security_groups = [aws_security_group.ecs.id]
  }

  # Egress Rules
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-RDS-SG"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}
