# ============================================
# Terraform S3 Backend Bootstrap
# ============================================
# This configuration creates the S3 bucket for Terraform remote state storage.
# Uses LOCAL backend (default) since the S3 bucket doesn't exist yet.
# After bucket creation, the main Terraform config will use this bucket as backend.

terraform {
  required_version = ">= 1.9.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.80"
    }
  }

  # Explicitly use local backend for bootstrap
  # This avoids any confusion about backend configuration
  backend "local" {}
}

provider "aws" {
  region = "ap-south-1"

  default_tags {
    tags = {
      Project     = "CCCP-Amazon"
      ManagedBy   = "Terraform"
      Purpose     = "Terraform-State-Storage"
      Environment = "production"
      CreatedBy   = "Bootstrap"
    }
  }
}

# ============================================
# S3 Bucket for Terraform State
# ============================================

resource "aws_s3_bucket" "terraform_state" {
  bucket = "cccp-amazon-terraform-state-463605761271"

  tags = {
    Name         = "CCCP-Amazon-Terraform-State"
    CriticalData = "true"
    Description  = "Stores Terraform state for CCCP Amazon infrastructure"
  }

  lifecycle {
    prevent_destroy = true
  }
}

# ============================================
# Versioning (Critical for State Recovery)
# ============================================

resource "aws_s3_bucket_versioning" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id

  versioning_configuration {
    status = "Enabled"
  }
}

# ============================================
# Server-Side Encryption (SSE-S3)
# ============================================

resource "aws_s3_bucket_server_side_encryption_configuration" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256" # S3-managed encryption keys
    }
    bucket_key_enabled = true
  }
}

# ============================================
# Block All Public Access
# ============================================

resource "aws_s3_bucket_public_access_block" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# ============================================
# Lifecycle Policy - Version Management
# ============================================

resource "aws_s3_bucket_lifecycle_configuration" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id

  rule {
    id     = "expire-old-versions"
    status = "Enabled"

    # Apply to all objects
    filter {}

    # Keep noncurrent versions for 90 days
    # This provides point-in-time recovery for 3 months
    noncurrent_version_expiration {
      noncurrent_days = 90
    }
  }

  rule {
    id     = "abort-incomplete-uploads"
    status = "Enabled"

    # Apply to all objects
    filter {}

    # Clean up incomplete multipart uploads after 7 days
    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }
}

# ============================================
# Bucket Policy - Enforce HTTPS Only
# ============================================

resource "aws_s3_bucket_policy" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "EnforceSSLOnly"
        Effect    = "Deny"
        Principal = "*"
        Action    = "s3:*"
        Resource = [
          aws_s3_bucket.terraform_state.arn,
          "${aws_s3_bucket.terraform_state.arn}/*"
        ]
        Condition = {
          Bool = {
            "aws:SecureTransport" = "false"
          }
        }
      }
    ]
  })
}

# ============================================
# Outputs
# ============================================

output "bucket_name" {
  description = "S3 bucket name for Terraform state"
  value       = aws_s3_bucket.terraform_state.id
}

output "bucket_arn" {
  description = "S3 bucket ARN"
  value       = aws_s3_bucket.terraform_state.arn
}

output "bucket_region" {
  description = "S3 bucket region"
  value       = aws_s3_bucket.terraform_state.region
}

output "versioning_status" {
  description = "S3 bucket versioning status"
  value       = aws_s3_bucket_versioning.terraform_state.versioning_configuration[0].status
}

output "encryption_algorithm" {
  description = "Server-side encryption algorithm"
  value       = "AES256"
}
