# CCCP Amazon - Terraform Infrastructure as Code

This directory contains Terraform configuration to manage the CCCP Amazon e-commerce platform infrastructure on AWS.

## 📋 Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Import Existing Resources](#import-existing-resources)
- [Deployment](#deployment)
- [State Management](#state-management)
- [Security Best Practices](#security-best-practices)
- [Troubleshooting](#troubleshooting)

---

## Overview

This Terraform project manages the following AWS infrastructure:

### Networking
- 1 VPC (10.0.0.0/16)
- 4 Subnets (2 public, 2 private across 2 AZs)
- 1 Internet Gateway
- 4 Route Tables with associations
- 1 S3 VPC Gateway Endpoint
- 3 Security Groups (ALB, ECS, RDS)

### Load Balancing
- 1 Application Load Balancer
- 2 Target Groups (Frontend, Backend)
- 1 HTTP Listener
- 2 Path-based routing rules

### Compute (ECS Fargate)
- 1 ECS Cluster
- 2 ECS Services (Frontend, Backend)
- Note: Task definitions managed by GitHub Actions

### Container Registry
- 2 ECR Repositories (Frontend, Backend)

### Database
- 1 RDS MySQL 8.4.9 instance (db.t4g.micro)
- 1 DB Subnet Group

### IAM
- ECS Task Execution Role
- GitHub Actions OIDC Provider
- GitHub Actions Deployment Role

### Monitoring
- 2 CloudWatch Log Groups

**Total Managed Resources:** 36+

---

## Prerequisites

### Required Tools

1. **Terraform** >= 1.9.0
   ```bash
   terraform version
   ```

2. **AWS CLI** >= 2.0
   ```bash
   aws --version
   ```

3. **AWS Credentials** configured
   ```bash
   aws sts get-caller-identity
   ```

### Required Access

- AWS Account: 463605761271
- AWS Region: ap-south-1 (Mumbai)
- IAM permissions to manage:
  - VPC, Subnets, Security Groups
  - ALB, Target Groups
  - ECS, ECR
  - RDS
  - IAM Roles and Policies
  - CloudWatch Logs

---

## Project Structure

```
terraform/
├── versions.tf              # Terraform and provider version constraints
├── providers.tf             # AWS provider configuration
├── variables.tf             # Input variable definitions
├── locals.tf                # Local value definitions
├── data.tf                  # Data source declarations
├── outputs.tf               # Output value definitions
├── terraform.tfvars.example # Example variable values
├── imports.tf               # Import blocks for existing resources
│
├── vpc.tf                   # VPC configuration
├── subnets.tf               # Subnet configuration
├── internet_gateway.tf      # Internet Gateway
├── route_tables.tf          # Route tables and associations
├── endpoints.tf             # VPC endpoints
├── security_groups.tf       # Security group rules
│
├── target_groups.tf         # ALB target groups
├── alb.tf                   # Application Load Balancer
├── listeners.tf             # ALB listeners
├── listener_rules.tf        # ALB routing rules
│
├── ecr.tf                   # ECR repositories
│
├── iam.tf                   # IAM roles and policies
├── ecs_cluster.tf           # ECS cluster
├── ecs_services.tf          # ECS services
│
├── subnet_group.tf          # RDS subnet group
├── rds.tf                   # RDS MySQL instance
│
├── cloudwatch.tf            # CloudWatch log groups
│
├── .gitignore               # Git ignore patterns
├── README.md                # This file
│
└── reports/
    └── aws-inventory.md     # Existing AWS resource inventory
```

---

## Getting Started

### 1. Clone the Repository

```bash
cd D:\CCCP_Amazon\terraform
```

### 2. Review Existing Infrastructure

```bash
# View the inventory of existing AWS resources
cat reports/aws-inventory.md
```

### 3. Initialize Terraform

```bash
terraform init
```

This will:
- Download the AWS provider
- Initialize the backend
- Create `.terraform` directory

### 4. Create Configuration File

```bash
# Copy the example file
cp terraform.tfvars.example terraform.tfvars

# Edit with your values
notepad terraform.tfvars
```

**IMPORTANT:** Set the `db_password` variable in `terraform.tfvars`:

```hcl
db_password = "your-secure-database-password"
```

### 5. Format and Validate

```bash
# Format all Terraform files
terraform fmt -recursive

# Validate configuration
terraform validate
```

---

## Configuration

### Required Variables

The following variables **must** be set in `terraform.tfvars`:

```hcl
# Database password (REQUIRED - sensitive)
db_password = "your-secure-password-here"
```

### Optional Variables (with defaults)

```hcl
aws_region     = "ap-south-1"
aws_account_id = "463605761271"
environment    = "production"
project_name   = "CCCP-Amazon"

# Database
db_name                     = "cccp_amazon"
db_username                 = "cccp_admin"
db_instance_class           = "db.t4g.micro"
db_allocated_storage        = 20
db_max_allocated_storage    = 1000
db_backup_retention_period  = 1

# ECS (0 = scaled down)
ecs_frontend_desired_count = 0
ecs_backend_desired_count  = 0

# CloudWatch
log_retention_days = 7
```

### Environment Variables (Alternative)

You can also set variables via environment variables:

```bash
export TF_VAR_db_password="your-secure-password"
export TF_VAR_aws_region="ap-south-1"
```

---

## Import Existing Resources

**⚠️ CRITICAL: This project is designed to import existing AWS resources. DO NOT run `terraform apply` before importing!**

### Import Process

The `imports.tf` file contains import blocks for all existing resources.

### Step 1: Verify Import Configuration

```bash
# Review the import blocks
cat imports.tf
```

### Step 2: Run Terraform Plan (with imports)

```bash
terraform plan -generate-config-out=generated.tf
```

This will:
- Attempt to import all resources specified in `imports.tf`
- Show what changes (if any) would be made
- **Expected Result:** No changes (all resources already match)

### Step 3: Review the Plan

**Before proceeding, carefully review the plan output:**

```
✅ Good Signs:
- "No changes. Your infrastructure matches the configuration."
- "Plan: 0 to add, 0 to change, 0 to destroy"

⚠️ Warning Signs:
- Any resources showing "will be created"
- Any resources showing "will be destroyed"
- Any resources showing "must be replaced"

❌ STOP if you see:
- RDS instance will be replaced
- ECS services will be destroyed
- VPC resources will be recreated
```

### Step 4: Apply (Only After Approval)

```bash
# DO NOT run this without reviewing the plan first!
terraform apply
```

**You will be prompted to confirm. Type `yes` only if:**
- The plan shows 0 resources to create/change/destroy
- OR you have explicitly approved specific changes

---

## Deployment

### Standard Workflow

```bash
# 1. Format code
terraform fmt -recursive

# 2. Validate configuration
terraform validate

# 3. Review changes
terraform plan -out=tfplan

# 4. Apply changes (only after review)
terraform apply tfplan

# 5. Clean up plan file
rm tfplan
```

### Targeted Operations

```bash
# Apply changes to specific resources only
terraform apply -target=aws_cloudwatch_log_group.frontend

# Refresh state without making changes
terraform refresh

# Show current state
terraform show

# List all resources
terraform state list
```

### Viewing Outputs

```bash
# Show all outputs
terraform output

# Show specific output
terraform output alb_dns_name

# Show sensitive outputs (e.g., not recommended for passwords)
terraform output -json
```

---

## State Management

### Local State (Initial Setup)

Initially, Terraform state is stored locally in `terraform.tfstate`.

**⚠️ CRITICAL STATE SAFETY:**

```bash
# ALWAYS back up state before operations
cp terraform.tfstate terraform.tfstate.backup-$(date +%Y%m%d-%H%M%S)

# View state
terraform state list

# Show specific resource
terraform state show aws_vpc.main
```

### Remote State (Recommended for Production)

After successful import, migrate to S3 backend:

#### Step 1: Create S3 Backend (Bootstrap)

Create a separate `backend-bootstrap` directory:

```bash
mkdir backend-bootstrap
cd backend-bootstrap
```

Create `backend.tf`:

```hcl
terraform {
  required_version = ">= 1.9.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.80"
    }
  }
}

provider "aws" {
  region = "ap-south-1"
}

resource "aws_s3_bucket" "terraform_state" {
  bucket = "cccp-amazon-terraform-state-463605761271"
  
  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_s3_bucket_versioning" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id
  
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
```

```bash
terraform init
terraform apply
cd ..
```

#### Step 2: Configure Backend in Main Terraform

Add to `versions.tf`:

```hcl
terraform {
  backend "s3" {
    bucket         = "cccp-amazon-terraform-state-463605761271"
    key            = "prod/terraform.tfstate"
    region         = "ap-south-1"
    encrypt        = true
    use_lockfile   = true
  }
}
```

#### Step 3: Migrate State

```bash
# BACKUP FIRST!
cp terraform.tfstate terraform.tfstate.backup-before-remote

# Initialize with new backend
terraform init -migrate-state

# Verify
terraform state list
```

---

## Security Best Practices

### 1. Secrets Management

**❌ NEVER:**
- Commit `terraform.tfvars` to git
- Hardcode passwords in `.tf` files
- Output sensitive values without `sensitive = true`
- Share state files (they contain sensitive data)

**✅ ALWAYS:**
- Use `sensitive = true` for secret variables
- Store passwords in AWS Secrets Manager or Parameter Store
- Use `.gitignore` to exclude sensitive files
- Encrypt remote state

### 2. State File Protection

```bash
# State files contain sensitive information!
# They are automatically in .gitignore

# If using S3 backend:
# - Enable versioning (recovery)
# - Enable encryption
# - Block public access
# - Use IAM policies to restrict access
```

### 3. Access Control

- Use least-privilege IAM policies
- Replace GitHub Actions `AdministratorAccess` with custom policy
- Enable MFA for state bucket access
- Use separate AWS accounts for dev/staging/prod

### 4. Resource Protection

All critical resources have `prevent_destroy = true`:
- VPC and networking components
- RDS database
- ECS cluster and services
- ECR repositories
- IAM roles

To destroy protected resources:

```bash
# 1. Remove prevent_destroy from resource
# 2. Run terraform apply
# 3. Run terraform destroy (with explicit approval)
```

---

## Troubleshooting

### Common Issues

#### 1. Import Failures

**Problem:** `Error: resource already managed by Terraform`

**Solution:**
```bash
# Check if resource is already in state
terraform state list | grep <resource-name>

# Remove from state if duplicate
terraform state rm <resource-address>

# Re-import
terraform import <resource-address> <resource-id>
```

#### 2. Plan Shows Unexpected Changes

**Problem:** `Plan shows resources will be modified/replaced`

**Solution:**
```bash
# Show detailed diff
terraform plan -out=tfplan
terraform show -json tfplan | jq

# Check specific resource
terraform state show <resource-address>

# Compare with AWS
aws <service> describe-<resource> --<id> <value>
```

#### 3. State Lock Errors

**Problem:** `Error: Error acquiring the state lock`

**Solution:**
```bash
# View lock info
cat .terraform.tfstate.lock.info

# Force unlock (DANGEROUS - only if you're sure no other process is running)
terraform force-unlock <lock-id>
```

#### 4. Provider Version Conflicts

**Problem:** `Error: Failed to query available provider packages`

**Solution:**
```bash
# Upgrade providers
terraform init -upgrade

# Or specify version in versions.tf
# version = "= 5.100.0" (exact version)
```

#### 5. Missing Variables

**Problem:** `Error: No value for required variable`

**Solution:**
```bash
# Check terraform.tfvars exists
ls -la terraform.tfvars

# Verify variable is set
grep db_password terraform.tfvars

# Or set via environment
export TF_VAR_db_password="your-password"
```

### Getting Help

#### Terraform Commands

```bash
# Show Terraform version
terraform version

# Show provider documentation
terraform providers

# Detailed logging
export TF_LOG=DEBUG
export TF_LOG_PATH=terraform-debug.log
terraform plan

# Validate JSON syntax
terraform validate -json
```

#### AWS Verification

```bash
# Verify AWS authentication
aws sts get-caller-identity

# Check specific resource
aws ec2 describe-vpcs --vpc-ids vpc-0917e9782a133e9df
aws ecs describe-clusters --clusters CCCP-Amazon-Cluster
aws rds describe-db-instances --db-instance-identifier cccp-amazon-mysql
```

---

## Important Notes

### 1. Task Definitions

**ECS task definitions are NOT managed by Terraform.**

They are created and updated by GitHub Actions during CI/CD deployments.

```hcl
# In ecs_services.tf:
lifecycle {
  ignore_changes = [
    task_definition,  # Managed by GitHub Actions
    desired_count     # Can be manually scaled
  ]
}
```

### 2. Database Password

**The RDS database password is required for Terraform to manage the resource.**

```bash
# Option 1: Set in terraform.tfvars (NEVER commit this file)
db_password = "your-secure-password"

# Option 2: Set via environment variable
export TF_VAR_db_password="your-secure-password"

# Option 3: Use AWS Secrets Manager (recommended for production)
# Then reference with data source:
data "aws_secretsmanager_secret_version" "db_password" {
  secret_id = "cccp-amazon-db-password"
}
```

### 3. Desired Count

ECS services are currently scaled to 0 (`desired_count = 0`).

To scale up:

```bash
# Option 1: Update terraform.tfvars
ecs_frontend_desired_count = 2
ecs_backend_desired_count  = 2

# Option 2: Use AWS CLI (temporary)
aws ecs update-service --cluster CCCP-Amazon-Cluster \
  --service CCCP-Amazon-Frontend-service --desired-count 2
```

### 4. GitHub Actions Integration

The existing GitHub Actions workflow will continue to work.

Terraform manages:
- ECS Services (but not task definitions)
- ECR Repositories
- IAM Roles (GitHub OIDC)

GitHub Actions manages:
- Docker image builds
- ECR image pushes
- ECS task definition registration
- ECS service updates

---

## Maintenance Tasks

### Regular Tasks

```bash
# Weekly: Update provider versions
terraform init -upgrade

# Monthly: Review and update resource configurations
terraform plan

# Quarterly: Review IAM policies and security groups
terraform state list | grep aws_security_group
terraform state list | grep aws_iam
```

### State Maintenance

```bash
# Clean up old backups (keep last 5)
ls -t terraform.tfstate.backup* | tail -n +6 | xargs rm

# Verify state integrity
terraform state list

# Refresh state from AWS
terraform refresh
```

---

## Additional Resources

- [Terraform AWS Provider Documentation](https://registry.terraform.io/providers/hashicorp/aws/latest/docs)
- [Terraform Best Practices](https://www.terraform-best-practices.com/)
- [AWS ECS Best Practices](https://docs.aws.amazon.com/AmazonECS/latest/bestpracticesguide/)
- [AWS RDS Best Practices](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_BestPractices.html)

---

## Support

For issues or questions:

1. Check the [Troubleshooting](#troubleshooting) section
2. Review Terraform plan output carefully
3. Verify AWS resource state manually
4. Check CloudWatch logs for application issues

---

**Last Updated:** December 7, 2026  
**Terraform Version:** >= 1.9.0  
**AWS Provider Version:** ~> 5.80  
**Managed Resources:** 36+
