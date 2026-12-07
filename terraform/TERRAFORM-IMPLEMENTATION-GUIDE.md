# Terraform Implementation Guide

**Date:** December 7, 2026  
**Version:** 1.0  
**Audience:** DevOps Engineers, Infrastructure Teams

---

## Table of Contents

1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Project Structure](#project-structure)
4. [Configuration Files](#configuration-files)
5. [Making Infrastructure Changes](#making-infrastructure-changes)
6. [Common Operations](#common-operations)
7. [Safety Procedures](#safety-procedures)
8. [Troubleshooting](#troubleshooting)
9. [Best Practices](#best-practices)

---

## Overview

This guide provides operational procedures for managing the CCCP Amazon infrastructure using Terraform.

**Key Facts:**
- **Terraform Version:** 1.17.3
- **AWS Provider:** 5.100.0
- **Region:** ap-south-1 (Mumbai)
- **Account:** 463605761271
- **Managed Resources:** 39 AWS resources
- **State Backend:** S3 (`cccp-amazon-terraform-state-463605761271`)
- **State Locking:** S3 native locking (`use_lockfile = true`)

---

## Prerequisites

### Required Tools

```bash
# Terraform
terraform version  # Must be >= 1.9.0

# AWS CLI
aws --version  # Recommended: v2.x

# Git
git --version
```

### AWS Authentication

**Method 1: AWS CLI Profile (Recommended)**
```bash
# Configure AWS credentials
aws configure --profile cccp-amazon

# Set environment variable
export AWS_PROFILE=cccp-amazon

# Test access
aws sts get-caller-identity
```

**Method 2: Environment Variables**
```bash
export AWS_ACCESS_KEY_ID="your-access-key"
export AWS_SECRET_ACCESS_KEY="your-secret-key"
export AWS_DEFAULT_REGION="ap-south-1"
```

### Required IAM Permissions

Minimum permissions needed:
- Read: All managed services (EC2, ECS, RDS, ALB, ECR, IAM, CloudWatch)
- Write: All managed services
- S3: Read/write access to state bucket
- DynamoDB: Not required (using S3 locking)

---

## Project Structure

```
terraform/
├── Core Configuration
│   ├── versions.tf              - Terraform & provider versions + S3 backend
│   ├── providers.tf             - AWS provider configuration
│   ├── variables.tf             - Input variable definitions
│   ├── terraform.tfvars         - Variable values (GITIGNORED - contains secrets)
│   ├── locals.tf                - Local computed values
│   ├── outputs.tf               - Output definitions
│   └── data.tf                  - Data source queries
│
├── Network Resources
│   ├── vpc.tf                   - VPC configuration
│   ├── subnets.tf               - Subnet definitions
│   ├── internet_gateway.tf      - Internet gateway
│   ├── route_tables.tf          - Route tables and associations
│   ├── security_groups.tf       - Security group rules
│   └── endpoints.tf             - VPC endpoints (S3)
│
├── Application Infrastructure
│   ├── alb.tf                   - Application Load Balancer
│   ├── target_groups.tf         - ALB target groups
│   ├── listeners.tf             - ALB listeners
│   ├── listener_rules.tf        - ALB routing rules
│   ├── ecs_cluster.tf           - ECS cluster configuration
│   ├── ecs_services.tf          - ECS service definitions
│   └── ecr.tf                   - ECR repositories
│
├── Data & Storage
│   ├── rds.tf                   - RDS MySQL database
│   └── subnet_group.tf          - Database subnet group
│
├── IAM & Security
│   └── iam.tf                   - IAM roles, policies, OIDC provider
│
├── Monitoring
│   └── cloudwatch.tf            - CloudWatch log groups
│
├── Bootstrap (Separate State)
│   └── bootstrap/
│       ├── main.tf              - S3 bucket for Terraform state
│       └── terraform.tfstate    - Local state (not in S3)
│
└── State & Backups
    ├── terraform.tfstate        - Current state (in S3)
    ├── *.backup                 - 11 local backups
    └── *.sha256                 - Checksum files
```

---

## Configuration Files

### versions.tf

Defines Terraform version, provider versions, and S3 backend:

```hcl
terraform {
  required_version = ">= 1.9.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.80"
    }
  }

  backend "s3" {
    bucket       = "cccp-amazon-terraform-state-463605761271"
    key          = "terraform.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true  # S3 native locking
  }
}
```

### variables.tf

Defines all input variables. Key variables:

```hcl
# Sensitive variables (do not hardcode values)
variable "db_password" {
  description = "RDS master password"
  type        = string
  sensitive   = true  # Masked in output
}

# Configuration variables
variable "ecs_frontend_desired_count" {
  description = "Number of frontend tasks"
  type        = number
  default     = 0
}

variable "ecs_backend_desired_count" {
  description = "Number of backend tasks"
  type        = number
  default     = 0
}
```

### terraform.tfvars

Contains actual variable values. **NEVER COMMIT THIS FILE**.

```hcl
# terraform.tfvars (example)
db_password = "your-secure-password-here"

ecs_frontend_desired_count = 0
ecs_backend_desired_count = 0
```

**Security:** This file is gitignored and contains sensitive data.

---

## Making Infrastructure Changes

### Standard Workflow

```bash
# 1. Navigate to terraform directory
cd d:\CCCP_Amazon\terraform

# 2. Ensure clean working directory
git status

# 3. Create feature branch (recommended)
git checkout -b infra/add-cloudwatch-alarms

# 4. Make changes to .tf files
# Edit relevant configuration files

# 5. Format code
terraform fmt -recursive

# 6. Validate syntax
terraform validate

# 7. Initialize (if first time or backend changed)
terraform init

# 8. Preview changes
terraform plan

# 9. Review plan output carefully
# Check for unexpected changes, deletions, or modifications

# 10. Apply changes (if plan looks good)
terraform apply

# Type "yes" when prompted

# 11. Verify in AWS Console
# Check resources are created/updated as expected

# 12. Commit changes
git add *.tf
git commit -m "feat: Add CloudWatch alarms for ALB"
git push origin infra/add-cloudwatch-alarms

# 13. Create pull request (optional but recommended)
# Have team member review changes
```

### Targeted Operations

Apply changes to specific resources:

```bash
# Apply only ALB changes
terraform apply -target=aws_lb.main

# Apply multiple targets
terraform apply \
  -target=aws_lb.main \
  -target=aws_lb_target_group.frontend

# Plan specific resource
terraform plan -target=aws_ecs_service.frontend
```

---

## Common Operations

### 1. Scale ECS Services

**Edit `terraform.tfvars`:**
```hcl
ecs_frontend_desired_count = 2  # Change from 0 to 2
ecs_backend_desired_count = 2   # Change from 0 to 2
```

**Apply:**
```bash
terraform plan  # Verify changes
terraform apply

# ECS services will scale to 2 tasks each
```

### 2. Update RDS Instance Class

**Edit `variables.tf` (or override in `terraform.tfvars`):**
```hcl
# In terraform.tfvars
db_instance_class = "db.t4g.small"  # Upgrade from db.t4g.micro
```

**Apply:**
```bash
terraform plan  # Review downtime impact
terraform apply

# Note: Instance class changes require database restart
```

### 3. Enable RDS Multi-AZ

**Edit `rds.tf`:**
```hcl
resource "aws_db_instance" "main" {
  multi_az = true  # Change from false
  # ...
}
```

**Apply:**
```bash
terraform plan
terraform apply

# Note: Multi-AZ increases cost and requires standby creation
```

### 4. Add CloudWatch Log Retention

**Edit `cloudwatch.tf`:**
```hcl
resource "aws_cloudwatch_log_group" "frontend" {
  name              = "/ecs/cccp-amazon-client"
  retention_in_days = 30  # Add this line
}
```

**Apply:**
```bash
terraform plan
terraform apply
```

### 5. Update Security Group Rules

**Edit `security_groups.tf`:**
```hcl
resource "aws_security_group" "alb" {
  # Add HTTPS rule
  ingress {
    description = "HTTPS from internet"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
}
```

**Apply:**
```bash
terraform plan
terraform apply
```

### 6. Import Existing AWS Resource

**Step 1: Add resource to Terraform**
```hcl
# In appropriate .tf file
resource "aws_cloudwatch_alarm" "alb_unhealthy_hosts" {
  alarm_name          = "alb-unhealthy-hosts"
  comparison_operator = "GreaterThanThreshold"
  # ... other configuration
}
```

**Step 2: Import**
```bash
terraform import aws_cloudwatch_alarm.alb_unhealthy_hosts alb-unhealthy-hosts
```

**Step 3: Verify**
```bash
terraform plan  # Should show no changes
```

---

## Safety Procedures

### Pre-Flight Checks

**Before every `terraform apply`:**

```bash
# 1. Check state lock is not held
aws s3 ls s3://cccp-amazon-terraform-state-463605761271/.terraform.lock.info
# Should return error (file not found) if no lock

# 2. Verify clean git status
git status
# Ensure no unexpected changes

# 3. Run plan first
terraform plan -out=tfplan

# 4. Review plan output
# - Check resource counts: X to add, Y to change, Z to destroy
# - Verify no unexpected deletions
# - Check for force replacements (-)

# 5. Save plan (optional but recommended)
terraform show tfplan > plan-review.txt
# Review this file carefully

# 6. Apply saved plan
terraform apply tfplan
```

### High-Risk Operations

**Operations requiring extra caution:**

1. **Resource Deletion**
   ```bash
   # Plan shows: 1 to destroy
   # Action: Verify resource is intended for deletion
   # Backup: Take manual snapshot if database/data resource
   ```

2. **Force Replacement** (- sign in plan)
   ```bash
   # Example: -/+ aws_db_instance.main
   # Action: Verify downtime acceptable
   # Risk: Data loss if not careful
   ```

3. **IAM Changes**
   ```bash
   # Changing IAM roles/policies
   # Action: Test in non-production first
   # Risk: Breaking application access
   ```

4. **Network Changes**
   ```bash
   # Changing security groups, route tables
   # Action: Verify traffic flow won't break
   # Risk: Service outage
   ```

### Emergency Stop

**If `terraform apply` goes wrong:**

```bash
# Option 1: Ctrl+C (graceful stop)
# - Terraform will stop at next safe point
# - State will be consistent
# - Some changes may already be applied

# Option 2: Wait for completion
# - Fix issues afterward
# - Use terraform apply again to fix

# Option 3: Manual intervention
# - Fix resources in AWS Console
# - Use terraform import to sync state
# - Or terraform refresh to update state
```

### State Recovery

**If state becomes corrupted:**

```bash
# Option 1: Restore from local backup
cp terraform.tfstate.backup terraform.tfstate

# Option 2: Restore from S3 version
aws s3api list-object-versions \
  --bucket cccp-amazon-terraform-state-463605761271 \
  --prefix terraform.tfstate

aws s3api get-object \
  --bucket cccp-amazon-terraform-state-463605761271 \
  --key terraform.tfstate \
  --version-id <VERSION_ID> \
  terraform.tfstate

# Option 3: Rebuild state with terraform import
# Import each resource individually (last resort)
```

---

## Troubleshooting

### Issue 1: State Lock Conflict

**Symptom:**
```
Error: Error acquiring the state lock
Lock Info:
  ID: xxx-xxx-xxx
  Operation: OperationTypePlan
  Who: User@Machine
```

**Cause:** Previous terraform operation was interrupted.

**Solution:**
```bash
# Verify no other terraform operations running
ps aux | grep terraform

# Force unlock with lock ID from error
terraform force-unlock -force <LOCK_ID>

# If that fails, remove lock file from S3
aws s3 rm s3://cccp-amazon-terraform-state-463605761271/.terraform.lock.info
```

### Issue 2: Provider Version Conflict

**Symptom:**
```
Error: Failed to query available provider packages
```

**Solution:**
```bash
# Remove provider cache
rm -rf .terraform/

# Re-initialize
terraform init

# Or upgrade provider
terraform init -upgrade
```

### Issue 3: Resource Already Exists

**Symptom:**
```
Error: Resource already exists
```

**Solution:**
```bash
# Import existing resource
terraform import aws_resource_type.name resource-id

# Example
terraform import aws_lb.main arn:aws:elasticloadbalancing:...
```

### Issue 4: Permission Denied

**Symptom:**
```
Error: UnauthorizedOperation
```

**Solution:**
```bash
# Verify AWS credentials
aws sts get-caller-identity

# Check IAM permissions
aws iam get-role-policy --role-name YourRole --policy-name PolicyName

# Ensure correct profile
export AWS_PROFILE=cccp-amazon
```

### Issue 5: Plan Shows Unexpected Changes

**Symptom:**
Terraform plan shows changes you didn't make.

**Causes:**
1. Manual changes in AWS Console
2. Drift due to AWS-side changes
3. Terraform version upgrade
4. Provider version upgrade

**Solution:**
```bash
# 1. Review what changed
terraform plan | grep "~"

# 2. If manual changes, import or accept drift
terraform apply  # Accept changes

# 3. If unexpected, investigate before applying
terraform show  # Review current state
```

---

## Best Practices

### 1. Version Control

✅ **DO:**
- Commit all `.tf` files
- Use meaningful commit messages
- Create feature branches for changes
- Use pull requests for review

❌ **DON'T:**
- Commit `terraform.tfvars` (contains secrets)
- Commit `terraform.tfstate` (remote backend)
- Commit `.terraform/` directory
- Commit `*.tfplan` files

### 2. State Management

✅ **DO:**
- Always use remote state (S3)
- Enable state locking
- Keep local backups
- Use separate state for bootstrap

❌ **DON'T:**
- Store state in Git
- Share state files via email/chat
- Manually edit state files
- Ignore state lock warnings

### 3. Code Organization

✅ **DO:**
- Group resources by function (network, compute, data)
- Use meaningful resource names
- Add comments for complex logic
- Format code with `terraform fmt`

❌ **DON'T:**
- Put all resources in one file
- Use generic names (resource1, resource2)
- Hardcode values (use variables)
- Skip documentation

### 4. Change Management

✅ **DO:**
- Always run `terraform plan` first
- Review plan output carefully
- Apply changes during maintenance windows
- Test in non-production first (if possible)
- Document breaking changes

❌ **DON'T:**
- Run `terraform apply` without plan
- Ignore warnings in plan output
- Apply changes during peak hours
- Skip testing
- Make undocumented changes

### 5. Security

✅ **DO:**
- Mark sensitive variables as `sensitive = true`
- Use `.gitignore` for secrets
- Encrypt state files (enabled)
- Use IAM roles (not access keys)
- Rotate credentials regularly

❌ **DON'T:**
- Hardcode passwords
- Commit secrets to Git
- Use root AWS account
- Share credentials
- Log sensitive values

---

## Quick Reference

### Common Commands

```bash
# Initialize
terraform init

# Format code
terraform fmt -recursive

# Validate syntax
terraform validate

# Plan changes
terraform plan
terraform plan -out=tfplan
terraform plan -target=resource

# Apply changes
terraform apply
terraform apply tfplan
terraform apply -target=resource
terraform apply -auto-approve  # Skip confirmation (dangerous!)

# Show current state
terraform show

# List resources
terraform state list

# Show specific resource
terraform state show aws_lb.main

# Import resource
terraform import aws_resource.name resource-id

# Remove resource from state (doesn't delete in AWS)
terraform state rm aws_resource.name

# Unlock state
terraform force-unlock -force <LOCK_ID>

# Refresh state from AWS
terraform refresh

# Output values
terraform output
terraform output alb_dns_name
```

### File Templates

**New Resource Template:**
```hcl
resource "aws_service_resource" "name" {
  # Required arguments
  argument1 = "value1"
  argument2 = "value2"
  
  # Optional arguments
  optional_arg = "value"
  
  # Tags
  tags = merge(
    local.common_tags,
    {
      Name = "Resource-Name"
    }
  )
  
  # Lifecycle rules (if needed)
  lifecycle {
    prevent_destroy = false
    ignore_changes  = []
  }
}
```

**New Variable Template:**
```hcl
variable "variable_name" {
  description = "Description of variable"
  type        = string  # string, number, bool, list, map, object
  default     = "default-value"  # Optional
  sensitive   = false  # Set true for secrets
}
```

---

## Support and Resources

**Internal Documentation:**
- PHASE-8-FINAL-VERIFICATION-REPORT.md - Verification results
- PROJECT-ARCHITECTURE.md - Architecture overview
- S3-BACKEND-RECOVERY-GUIDE.md - State recovery procedures

**Terraform Official:**
- Terraform Documentation: https://www.terraform.io/docs
- AWS Provider: https://registry.terraform.io/providers/hashicorp/aws

**AWS Documentation:**
- ECS: https://docs.aws.amazon.com/ecs/
- RDS: https://docs.aws.amazon.com/rds/
- VPC: https://docs.aws.amazon.com/vpc/

---

**Last Updated:** December 7, 2026  
**Version:** 1.0  
**Maintained By:** DevOps Team
