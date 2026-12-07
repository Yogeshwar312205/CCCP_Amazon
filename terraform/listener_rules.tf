# ============================================
# ALB Listener Rules Configuration
# ============================================

# Rule 1: Route /api/* to Backend
resource "aws_lb_listener_rule" "api" {
  listener_arn = aws_lb_listener.http.arn
  priority     = 10

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.backend.arn
  }

  condition {
    path_pattern {
      values = ["/api/*"]
    }
  }

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-Rule-API"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}

# Rule 2: Route /uploads/* to Backend
resource "aws_lb_listener_rule" "uploads" {
  listener_arn = aws_lb_listener.http.arn
  priority     = 20

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.backend.arn
  }

  condition {
    path_pattern {
      values = ["/uploads/*"]
    }
  }

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-Rule-Uploads"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}
