# ============================================
# Internet Gateway Configuration
# ============================================

resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-VPC-igw"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}
