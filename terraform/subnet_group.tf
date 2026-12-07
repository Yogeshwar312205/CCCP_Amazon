# ============================================
# RDS Subnet Group Configuration
# ============================================

resource "aws_db_subnet_group" "main" {
  name        = "cccp-amazon-private-db-subnet-group"
  description = "Private DB subnet group for CCCP Amazon RDS"
  subnet_ids = [
    aws_subnet.private_1.id,
    aws_subnet.private_2.id
  ]

  tags = merge(
    local.common_tags,
    {
      Name = "cccp-amazon-private-db-subnet-group"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}
