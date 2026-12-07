# Phase 7: Implementation Plan - Remote State & CI/CD Pipeline

**Date:** December 7, 2026  
**Status:** 📋 AWAITING APPROVAL  
**Estimated Duration:** 2-3 hours total execution time  
**Risk Level:** 🟡 MEDIUM (with proper backups and procedures)

---

## Table of Contents

1. [Implementation Overview](#implementation-overview)
2. [Prerequisites](#prerequisites)
3. [Phase 7.3: S3 Backend Migration](#phase-73-s3-backend-migration)
4. [Phase 7.4: GitHub Actions CI/CD](#phase-74-github-actions-cicd)
5. [Verification Procedures](#verification-procedures)
6. [Troubleshooting Guide](#troubleshooting-guide)
7. [Rollback Procedures](#rollback-procedures)

---

## Implementation Overview

### Execution Sequence

```
┌────────────────────────────────────────────────────────────┐
│  Phase 7.3: S3 Backend Migration                           │
│  ├── 7.3.1: Final Local Backup (5 min)                     │
│  ├── 7.3.2: Bootstrap S3 Bucket (10 min)                   │
│  ├── 7.3.3: Migrate State to S3 (5 min)                    │
│  └── 7.3.4: Verification (10 min)                          │
│  Total: ~30 minutes                                        │
└────────────────────────────────────────────────────────────┘
                            │
                 ⏸ CHECKPOINT: Verify before proceeding
                            │
                            ▼
┌────────────────────────────────────────────────────────────┐
│  Phase 7.4: GitHub Actions CI/CD Pipeline                  │
│  ├── 7.4.1: GitHub Environment Setup (10 min)              │
│  ├── 7.4.2: PR Validation Workflow (15 min)                │
│  ├── 7.4.3: Test PR Workflow (10 min)                      │
│  ├── 7.4.4: Plan Workflow (15 min)                         │
│  ├── 7.4.5: Apply Workflow (15 min)                        │
│  ├── 7.4.6: End-to-End Test (20 min)                       │
│  ├── 7.4.7: IAM Policy Migration (20 min)                  │
│  └── 7.4.8: Monitoring & Documentation (10 min)            │
│  Total: ~1.5-2 hours                                       │
└────────────────────────────────────────────────────────────┘
```

### Success Checkpoints

| Checkpoint | Validation | Proceed If |
|------------|------------|------------|
| **CP1:** S3 bucket created | Bucket exists, versioning enabled | ✅ All checks pass |
| **CP2:** State migrated | S3 has state, terraform plan shows no changes | ✅ Resource count matches |
| **CP3:** PR workflow works | PR triggers workflow, plan posted | ✅ No errors |
| **CP4:** Apply workflow works | Manual trigger + approval works | ✅ Test apply succeeds |
| **CP5:** IAM scoped down | Terraform still works with least-privilege | ✅ All operations work |

---

## Prerequisites

### Required Tools

```bash
# Verify installations
terraform version  # Should be 1.17.3 or compatible
aws --version      # AWS CLI configured
git --version      # Git for version control
```

### Required Access

- ✅ AWS IAM user: `yogeshwar-devops` with AdministratorAccess
- ✅ AWS CLI configured for `ap-south-1` region
- ✅ GitHub repository write access
- ✅ GitHub Settings → Environments permission

### Required Documents

- ✅ PHASE-7-REMOTE-STATE-DESIGN.md
- ✅ PHASE-7-CICD-DESIGN.md
- ✅ This implementation plan

---

## Phase 7.3: S3 Backend Migration

### 7.3.1: Final Local Backup

**Duration:** 5 minutes  
**Risk:** 🟢 LOW (read-only operations)

#### Commands

```powershell
# Navigate to terraform directory
cd d:\CCCP_Amazon\terraform

# Create timestamped backup
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupName = "terraform.tfstate.pre-migration-$timestamp"
Copy-Item terraform.tfstate $backupName

# Create backup of terraform.tfstate.backup too
Copy-Item terraform.tfstate.backup "terraform.tfstate.backup.pre-migration-$timestamp"

# Calculate checksums for integrity verification
Get-FileHash terraform.tfstate -Algorithm SHA256 | 
  Select-Object Algorithm,Hash,Path | 
  Out-File "state-pre-migration-$timestamp.sha256" -Encoding utf8

# Verify backup
Get-FileHash $backupName -Algorithm SHA256 | 
  Select-Object Algorithm,Hash

# Count resources (should be 45)
terraform state list | Measure-Object -Line

# Verify clean state
terraform plan -detailed-exitcode
# Exit code 0 = no changes (expected)
```

#### Expected Output

```
✅ Backup created: terraform.tfstate.pre-migration-20261207-183000
✅ Backup verified: SHA256 matches
✅ Resource count: 45
✅ Terraform plan: No changes
```

#### Verification Checklist

- [ ] Backup file created with timestamp
- [ ] SHA256 checksum recorded
- [ ] Resource count is 45 (39 managed + 6 data sources)
- [ ] `terraform plan` shows "No changes"
- [ ] Backup file size matches original (~93 KB)

**Stop here if any verification fails. Investigate before proceeding.**

---

### 7.3.2: Bootstrap S3 Bucket

**Duration:** 10 minutes  
**Risk:** 🟢 LOW (creates new resources only)

#### Step 1: Create Bootstrap Directory

```powershell
# From d:\CCCP_Amazon\terraform
mkdir backend-bootstrap
cd backend-bootstrap
```

#### Step 2: Create Bootstrap Configuration

**File:** `backend-bootstrap/main.tf`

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
  
  default_tags {
    tags = {
      Project     = "CCCP-Amazon"
      ManagedBy   = "Terraform"
      Purpose     = "Terraform-State-Storage"
      Environment = "production"
    }
  }
}

resource "aws_s3_bucket" "terraform_state" {
  bucket = "cccp-amazon-terraform-state-463605761271"
  
  tags = {
    Name         = "CCCP-Amazon-Terraform-State"
    CriticalData = "true"
  }
  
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
    bucket_key_enabled = true
  }
}

resource "aws_s3_bucket_public_access_block" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_lifecycle_configuration" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id

  rule {
    id     = "expire-old-versions"
    status = "Enabled"

    noncurrent_version_expiration {
      noncurrent_days = 90
    }
  }

  rule {
    id     = "abort-incomplete-uploads"
    status = "Enabled"

    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }
}

resource "aws_s3_bucket_policy" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "EnforceSSLOnly"
        Effect = "Deny"
        Principal = "*"
        Action = "s3:*"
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
```

#### Step 3: Apply Bootstrap

```powershell
# Initialize bootstrap Terraform
terraform init

# Review what will be created
terraform plan

# Expected: 6 resources to be created
# - aws_s3_bucket
# - aws_s3_bucket_versioning
# - aws_s3_bucket_server_side_encryption_configuration
# - aws_s3_bucket_public_access_block
# - aws_s3_bucket_lifecycle_configuration
# - aws_s3_bucket_policy

# Apply (after reviewing plan)
terraform apply

# Type 'yes' when prompted
```

#### Expected Output

```
Apply complete! Resources: 6 added, 0 changed, 0 destroyed.

Outputs:

bucket_arn = "arn:aws:s3:::cccp-amazon-terraform-state-463605761271"
bucket_name = "cccp-amazon-terraform-state-463605761271"
bucket_region = "ap-south-1"
```

#### Step 4: Verify S3 Bucket

```powershell
# Check bucket exists
aws s3 ls | Select-String "cccp-amazon-terraform-state"

# Verify versioning enabled
aws s3api get-bucket-versioning `
  --bucket cccp-amazon-terraform-state-463605761271

# Verify encryption
aws s3api get-bucket-encryption `
  --bucket cccp-amazon-terraform-state-463605761271

# Verify public access blocked
aws s3api get-public-access-block `
  --bucket cccp-amazon-terraform-state-463605761271

# Bucket should be empty (no state yet)
aws s3 ls s3://cccp-amazon-terraform-state-463605761271/
# Should return nothing
```

#### Verification Checklist

- [ ] S3 bucket created successfully
- [ ] Versioning status: Enabled
- [ ] Encryption: AES256
- [ ] Public access: ALL blocked
- [ ] Bucket is empty (no objects yet)
- [ ] All 6 Terraform resources created

**🛑 CHECKPOINT 1: S3 Bucket Created**

Do not proceed until all verification checks pass.

---

### 7.3.3: Migrate State to S3

**Duration:** 5 minutes  
**Risk:** 🟡 MEDIUM (state modification)

#### Step 1: Return to Main Terraform Directory

```powershell
# Navigate back to main terraform directory
cd d:\CCCP_Amazon\terraform
```

#### Step 2: Add Backend Configuration

**File:** `terraform/versions.tf`

**Current:**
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
```

**Update to:**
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
    key          = "prod/terraform.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true
  }
}
```

#### Step 3: Initialize with Migration

```powershell
# Initialize with backend migration
terraform init -migrate-state
```

#### Expected Prompts

```
Initializing the backend...
Do you want to copy existing state to the new backend?
  Pre-existing state was found while migrating the previous "local" backend to the
  newly configured "s3" backend. No existing state was found in the newly
  configured "s3" backend. Do you want to copy this state to the new "s3"
  backend? Enter "yes" to copy and "no" to start with an empty state.

  Enter a value: yes
```

**Type:** `yes`

#### Expected Output

```
Successfully configured the backend "s3"! Terraform will automatically
use this backend unless the backend configuration changes.

Terraform has been successfully initialized!
```

#### Step 4: Verify Migration

```powershell
# 1. Check S3 has the state file
aws s3 ls s3://cccp-amazon-terraform-state-463605761271/prod/

# Expected output:
# 2026-12-07 18:30:00      95085 terraform.tfstate

# 2. Verify state file size matches local
aws s3api head-object `
  --bucket cccp-amazon-terraform-state-463605761271 `
  --key prod/terraform.tfstate `
  --query ContentLength

# Should be ~95085 bytes (~93 KB)

# 3. Count resources in remote state
terraform state list | Measure-Object -Line

# Should show 45 resources

# 4. Verify no changes detected
terraform plan -detailed-exitcode

# Exit code 0 = no changes (expected)
```

#### Step 5: Compare State Checksums

```powershell
# Download S3 state for comparison
aws s3 cp s3://cccp-amazon-terraform-state-463605761271/prod/terraform.tfstate `
  terraform.tfstate.from-s3

# Compare resource counts
terraform state list > state-remote.txt
Get-Content state-pre-migration-*.txt > state-local.txt

Compare-Object (Get-Content state-local.txt) (Get-Content state-remote.txt)

# Should show no differences
```

#### Verification Checklist

- [ ] State file uploaded to S3
- [ ] State file size matches local backup (~93 KB)
- [ ] Resource count is 45
- [ ] `terraform plan` shows "No changes"
- [ ] Local `.terraform/` directory updated
- [ ] No diff between local and remote state listings

**🛑 CHECKPOINT 2: State Migrated Successfully**

---

### 7.3.4: Post-Migration Verification

**Duration:** 10 minutes  
**Risk:** 🟢 LOW (read-only validation)

#### Comprehensive Checks

```powershell
# 1. Verify backend configuration
Get-Content .terraform/terraform.tfstate | ConvertFrom-Json | 
  Select-Object -ExpandProperty backend

# Should show:
# type: s3
# config: bucket, key, region

# 2. Test state locking (simulate concurrent access)
# Terminal 1:
terraform plan

# While plan is running, open Terminal 2:
terraform plan

# Expected: Terminal 2 should wait or error with lock message

# 3. Verify S3 versioning captures changes
aws s3api list-object-versions `
  --bucket cccp-amazon-terraform-state-463605761271 `
  --prefix prod/terraform.tfstate

# Should show at least 1 version

# 4. Test state pull
terraform state pull > state-verify.json
Get-Item state-verify.json | Select-Object Length

# Should be ~93 KB

# 5. Verify all resources accessible
terraform state show aws_vpc.main
terraform state show aws_ecs_cluster.main
terraform state show aws_db_instance.main

# Should show resource details (no errors)

# 6. Final validation - full refresh
terraform plan -refresh=true

# Should show: No changes
```

#### Verification Checklist

- [ ] `.terraform/terraform.tfstate` points to S3 backend
- [ ] State locking works (concurrent access blocked)
- [ ] S3 versioning recorded initial upload
- [ ] State pull works without errors
- [ ] All resources accessible via `terraform state show`
- [ ] Full refresh shows no changes

#### Clean Up

```powershell
# Remove temporary verification files
Remove-Item state-verify.json, state-local.txt, state-remote.txt, terraform.tfstate.from-s3

# Keep backups!
# DO NOT DELETE: terraform.tfstate.pre-migration-*
# These are your safety net for the next 30 days
```

**✅ PHASE 7.3 COMPLETE: S3 Backend Migration Successful**

---

## Phase 7.4: GitHub Actions CI/CD

### 7.4.1: GitHub Environment Setup

**Duration:** 10 minutes  
**Risk:** 🟢 LOW (GitHub configuration only)

#### Step 1: Create GitHub Environment

1. Navigate to: `https://github.com/YOUR-ORG/CCCP_Amazon/settings/environments`
2. Click "New environment"
3. Name: `terraform-production`
4. Click "Configure environment"

#### Step 2: Configure Protection Rules

**Required Reviewers:**
- Add: Your GitHub username or team
- Reviewers needed: 1

**Wait Timer:**
- Optional: 0 minutes (or add 5 min cooldown period)

**Deployment Branches:**
- Select: "Selected branches"
- Add rule: `main`

**Environment Secrets:**
- None needed (using OIDC)

**Environment Variables:**
- `AWS_REGION`: `ap-south-1`
- `AWS_ACCOUNT_ID`: `463605761271`

#### Step 3: Verify Configuration

- [ ] Environment `terraform-production` created
- [ ] Required reviewers configured (1 reviewer)
- [ ] Deployment branches limited to `main`
- [ ] Environment variables set

**Screenshot recommended for documentation**

---

### 7.4.2: PR Validation Workflow

**Duration:** 15 minutes  
**Risk:** 🟢 LOW (read-only workflow)

#### Step 1: Create Workflow File

**File:** `.github/workflows/terraform-pr.yml`

```yaml
name: Terraform PR Validation

on:
  pull_request:
    branches:
      - main
    paths:
      - 'terraform/**'
      - '.github/workflows/terraform-*.yml'

permissions:
  id-token: write
  contents: read
  pull-requests: write

env:
  AWS_REGION: ap-south-1
  TERRAFORM_VERSION: 1.17.3

jobs:
  terraform-pr-checks:
    name: Terraform PR Validation
    runs-on: ubuntu-24.04
    defaults:
      run:
        working-directory: terraform

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Terraform
        uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: ${{ env.TERRAFORM_VERSION }}

      - name: Terraform Format Check
        id: fmt
        run: terraform fmt -check -recursive
        continue-on-error: true

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v6.3.0
        with:
          role-to-assume: ${{ vars.AWS_ROLE_ARN }}
          aws-region: ${{ env.AWS_REGION }}

      - name: Terraform Init
        id: init
        run: terraform init

      - name: Terraform Validate
        id: validate
        run: terraform validate -no-color

      - name: Terraform Plan
        id: plan
        run: terraform plan -no-color -input=false
        continue-on-error: true

      - name: Post PR Comment
        uses: actions/github-script@v7
        if: github.event_name == 'pull_request'
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          script: |
            const output = `#### Terraform Format and Style 🖌\`${{ steps.fmt.outcome }}\`
            #### Terraform Initialization ⚙️\`${{ steps.init.outcome }}\`
            #### Terraform Validation 🤖\`${{ steps.validate.outcome }}\`
            <details><summary>Validation Output</summary>

            \`\`\`
            ${{ steps.validate.outputs.stdout }}
            \`\`\`

            </details>

            #### Terraform Plan 📖\`${{ steps.plan.outcome }}\`

            <details><summary>Show Plan</summary>

            \`\`\`terraform
            ${{ steps.plan.outputs.stdout }}
            \`\`\`

            </details>

            *Pusher: @${{ github.actor }}, Action: \`${{ github.event_name }}\`, Workflow: \`${{ github.workflow }}\`*`;

            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: output
            })

      - name: Fail if format check failed
        if: steps.fmt.outcome == 'failure'
        run: |
          echo "❌ Terraform formatting check failed"
          echo "Run 'terraform fmt -recursive' to fix formatting"
          exit 1

      - name: Fail if plan failed
        if: steps.plan.outcome == 'failure'
        run: |
          echo "❌ Terraform plan failed"
          exit 1

      - name: PR Checks Complete
        run: |
          echo "✅ All Terraform PR checks passed"
          echo "Review the plan output in the PR comment"
```

#### Step 2: Commit Workflow

```powershell
# From repository root (d:\CCCP_Amazon)
cd d:\CCCP_Amazon

# Ensure workflow directory exists
mkdir -Force .github/workflows

# Create the workflow file (use your editor)
# Save content above to: .github/workflows/terraform-pr.yml

# Stage and commit
git add .github/workflows/terraform-pr.yml
git commit -m "feat(ci): add Terraform PR validation workflow"
git push origin main
```

---

### 7.4.3: Test PR Workflow

**Duration:** 10 minutes  
**Risk:** 🟢 LOW (test only, no infrastructure changes)

#### Step 1: Create Test Branch

```powershell
git checkout main
git pull origin main
git checkout -b test/terraform-pr-workflow
```

#### Step 2: Make Dummy Terraform Change

```powershell
cd terraform

# Add a comment to locals.tf (non-functional change)
# Open locals.tf and add:
# # Test comment for PR workflow validation
# After the first comment block

git add locals.tf
git commit -m "test: verify Terraform PR workflow"
git push origin test/terraform-pr-workflow
```

#### Step 3: Open Pull Request

1. Navigate to: `https://github.com/YOUR-ORG/CCCP_Amazon/pulls`
2. Click "New pull request"
3. Base: `main` ← Compare: `test/terraform-pr-workflow`
4. Click "Create pull request"
5. Title: "Test: Terraform PR Workflow"
6. Description: "Testing automated Terraform validation"
7. Click "Create pull request"

#### Step 4: Monitor Workflow

1. In PR page, scroll to "Checks" section
2. Watch "Terraform PR Validation" workflow run
3. Wait for completion (~2-3 minutes)

#### Expected Results

✅ Terraform Format and Style: success  
✅ Terraform Initialization: success  
✅ Terraform Validation: success  
✅ Terraform Plan: success  
✅ PR comment posted with plan output

#### Step 5: Verify PR Comment

PR comment should contain:
- Format check status
- Validation output
- Plan output (collapsed in details)
- Should show "No changes" in plan

#### Verification Checklist

- [ ] Workflow triggered automatically on PR
- [ ] All checks passed (green checkmarks)
- [ ] PR comment posted with plan output
- [ ] Plan shows "No changes" (comment change doesn't affect infrastructure)

#### Clean Up Test

```powershell
# Close and delete the test PR (don't merge)
# In GitHub UI: Close pull request → Delete branch

# Or via CLI:
git checkout main
git branch -D test/terraform-pr-workflow
git push origin --delete test/terraform-pr-workflow
```

**🛑 CHECKPOINT 3: PR Workflow Tested**

---

### 7.4.4: Plan Workflow

**Duration:** 15 minutes  
**Risk:** 🟢 LOW (read-only, generates plan artifact)

#### Step 1: Create Plan Workflow

**File:** `.github/workflows/terraform-plan.yml`

```yaml
name: Terraform Plan on Main

on:
  push:
    branches:
      - main
    paths:
      - 'terraform/**'
      - '.github/workflows/terraform-*.yml'

permissions:
  id-token: write
  contents: read

env:
  AWS_REGION: ap-south-1
  TERRAFORM_VERSION: 1.17.3

jobs:
  terraform-plan:
    name: Generate Terraform Plan
    runs-on: ubuntu-24.04
    defaults:
      run:
        working-directory: terraform

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Terraform
        uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: ${{ env.TERRAFORM_VERSION }}

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v6.3.0
        with:
          role-to-assume: ${{ vars.AWS_ROLE_ARN }}
          aws-region: ${{ env.AWS_REGION }}

      - name: Terraform Init
        run: terraform init

      - name: Terraform Plan
        run: terraform plan -out=tfplan -input=false

      - name: Upload Plan Artifact
        uses: actions/upload-artifact@v4
        with:
          name: tfplan-${{ github.sha }}
          path: terraform/tfplan
          retention-days: 5

      - name: Plan Summary
        run: |
          echo "✅ Terraform plan generated successfully"
          echo "📦 Plan artifact: tfplan-${{ github.sha }}"
          echo "🚀 To apply this plan, manually trigger the terraform-apply workflow"
          echo ""
          echo "Review the plan before applying:"
          terraform show tfplan

      - name: Post Summary
        run: |
          echo "### Terraform Plan Generated 📋" >> $GITHUB_STEP_SUMMARY
          echo "" >> $GITHUB_STEP_SUMMARY
          echo "**SHA:** ${{ github.sha }}" >> $GITHUB_STEP_SUMMARY
          echo "**Branch:** ${{ github.ref_name }}" >> $GITHUB_STEP_SUMMARY
          echo "**Author:** @${{ github.actor }}" >> $GITHUB_STEP_SUMMARY
          echo "" >> $GITHUB_STEP_SUMMARY
          echo "To apply this plan:" >> $GITHUB_STEP_SUMMARY
          echo "1. Go to Actions → Terraform Apply" >> $GITHUB_STEP_SUMMARY
          echo "2. Click 'Run workflow'" >> $GITHUB_STEP_SUMMARY
          echo "3. Enter plan SHA: \`${{ github.sha }}\`" >> $GITHUB_STEP_SUMMARY
          echo "4. Approve deployment to terraform-production" >> $GITHUB_STEP_SUMMARY
```

#### Step 2: Commit and Push

```powershell
cd d:\CCCP_Amazon

git add .github/workflows/terraform-plan.yml
git commit -m "feat(ci): add Terraform plan generation workflow"
git push origin main
```

#### Step 3: Monitor Workflow Execution

1. Navigate to: Actions tab
2. Find "Terraform Plan on Main" workflow
3. Watch execution (~2-3 minutes)

#### Expected Results

✅ Terraform Init: success  
✅ Terraform Plan: success  
✅ Plan artifact uploaded: `tfplan-{SHA}`  
✅ Plan summary posted

#### Step 4: Verify Plan Artifact

1. In workflow run, scroll to "Artifacts" section
2. See artifact: `tfplan-{SHA}` (expires in 5 days)
3. Note the commit SHA (needed for apply step)

#### Verification Checklist

- [ ] Workflow triggered on push to main
- [ ] Plan generated without errors
- [ ] Plan artifact uploaded
- [ ] Summary shows "No changes" (no infrastructure diff)
- [ ] Commit SHA recorded for next step

---

### 7.4.5: Apply Workflow

**Duration:** 15 minutes  
**Risk:** 🟡 MEDIUM (can modify infrastructure)

#### Step 1: Create Apply Workflow

**File:** `.github/workflows/terraform-apply.yml`

(See full content in PHASE-7-CICD-DESIGN.md - Workflow 3)

```yaml
name: Terraform Apply

on:
  workflow_dispatch:
    inputs:
      plan_sha:
        description: 'SHA of the plan to apply (from terraform-plan workflow)'
        required: true
        type: string

permissions:
  id-token: write
  contents: read

env:
  AWS_REGION: ap-south-1
  TERRAFORM_VERSION: 1.17.3

jobs:
  terraform-apply:
    name: Apply Terraform Changes
    runs-on: ubuntu-24.04
    environment: terraform-production
    defaults:
      run:
        working-directory: terraform

    steps:
      - name: Validate Plan SHA
        run: |
          if [[ ! "${{ inputs.plan_sha }}" =~ ^[a-f0-9]{40}$ ]]; then
            echo "❌ Invalid SHA format"
            exit 1
          fi

      - name: Checkout code at plan SHA
        uses: actions/checkout@v4
        with:
          ref: ${{ inputs.plan_sha }}

      - name: Setup Terraform
        uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: ${{ env.TERRAFORM_VERSION }}

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v6.3.0
        with:
          role-to-assume: ${{ vars.AWS_ROLE_ARN }}
          aws-region: ${{ env.AWS_REGION }}

      - name: Download Plan Artifact
        uses: actions/download-artifact@v4
        with:
          name: tfplan-${{ inputs.plan_sha }}
          path: terraform/

      - name: Verify Plan Exists
        run: |
          if [ ! -f "tfplan" ]; then
            echo "❌ Plan file not found"
            exit 1
          fi

      - name: Terraform Init
        run: terraform init

      - name: Show Plan Before Apply
        run: |
          echo "📋 Plan to be applied:"
          terraform show tfplan

      - name: Terraform Apply
        id: apply
        run: terraform apply -input=false tfplan

      - name: Apply Summary
        if: success()
        run: |
          echo "### ✅ Terraform Apply Successful" >> $GITHUB_STEP_SUMMARY
          echo "" >> $GITHUB_STEP_SUMMARY
          echo "**SHA:** ${{ inputs.plan_sha }}" >> $GITHUB_STEP_SUMMARY
          echo "**Applied by:** @${{ github.actor }}" >> $GITHUB_STEP_SUMMARY

      - name: Notify on Failure
        if: failure()
        run: |
          echo "### ❌ Terraform Apply Failed" >> $GITHUB_STEP_SUMMARY
```

#### Step 2: Commit and Push

```powershell
cd d:\CCCP_Amazon

git add .github/workflows/terraform-apply.yml
git commit -m "feat(ci): add Terraform apply workflow with approval gate"
git push origin main
```

**Note:** This push will trigger terraform-plan workflow. That's expected.

---

### 7.4.6: End-to-End Test

**Duration:** 20 minutes  
**Risk:** 🟢 LOW (test with non-critical change)

#### Test Scenario: Add a Tag

#### Step 1: Create Feature Branch

```powershell
git checkout main
git pull origin main
git checkout -b test/ci-cd-full-flow
```

#### Step 2: Make Safe Change

```powershell
cd terraform

# Edit locals.tf - add a test tag
# In the common_tags merge, add:
#   TestTag = "CI-CD-Pipeline-Test"
```

**File:** `terraform/locals.tf`

```hcl
# Update common_tags
common_tags = merge(
  var.common_tags,
  {
    Environment = var.environment
    Terraform   = "true"
    TestTag     = "CI-CD-Pipeline-Test"  # ADD THIS LINE
  }
)
```

#### Step 3: Commit and Push

```powershell
git add terraform/locals.tf
git commit -m "test: add test tag for CI/CD validation"
git push origin test/ci-cd-full-flow
```

#### Step 4: Open PR and Verify

1. Open PR on GitHub
2. Wait for "Terraform PR Validation" to complete
3. Review PR comment - should show 39 resources will be updated (tags added)
4. Verify plan looks correct

#### Step 5: Merge PR

1. Approve PR
2. Merge to main
3. Wait for "Terraform Plan on Main" to complete
4. Note the commit SHA from the workflow run

#### Step 6: Manual Apply

1. Navigate to Actions → Terraform Apply
2. Click "Run workflow"
3. Enter commit SHA from step 5
4. Click "Run workflow"
5. Wait for approval notification
6. Review plan in workflow logs
7. Click "Review deployments"
8. Select "terraform-production"
9. Click "Approve and deploy"
10. Watch apply complete

#### Step 7: Verify Changes Applied

```powershell
# From local machine
cd d:\CCCP_Amazon\terraform
git checkout main
git pull origin main

# Verify state is updated
terraform state pull > state-after-test.json

# Check a resource has the new tag
terraform state show aws_vpc.main | Select-String "TestTag"

# Should show: TestTag = "CI-CD-Pipeline-Test"
```

#### Verification Checklist

- [ ] PR workflow ran successfully
- [ ] PR comment posted with plan
- [ ] Plan workflow ran on merge
- [ ] Plan artifact created
- [ ] Apply workflow required approval
- [ ] Manual approval worked
- [ ] Apply completed successfully
- [ ] Tags added to all 39 resources
- [ ] State in S3 is updated

#### Clean Up Test Tag

```powershell
# Remove the test tag
cd d:\CCCP_Amazon\terraform

# Edit locals.tf - remove TestTag line
git add terraform/locals.tf
git commit -m "cleanup: remove CI/CD test tag"
git push origin main

# This will trigger plan workflow
# Then manually trigger apply workflow to remove the tags
```

**✅ CHECKPOINT 4: CI/CD Pipeline Tested End-to-End**

---

### 7.4.7: IAM Policy Migration (Optional but Recommended)

**Duration:** 20 minutes  
**Risk:** 🟡 MEDIUM (changing permissions)

**Note:** This step is optional initially. Can be done after CI/CD is stable for 1-2 weeks.

#### Detailed steps in separate section below

---

### 7.4.8: Monitoring & Documentation

**Duration:** 10 minutes  
**Risk:** 🟢 LOW

#### Update Documentation

1. Update README.md with CI/CD workflow instructions
2. Document approval process for team
3. Add runbook for common scenarios

#### Set Up Monitoring (Optional)

- GitHub email notifications for workflow failures
- Slack webhook for deployment notifications (future enhancement)

---

## Verification Procedures

### Post-Implementation Checklist

#### S3 Backend

- [ ] State file exists in S3
- [ ] Versioning enabled and working
- [ ] Encryption enabled (AES-256)
- [ ] Public access blocked
- [ ] State locking functional
- [ ] `terraform plan` shows no changes
- [ ] All 45 resources present

#### GitHub Actions

- [ ] PR workflow triggers on PR
- [ ] PR comments post plan output
- [ ] Plan workflow triggers on main push
- [ ] Plan artifacts upload successfully
- [ ] Apply workflow requires manual trigger
- [ ] Environment approval gate works
- [ ] Application CI/CD still works unaffected

#### IAM & Security

- [ ] OIDC authentication works
- [ ] No AWS credentials in GitHub secrets
- [ ] State file not exposed in logs
- [ ] Sensitive variables marked sensitive
- [ ] GitHub environment protection active

---

## Troubleshooting Guide

### Issue: State Migration Failed

**Symptoms:** terraform init -migrate-state errors

**Solution:**
```powershell
# Remove backend configuration
# Comment out backend block in versions.tf
terraform init -reconfigure
# Restore from backup if needed
cp terraform.tfstate.pre-migration-TIMESTAMP terraform.tfstate
```

---

### Issue: Workflow Can't Authenticate

**Symptoms:** AWS credentials error in GitHub Actions

**Solution:**
1. Verify `AWS_ROLE_ARN` variable is set in repository
2. Check OIDC provider trust policy includes repository
3. Verify role has necessary permissions

---

### Issue: State Locking Conflicts

**Symptoms:** "Error acquiring the state lock"

**Solution:**
```powershell
# Check for stale locks in S3
aws s3 ls s3://cccp-amazon-terraform-state-463605761271/prod/

# If .terraform.lock.info exists and shouldn't:
aws s3 rm s3://cccp-amazon-terraform-state-463605761271/prod/.terraform.lock.info

# Then retry operation
```

---

## Rollback Procedures

See PHASE-7-REMOTE-STATE-DESIGN.md "Rollback Plan" section for detailed procedures.

---

## Post-Implementation Tasks

### Week 1

- [ ] Monitor all Terraform workflow runs
- [ ] Collect team feedback on approval process
- [ ] Document any issues encountered
- [ ] Review workflow run times

### Month 1

- [ ] Review deployment frequency and patterns
- [ ] Consider implementing least-privilege IAM policies
- [ ] Evaluate adding security scanning (tfsec/checkov)
- [ ] Consider cost estimation in PRs (Infracost)

### Ongoing

- [ ] Monthly review of S3 storage costs
- [ ] Quarterly review of IAM permissions
- [ ] Keep Terraform and actions up to date
- [ ] Archive old plan artifacts

---

## Success Criteria

**Phase 7.3 (S3 Backend):**
- ✅ State migrated to S3 without data loss
- ✅ All 45 resources present and accessible
- ✅ State locking functional
- ✅ Local backups retained

**Phase 7.4 (CI/CD):**
- ✅ PR validation workflow operational
- ✅ Plan workflow generates artifacts
- ✅ Apply workflow requires approval
- ✅ End-to-end test successful
- ✅ Application CI/CD unaffected

---

## Approval Required

🛑 **DO NOT EXECUTE WITHOUT APPROVAL**

**To Proceed:**
Reply with: "Approved - Execute Phase 7 implementation"

---

**Document Version:** 1.0  
**Last Updated:** December 7, 2026  
**Estimated Total Time:** 2-3 hours
