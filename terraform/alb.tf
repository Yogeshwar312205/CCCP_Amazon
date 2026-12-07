# ============================================
# Application Load Balancer Configuration
# ============================================

resource "aws_lb" "main" {
  name               = "${local.name_prefix}-ALB"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.alb.id]
  subnets = [
    aws_subnet.public_1.id,
    aws_subnet.public_2.id
  ]

  enable_deletion_protection = false
  enable_http2               = true
  ip_address_type            = "ipv4"

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-ALB"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}
