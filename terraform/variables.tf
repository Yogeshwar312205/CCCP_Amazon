# ============================================
# General Configuration Variables
# ============================================

variable "aws_region" {
  description = "AWS region for all resources"
  type        = string
  default     = "ap-south-1"
}

variable "aws_account_id" {
  description = "AWS Account ID"
  type        = string
  default     = "463605761271"
}

variable "environment" {
  description = "Environment name"
  type        = string
  default     = "production"
}

variable "project_name" {
  description = "Project name used for resource naming"
  type        = string
  default     = "CCCP-Amazon"
}

# ============================================
# Network Configuration Variables
# ============================================

variable "vpc_cidr" {
  description = "CIDR block for VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "availability_zones" {
  description = "Availability zones for the region"
  type        = list(string)
  default     = ["ap-south-1a", "ap-south-1b"]
}

# ============================================
# Database Configuration Variables
# ============================================

variable "db_name" {
  description = "Name of the database"
  type        = string
  default     = "cccp_amazon"
}

variable "db_username" {
  description = "Master username for RDS database"
  type        = string
  default     = "cccp_admin"
  sensitive   = true
}

variable "db_password" {
  description = "Master password for RDS database"
  type        = string
  sensitive   = true
  # This must be provided via terraform.tfvars or environment variable
  # DO NOT hardcode passwords in this file
}

variable "db_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t4g.micro"
}

variable "db_allocated_storage" {
  description = "Allocated storage for RDS in GB"
  type        = number
  default     = 20
}

variable "db_max_allocated_storage" {
  description = "Maximum allocated storage for RDS autoscaling in GB"
  type        = number
  default     = 1000
}

variable "db_backup_retention_period" {
  description = "Number of days to retain backups"
  type        = number
  default     = 1
}

# ============================================
# ECS Configuration Variables
# ============================================

variable "ecs_frontend_desired_count" {
  description = "Desired number of frontend ECS tasks"
  type        = number
  default     = 0
}

variable "ecs_backend_desired_count" {
  description = "Desired number of backend ECS tasks"
  type        = number
  default     = 0
}

# ============================================
# GitHub OIDC Configuration Variables
# ============================================

variable "github_org" {
  description = "GitHub organization or username"
  type        = string
  default     = "Yogeshwar312205@195626097"
}

variable "github_repo" {
  description = "GitHub repository name"
  type        = string
  default     = "CCCP_Amazon@1401499902"
}

variable "github_branch" {
  description = "GitHub branch for OIDC trust"
  type        = string
  default     = "main"
}

# ============================================
# CloudWatch Logs Configuration
# ============================================

variable "log_retention_days" {
  description = "CloudWatch log retention in days"
  type        = number
  default     = 7
}

# ============================================
# Tags
# ============================================

variable "common_tags" {
  description = "Common tags to apply to all resources"
  type        = map(string)
  default = {
    Project   = "CCCP-Amazon"
    ManagedBy = "Terraform"
  }
}
