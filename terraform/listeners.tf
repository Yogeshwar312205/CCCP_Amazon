# ============================================
# ALB Listeners Configuration
# ============================================

# HTTP Listener (Port 80)
resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.main.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.frontend.arn
  }

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-Listener-HTTP"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}
