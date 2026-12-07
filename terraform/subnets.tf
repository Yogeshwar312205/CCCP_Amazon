# ============================================
# Subnet Configuration
# ============================================

# Public Subnet 1
resource "aws_subnet" "public_1" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = local.public_subnet_cidrs[0]
  availability_zone       = var.availability_zones[0]
  map_public_ip_on_launch = false

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-VPC-subnet-public1-${var.availability_zones[0]}"
      Type = "Public"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}

# Public Subnet 2
resource "aws_subnet" "public_2" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = local.public_subnet_cidrs[1]
  availability_zone       = var.availability_zones[1]
  map_public_ip_on_launch = false

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-VPC-subnet-public2-${var.availability_zones[1]}"
      Type = "Public"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}

# Private Subnet 1
resource "aws_subnet" "private_1" {
  vpc_id            = aws_vpc.main.id
  cidr_block        = local.private_subnet_cidrs[0]
  availability_zone = var.availability_zones[0]

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-VPC-subnet-private1-${var.availability_zones[0]}"
      Type = "Private"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}

# Private Subnet 2
resource "aws_subnet" "private_2" {
  vpc_id            = aws_vpc.main.id
  cidr_block        = local.private_subnet_cidrs[1]
  availability_zone = var.availability_zones[1]

  tags = merge(
    local.common_tags,
    {
      Name = "${local.name_prefix}-VPC-subnet-private2-${var.availability_zones[1]}"
      Type = "Private"
    }
  )

  lifecycle {
    prevent_destroy = true
  }
}
