# Phase 7.4: Terraform GitHub Actions CI/CD Design

**Date:** December 7, 2026  
**Status:** 📋 DESIGN PHASE - AWAITING APPROVAL  
**Current State:** S3 remote state operational, manual Terraform execution  
**Target State:** Automated Terraform CI/CD with approval gates

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Current State Analysis](#current-state-analysis)
3. [Design Principles](#design-principles)
4. [Workflow Architecture](#workflow-architecture)
5. [GitHub Environments & Protection](#github-environments--protection)
6. [Security Scanning Integration](#security-scanning-integration)
7. [Workflow Coexistence](#workflow-coexistence)
8. [Sensitive Data Protection](#sensitive-data-protection)
9. [Concurrency Control](#concurrency-control)
10. [Testing Strategy](#testing-strategy)
11. [Risk Assessment](#risk-assessment)

---

## Executive Summary

### Objectives

Create a **separate** GitHub Actions workflow for Terraform infrastructure management that:

- ✅ Validates Terraform changes on pull requests
- ✅ Runs security scans (tfsec/checkov) automatically
- ✅ Generates plan artifacts for review before applying
- ✅ Requires manual approval before infrastructure changes
- ✅ Uses S3 remote state with locking
- ✅ Prevents concurrent deployments
- ✅ Protects sensitive data in plan outputs
- ✅ Coexists with existing application CI/CD workflow

### Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Workflow Separation** | Separate `.github/workflows/terraform-*.yml` files | Clear separation of concerns, independent triggers |
| **Authentication** | Reuse existing GitHub OIDC role | No new IAM setup needed, consistent auth pattern |
| **Approval Gate** | GitHub Environment `terraform-production` | Native GitHub approval UI, audit trail included |
| **Security Scanning** | tfsec + optional checkov | Lightweight static analysis, catches common misconfigurations |
| **Plan Visibility** | Sanitized plan in PR comments | Review changes before merge, hide sensitive values |
| **Apply Trigger** | Manual `workflow_dispatch` only | Never auto-apply infrastructure changes |
| **Concurrency** | Workflow-level concurrency group | Prevent overlapping terraform apply operations |
| **State Backend** | Existing S3 backend with use_lockfile | Already configured and tested |

### Success Criteria

✅ PR validation runs automatically on terraform changes  
✅ Security scans detect misconfigurations before merge  
✅ Plan output is visible in PR comments without exposing secrets  
✅ Manual approval required before any infrastructure change  
✅ Terraform state locking prevents concurrent modifications  
✅ Application CI/CD workflow continues to work unchanged  
✅ All workflow runs are auditable with approval history

---

## Current State Analysis

### Infrastructure Management (Manual)

**Current Workflow:**
```
Developer Local Machine
   ├── Edit terraform/*.tf files
   ├── terraform plan (review changes)
   ├── terraform apply (manual approval)
   └── git commit & push
```

**State:** 39 Terraform-managed resources, S3 remote backend operational

**Gaps:**
- ❌ No automated validation on PRs
- ❌ No pre-merge security scanning
- ❌ No standardized plan review process
- ❌ Manual approval not tracked/auditable
- ❌ Potential for drift between code and infrastructure

---

### Application CI/CD (Existing - DO NOT MODIFY)

**File:** `.github/workflows/ci-cd.yml`

**Purpose:** Build and deploy application containers to ECS

**Trigger:** Push to `main` branch

**Flow:**
```
1. Build frontend & backend Docker images
2. Run security scans (Gitleaks, Trivy)
3. Push images to Amazon ECR
4. Deploy to ECS with force-new-deployment
5. Wait for services to stabilize
```

**Authentication:**
```yaml
permissions:
  id-token: write
  contents: read

- name: Configure AWS credentials
  uses: aws-actions/configure-aws-credentials@v6.3.0
  with:
    role-to-assume: ${{ vars.AWS_ROLE_ARN }}
    aws-region: ap-south-1
```

**IAM Role:** `CCCP-Amazon-GitHubActions-Role`  
**Current Policy:** `AdministratorAccess` (temporary - needs replacement)

**Status:** ✅ **Working perfectly - DO NOT MODIFY**

---

### GitHub OIDC Configuration

**OIDC Provider:**
- URL: `token.actions.githubusercontent.com`
- Client ID: `sts.amazonaws.com`
- Thumbprint: `ab9d0263244dd0326eb67015705a667e79cfe998`
- Status: ✅ Already configured in Terraform

**IAM Role:**
- Name: `CCCP-Amazon-GitHubActions-Role`
- ARN: `arn:aws:iam::463605761271:role/CCCP-Amazon-GitHubActions-Role`
- Trust Policy: Repository-scoped (`repo:Yogeshwar312205@195626097/CCCP_Amazon@1401499902:ref:refs/heads/main`)

**Existing Terraform Resource:**
```hcl
resource "aws_iam_role" "github_actions" {
  name        = "${local.name_prefix}-GitHubActions-Role"
  description = "OIDC role for GitHub Actions CI/CD deployment of CCCP Amazon"
  
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Principal = {
        Federated = aws_iam_openid_connect_provider.github.arn
      }
      Action = "sts:AssumeRoleWithWebIdentity"
      Condition = {
        StringEquals = {
          "${local.github_oidc_url}:aud" = "sts.amazonaws.com"
          "${local.github_oidc_url}:sub" = local.github_repo_full
        }
      }
    }]
  })
}
```

**Current Permissions:** AdministratorAccess (analyzed separately in IAM Permission Analysis document)

---

## Design Principles

### 1. Separation of Concerns

```
┌──────────────────────────────────────────────────────┐
│          Application CI/CD Workflow                  │
│  (.github/workflows/ci-cd.yml)                       │
├──────────────────────────────────────────────────────┤
│  Trigger: Push to main                               │
│  Purpose: Build & deploy application code            │
│  Actions: Docker build → ECR push → ECS deploy       │
│  Status:  ✅ UNCHANGED                               │
└──────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────┐
│       Terraform Infrastructure Workflow              │
│  (.github/workflows/terraform-*.yml) NEW             │
├──────────────────────────────────────────────────────┤
│  Trigger: PR + Manual                                │
│  Purpose: Manage infrastructure as code              │
│  Actions: Validate → Plan → Approve → Apply          │
│  Status:  🆕 TO BE CREATED                           │
└──────────────────────────────────────────────────────┘
```

**Separation Guarantees:**

- ✅ Application code changes do NOT trigger Terraform workflow
- ✅ Terraform changes do NOT trigger application deployment
- ✅ Workflows can run independently and concurrently
- ✅ Each workflow has dedicated purpose and permissions
- ✅ Shared OIDC authentication, separate IAM policies (future)

---

### 2. Safety First (Never Auto-Apply)

**Golden Rules:**

1. **Never auto-apply** - Always require explicit human approval
2. **Plan on PR** - Show changes before merging to main
3. **Re-plan on main** - Generate fresh plan after merge
4. **Manual apply trigger** - Use `workflow_dispatch` input
5. **Environment gate** - GitHub Environment approval required
6. **Fail safe** - Errors block progression, never force through

**Flow:**
```
PR Opened
   ↓
Automated Plan (read-only)
   ↓
Code Review + Plan Review
   ↓
Merge to Main
   ↓
Generate Official Plan (read-only)
   ↓
⏸️  PAUSE - Requires Manual Trigger ⏸️
   ↓
Workflow Dispatch with Plan SHA
   ↓
⏸️  PAUSE - Requires Approval ⏸️
   ↓
Terraform Apply (write)
```

---

### 3. Fail Fast with Validation

**PR Checks (All Must Pass):**

```yaml
1. terraform fmt -check    → Enforce code formatting
2. terraform init          → Verify configuration syntax
3. terraform validate      → Validate resource definitions
4. tfsec scan             → Security misconfiguration check
5. terraform plan         → Verify changes are valid
```

**If ANY check fails:**
- ❌ PR status check marked as failed
- ❌ Merge blocked (if branch protection enabled)
- ❌ Clear error message in PR comment
- ✅ Developer fixes and pushes new commit
- ✅ Checks re-run automatically

---

### 4. Audit Everything

**GitHub Provides Built-in Audit Trail:**

| Event | Logged Information |
|-------|-------------------|
| PR Created | Author, timestamp, terraform changes |
| Workflow Run | Trigger, actor, duration, outcome |
| Plan Generated | SHA, changes, outputs |
| Approval Requested | Environment, required reviewers |
| Approval Granted | Approver identity, timestamp |
| Apply Executed | Executor, plan SHA, results |

**Retention:** GitHub Actions logs retained for 90 days (configurable)

---

## Workflow Architecture

### Overall Developer Experience

```
┌──────────────────────────────────────────────────────────────┐
│  1. Developer creates feature branch                         │
│     git checkout -b terraform/add-cloudwatch-alarms          │
│     Edit: terraform/cloudwatch.tf                            │
│     git commit -m "Add ALB CloudWatch alarms"                │
│     git push origin terraform/add-cloudwatch-alarms          │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  2. Open pull request                                        │
│     Triggers: terraform-pr.yml                               │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  3. Automated PR validation (read-only)                      │
├──────────────────────────────────────────────────────────────┤
│  ✓ terraform fmt -check                                      │
│  ✓ terraform init                                            │
│  ✓ terraform validate                                        │
│  ✓ tfsec scan (security check)                               │
│  ✓ terraform plan                                            │
│  ✓ Post sanitized plan as PR comment                         │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  4. Code review                                              │
│     • Review Terraform code changes                          │
│     • Review plan output in PR comment                       │
│     • Verify security scan passed                            │
│     • Request changes OR approve                             │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  5. Merge to main                                            │
│     Triggers: terraform-plan.yml                             │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  6. Generate official plan on main (read-only)               │
├──────────────────────────────────────────────────────────────┤
│  ✓ terraform init                                            │
│  ✓ terraform plan -out=tfplan                                │
│  ✓ Upload plan artifact (expires in 5 days)                  │
│  ⏸️  Workflow completes - NO AUTOMATIC APPLY                 │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  7. Manual apply trigger (workflow_dispatch)                 │
│     • Authorized user clicks "Run workflow"                  │
│     • Enters plan SHA from step 6                            │
│     • Workflow starts, pauses at environment gate            │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  8. Manual approval required                                 │
│     • GitHub notifies required reviewers                     │
│     • Reviewer inspects plan artifact                        │
│     • Reviewer approves or rejects                           │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  9. Terraform apply (write)                                  │
├──────────────────────────────────────────────────────────────┤
│  ✓ Download plan artifact                                    │
│  ✓ terraform init                                            │
│  ✓ terraform apply tfplan                                    │
│  ✓ Post results to workflow summary                          │
└──────────────────────────────────────────────────────────────┘
```

---

### Three Distinct Workflows

#### Workflow 1: PR Validation

**File:** `.github/workflows/terraform-pr.yml`

**Trigger:**
```yaml
on:
  pull_request:
    branches: [main]
    paths:
      - 'terraform/**'
      - '.github/workflows/terraform-*.yml'
```

**Permissions:**
```yaml
permissions:
  id-token: write        # OIDC authentication
  contents: read         # Read repository code
  pull-requests: write   # Post comments on PR
```

**Jobs:**
1. `terraform-pr-checks` - Validates Terraform configuration
2. `terraform-security-scan` - Runs tfsec/checkov

**Outputs:**
- PR comment with formatted plan
- Status check (pass/fail)
- Security scan results

**Key Features:**
- ✅ Runs automatically on PR open/update
- ✅ Read-only AWS access (terraform plan only)
- ✅ Sanitizes sensitive values in plan output
- ✅ Fails PR if format check fails
- ✅ Posts results as PR comment

---

#### Workflow 2: Plan on Main

**File:** `.github/workflows/terraform-plan.yml`

**Trigger:**
```yaml
on:
  push:
    branches: [main]
    paths:
      - 'terraform/**'
      - '.github/workflows/terraform-*.yml'
```

**Permissions:**
```yaml
permissions:
  id-token: write   # OIDC authentication
  contents: read    # Read repository code
```

**Jobs:**
1. `terraform-plan-main` - Generates official plan artifact

**Outputs:**
- Plan artifact uploaded with retention (5 days)
- Workflow summary with plan SHA
- Instructions for manual apply

**Key Features:**
- ✅ Runs automatically after merge to main
- ✅ Generates plan file for apply workflow
- ✅ Artifact named with commit SHA for traceability
- ✅ Does NOT apply automatically
- ✅ Expires old plans automatically

---

#### Workflow 3: Apply with Approval

**File:** `.github/workflows/terraform-apply.yml`

**Trigger:**
```yaml
on:
  workflow_dispatch:
    inputs:
      plan_sha:
        description: 'SHA of the plan to apply'
        required: true
        type: string
```

**Permissions:**
```yaml
permissions:
  id-token: write   # OIDC authentication
  contents: read    # Read repository code
```

**Environment:**
```yaml
environment: terraform-production  # 🔒 Approval gate
```

**Jobs:**
1. `terraform-apply` - Applies approved plan artifact

**Outputs:**
- Workflow summary with apply results
- Failure notification if apply fails

**Key Features:**
- ✅ Manual trigger only (workflow_dispatch)
- ✅ Requires GitHub Environment approval
- ✅ Validates plan SHA format
- ✅ Downloads plan artifact matching SHA
- ✅ Applies exact plan that was reviewed
- ✅ Fails if plan artifact not found

---

## GitHub Environments & Protection

### Environment: `terraform-production`

**Purpose:** Require manual approval before terraform apply

**Configuration Steps:**

1. Navigate to: `Repository Settings → Environments → New environment`
2. Name: `terraform-production`
3. Configure protection rules:

```yaml
Environment Protection Rules:
  
  ✅ Required reviewers: 1
     Reviewers: @Yogeshwar312205@195626097
     
  ✅ Wait timer: 0 minutes
     (Optional: Set to 5 minutes for cooldown period)
     
  ✅ Deployment branches: Selected branches
     Allowed branches: main only
     
  ⬜ Prevent self-review: Optional
     (If enabled, actor who triggered workflow cannot approve)
```

**Environment Variables:**
```yaml
AWS_REGION: ap-south-1
AWS_ACCOUNT_ID: "463605761271"
```

**Environment Secrets:**
- None needed (OIDC authentication)

---

### Approval Flow

```
┌────────────────────────────────────────────────────┐
│  1. User triggers terraform-apply workflow         │
│     • Enters plan SHA from previous run            │
│     • Workflow starts executing                    │
└────────────────────────────────────────────────────┘
                     │
                     ▼
┌────────────────────────────────────────────────────┐
│  2. Workflow reaches environment gate              │
│     • Pauses at: environment: terraform-production │
│     • GitHub creates deployment request            │
└────────────────────────────────────────────────────┘
                     │
                     ▼
┌────────────────────────────────────────────────────┐
│  3. Notification sent to required reviewers        │
│     • Email/GitHub notification                    │
│     • Shows workflow details and plan SHA          │
└────────────────────────────────────────────────────┘
                     │
                     ▼
┌────────────────────────────────────────────────────┐
│  4. Reviewer inspects the plan                     │
│     • Download plan artifact from previous run     │
│     • Review changes: terraform show tfplan        │
│     • Verify changes match expectations            │
└────────────────────────────────────────────────────┘
                     │
                     ▼
┌────────────────────────────────────────────────────┐
│  5. Reviewer makes decision                        │
│     ✅ Approve → Workflow continues                │
│     ❌ Reject  → Workflow stops                    │
└────────────────────────────────────────────────────┘
                     │
                     ▼
┌────────────────────────────────────────────────────┐
│  6. If approved: terraform apply executes          │
│     • Infrastructure changes applied               │
│     • Results posted to workflow summary           │
└────────────────────────────────────────────────────┘
```

---

### Audit Trail

**GitHub automatically logs:**

| Event | Information Captured |
|-------|---------------------|
| Deployment Requested | Timestamp, actor, environment, plan SHA |
| Approval Granted | Approver identity, timestamp, comment |
| Approval Rejected | Rejector identity, timestamp, reason |
| Deployment Started | Timestamp, approved by |
| Deployment Completed | Duration, outcome, logs |

**Access Audit Trail:**
1. Go to: `Repository → Actions → Terraform Apply workflow`
2. Click on specific workflow run
3. View: "Review deployments" section
4. See: Who approved, when, and any comments

**Retention:** 90 days (GitHub default for Actions logs)

---

## Security Scanning Integration

### Tool Selection: tfsec

**Why tfsec:**
- ✅ Lightweight and fast (< 1 minute for our config)
- ✅ No external service/account required
- ✅ Comprehensive AWS rule coverage (500+ checks)
- ✅ Actively maintained (Aqua Security)
- ✅ GitHub Action available
- ✅ Clear documentation and remediation guidance

**Alternative: checkov (optional)**
- More comprehensive (covers more cloud providers)
- Slower execution time
- Can be added later if needed

---

### tfsec Integration

**GitHub Action:**
```yaml
- name: Run tfsec security scan
  uses: aquasecurity/tfsec-action@v1.0.3
  with:
    working_directory: terraform
    soft_fail: false           # Fail PR if issues found
    format: sarif
    additional_args: --minimum-severity MEDIUM

- name: Upload tfsec results to GitHub Security
  uses: github/codeql-action/upload-sarif@v3
  if: always()
  with:
    sarif_file: tfsec.sarif
```

**Key Features:**
- Runs on every PR
- Checks for 500+ security misconfigurations
- Uploads results to GitHub Security tab
- Fails PR if HIGH or CRITICAL issues found
- Shows remediation steps in output

---

### Example Security Checks

**What tfsec catches:**

✅ **IAM:**
- Overly permissive policies (wildcard resources/actions)
- Missing MFA requirements
- Unused IAM resources

✅ **Network:**
- Security groups with 0.0.0.0/0 ingress
- Missing VPC flow logs
- Public subnets with auto-assign public IP

✅ **Storage:**
- S3 buckets without encryption
- S3 buckets allowing public access
- Missing versioning on critical buckets

✅ **Compute:**
- ECS task definitions with privileged containers
- Missing container read-only root filesystem
- Task definitions pulling :latest tags

✅ **Data:**
- RDS instances without encryption
- RDS instances without backup retention
- Databases in public subnets

---

### Handling False Positives

**Option 1: Inline Ignore**
```hcl
resource "aws_security_group_rule" "allow_all_egress" {
  #tfsec:ignore:aws-vpc-no-public-egress-sgr
  type        = "egress"
  from_port   = 0
  to_port     = 0
  protocol    = "-1"
  cidr_blocks = ["0.0.0.0/0"]
  
  # Justification: Egress to internet required for package updates
}
```

**Option 2: Configuration File**
```yaml
# terraform/.tfsec/config.yml
exclude:
  - aws-vpc-no-public-egress-sgr  # Justified: Need internet egress
```

---

## Workflow Coexistence

### How Two Workflows Coexist

#### Scenario 1: Application Code Change

```
Developer pushes application code change
   ├── client/src/App.jsx modified
   ├── server/routes/api.js modified
   └── No terraform/** files modified

Result:
   ✅ ci-cd.yml triggers (application deployment)
   ❌ terraform-*.yml does NOT trigger
   
Application deployed to ECS without infrastructure changes
```

---

#### Scenario 2: Terraform Code Change

```
Developer pushes infrastructure change
   ├── terraform/alb.tf modified
   ├── No client/** or server/** files modified
   └── Terraform only

Result:
   ❌ ci-cd.yml does NOT trigger
   ✅ terraform-pr.yml triggers (on PR)
   ✅ terraform-plan.yml triggers (after merge)
   
Infrastructure plan generated, waits for manual apply
```

---

#### Scenario 3: Both Changed (Coordinated Deployment)

```
Developer pushes both application + infrastructure
   ├── terraform/ecs_services.tf (increase desired_count)
   ├── server/routes/api.js (new endpoint)
   └── Both modified

Result:
   ✅ terraform-pr.yml triggers (validates infra)
   ✅ After merge: terraform-plan.yml generates plan
   ⏸️  Manual: Apply infrastructure changes first
   ✅ ci-cd.yml triggers (deploys application)
   
Recommended order:
   1. Apply infrastructure changes (terraform apply)
   2. Wait for infrastructure stabilization
   3. Push application code (triggers ci-cd.yml)
```

---

### Path-Based Filtering

**Application CI/CD Triggers:**
```yaml
on:
  push:
    branches: [main]
    # No path filter = triggers on ALL pushes to main
```

**Terraform CI/CD Triggers:**
```yaml
on:
  pull_request:
    branches: [main]
    paths:
      - 'terraform/**'                      # Terraform config changes
      - '.github/workflows/terraform-*.yml' # Workflow changes
```

**Key Points:**
- Application workflow triggers on EVERY push to main
- Terraform workflows trigger ONLY when terraform files change
- Workflows can run simultaneously without conflicts
- S3 state locking prevents concurrent terraform operations

---

### Shared vs. Separate Resources

**Shared Resources:**
- ✅ AWS IAM Role: `CCCP-Amazon-GitHubActions-Role` (both workflows use same OIDC role)
- ✅ GitHub OIDC Provider
- ✅ GitHub repository secrets/variables

**Separate Resources:**
- ✅ Workflow files (`.github/workflows/*.yml`)
- ✅ Trigger conditions (`push` vs `pull_request`, path filters)
- ✅ GitHub Environments (`terraform-production` used only by terraform-apply)
- ✅ Artifact namespaces (application uses ECR, terraform uses GitHub Artifacts)

**Conflict Prevention:**
- ✅ Terraform state locking prevents concurrent applies
- ✅ Different workflow names prevent confusion
- ✅ Different job names prevent conflicts
- ✅ Path filters prevent unnecessary triggers

---

## Sensitive Data Protection

### Problem: Terraform Plan May Contain Secrets

**Sensitive Values in Terraform:**
```hcl
variable "db_password" {
  type      = string
  sensitive = true  # Masked in terraform output
}

resource "aws_db_instance" "main" {
  password = var.db_password  # 🔒 Should not appear in logs
}
```

**Risk:** Plan output posted to PR comments could expose sensitive values

---

### Solution 1: Terraform Sensitive Variables

**All sensitive variables marked:**
```hcl
# terraform/variables.tf
variable "db_password" {
  description = "RDS master password"
  type        = string
  sensitive   = true  # ✅ Terraform masks this
}

variable "db_username" {
  description = "RDS master username"
  type        = string
  sensitive   = true  # ✅ Terraform masks this
}
```

**Terraform behavior:**
```
# terraform plan output
  ~ password = (sensitive value)
  ~ username = (sensitive value)
```

---

### Solution 2: Plan Output Sanitization

**Workflow step to sanitize plan:**
```yaml
- name: Terraform Plan
  id: plan
  run: terraform plan -no-color -input=false
  continue-on-error: true

- name: Sanitize Plan Output
  id: sanitize
  run: |
    # Remove any potential sensitive patterns
    echo "${{ steps.plan.outputs.stdout }}" \
      | sed 's/password[[:space:]]*=[[:space:]]*"[^"]*"/password = "(redacted)"/g' \
      | sed 's/token[[:space:]]*=[[:space:]]*"[^"]*"/token = "(redacted)"/g' \
      > sanitized_plan.txt

- name: Post PR Comment
  uses: actions/github-script@v7
  with:
    script: |
      const fs = require('fs');
      const plan = fs.readFileSync('sanitized_plan.txt', 'utf8');
      
      github.rest.issues.createComment({
        issue_number: context.issue.number,
        owner: context.repo.owner,
        repo: context.repo.repo,
        body: `#### Terraform Plan\n\`\`\`terraform\n${plan}\n\`\`\``
      });
```

---

### Solution 3: Truncate Large Plans

**Problem:** Very large plans (thousands of lines) clutter PR comments

**Solution:**
```yaml
- name: Post PR Comment
  uses: actions/github-script@v7
  with:
    script: |
      const output = `${{ steps.plan.outputs.stdout }}`;
      const maxLength = 65000;  // GitHub comment limit
      
      let planOutput = output;
      if (output.length > maxLength) {
        planOutput = output.substring(0, maxLength) + 
          '\n\n... (truncated)\n\n' +
          'Full plan available in workflow logs';
      }
      
      github.rest.issues.createComment({
        issue_number: context.issue.number,
        owner: context.repo.owner,
        repo: context.repo.repo,
        body: `#### Terraform Plan\n\`\`\`terraform\n${planOutput}\n\`\`\``
      });
```

---

### Solution 4: Plan Artifact Download (Best for Review)

**For manual apply approval:**
```yaml
# In terraform-plan.yml
- name: Terraform Plan
  run: terraform plan -out=tfplan

- name: Create human-readable plan
  run: terraform show tfplan > plan.txt

- name: Upload Plan Artifacts
  uses: actions/upload-artifact@v4
  with:
    name: tfplan-${{ github.sha }}
    path: |
      terraform/tfplan
      terraform/plan.txt
    retention-days: 5
```

**Reviewer downloads plan artifact before approval:**
```bash
# Download from GitHub Actions UI → Artifacts
# Review locally:
cat plan.txt | less
```

**Benefits:**
- ✅ Full plan available for review
- ✅ No sensitive data in PR comments
- ✅ No GitHub comment size limits
- ✅ Reviewer can search/filter plan output

---

### Current Sensitive Values

**What needs protection:**

| Variable | Current State | Protection |
|----------|---------------|-----------|
| `db_password` | In terraform.tfvars (gitignored) | ✅ Already marked sensitive |
| `db_username` | In terraform.tfvars | ✅ Already marked sensitive |
| AWS Account ID | In versions.tf (public repo risk) | ⚠️ Consider as variable |
| ALB DNS name | Output value | ✅ Not sensitive |
| RDS endpoint | Output value | ⚠️ Could mark sensitive |

**Recommendation:** Keep current approach, all sensitive variables already protected

---

## Concurrency Control

### Problem: Concurrent Terraform Operations

**Scenario:**
```
User A triggers terraform-apply with plan SHA abc123
   ↓ (2 minutes later, while still running)
User B triggers terraform-apply with plan SHA def456
   ↓
Both workflows try to modify infrastructure simultaneously
   ↓
Result: State locking conflict OR partial apply OR corruption
```

---

### Solution 1: S3 State Locking (Already Configured)

**S3 Native Locking:**
```hcl
# terraform/versions.tf
backend "s3" {
  bucket       = "cccp-amazon-terraform-state-463605761271"
  key          = "terraform.tfstate"
  region       = "ap-south-1"
  encrypt      = true
  use_lockfile = true  # ✅ S3 native locking
}
```

**Behavior:**
1. Workflow A acquires lock file `.terraform.lock.info`
2. Workflow B attempts to acquire lock
3. Workflow B fails with error: "Error locking state"
4. Workflow A completes, releases lock
5. Workflow B can retry (manual)

**Protection:** ✅ Prevents state corruption

**Limitation:** ❌ User B's workflow fails (not queued)

---

### Solution 2: GitHub Workflow Concurrency

**Add to terraform-apply.yml:**
```yaml
name: Terraform Apply

on:
  workflow_dispatch:
    inputs:
      plan_sha:
        required: true

concurrency:
  group: terraform-apply  # Only one apply at a time
  cancel-in-progress: false  # Don't cancel running apply

jobs:
  terraform-apply:
    runs-on: ubuntu-24.04
    environment: terraform-production
    # ...
```

**Behavior:**
1. Workflow A starts executing
2. Workflow B is queued (not started)
3. GitHub UI shows: "Waiting for in-progress run to complete"
4. Workflow A completes
5. Workflow B starts automatically

**Protection:** ✅ Prevents concurrent applies at GitHub level

**Benefit:** ✅ Second workflow queued (not failed)

---

### Solution 3: Combined Approach (Recommended)

**Use both mechanisms:**

```yaml
# .github/workflows/terraform-apply.yml
concurrency:
  group: terraform-${{ github.event.inputs.plan_sha }}
  cancel-in-progress: false

# terraform/versions.tf
backend "s3" {
  use_lockfile = true  # S3 locking
}
```

**Protection Layers:**

1. **GitHub Concurrency:** Prevents multiple workflows from starting
2. **S3 State Locking:** Prevents concurrent state modifications (defense in depth)

**Result:**
- ✅ Only one terraform apply runs at a time
- ✅ Subsequent applies are queued, not failed
- ✅ State corruption impossible
- ✅ Clear UI feedback for waiting workflows

---

### Concurrency Scope

**Separate Concurrency Groups:**

```yaml
# terraform-pr.yml (read-only operations)
# NO concurrency limit - multiple PRs can validate simultaneously

# terraform-plan.yml (read-only operations)
concurrency:
  group: terraform-plan
  # Multiple plans can run, but only one at a time per branch

# terraform-apply.yml (write operations)
concurrency:
  group: terraform-apply
  cancel-in-progress: false
  # ONLY ONE apply across entire repository
```

**Rationale:**
- Multiple PRs can run validation concurrently (read-only, no conflicts)
- Only one apply can run at a time (write operation, state lock required)

---

## Testing Strategy

### Phase 1: Workflow Validation (Local)

**Test workflows locally before committing:**

```bash
# Install act (GitHub Actions local runner)
# https://github.com/nektos/act

# Test PR workflow
act pull_request -W .github/workflows/terraform-pr.yml \
  --secret AWS_ROLE_ARN=arn:aws:iam::463605761271:role/CCCP-Amazon-GitHubActions-Role

# Test plan workflow
act push -W .github/workflows/terraform-plan.yml

# Test apply workflow (dry-run only)
act workflow_dispatch -W .github/workflows/terraform-apply.yml \
  --input plan_sha=abc123...
```

**Limitations of local testing:**
- ❌ OIDC authentication won't work (requires GitHub context)
- ✅ Syntax and step validation works
- ✅ Catches basic errors before commit

---

### Phase 2: Sandbox Testing (Recommended)

**Create a test branch and PR:**

```bash
# 1. Create test branch
git checkout -b test/terraform-workflow

# 2. Make trivial terraform change
echo "# Test comment" >> terraform/README.md
git add terraform/README.md
git commit -m "Test: Trigger terraform workflow"

# 3. Push and open PR
git push origin test/terraform-workflow
# Open PR on GitHub

# 4. Observe workflow execution
# - Check workflow runs in Actions tab
# - Verify PR comment posted
# - Verify status checks appear
# - Verify security scan runs

# 5. Merge PR and observe terraform-plan workflow
# - Verify plan artifact generated
# - Verify plan SHA in workflow summary

# 6. Test terraform-apply workflow
# - Manually trigger with plan SHA
# - Observe environment approval gate
# - Approve (or reject) deployment
# - Verify terraform apply runs (or stops)

# 7. Clean up
git checkout main
git branch -D test/terraform-workflow
```

---

### Phase 3: Production Rollout

**Gradual rollout approach:**

1. **Week 1: Validation Only**
   - Deploy terraform-pr.yml only
   - No apply workflow yet
   - Team gets familiar with PR checks
   - Identify and fix any issues

2. **Week 2: Plan Workflow**
   - Deploy terraform-plan.yml
   - Generates plan artifacts
   - Team reviews plan artifacts manually
   - No automated apply

3. **Week 3: Manual Apply with Approval**
   - Deploy terraform-apply.yml
   - Require approval from 2+ reviewers initially
   - Test with low-risk changes (tags, descriptions)

4. **Week 4+: Normal Operations**
   - Reduce approval requirement to 1 reviewer
   - Use for all infrastructure changes
   - Monitor for issues

---

### Success Criteria for Each Phase

**Phase 1 (Validation):**
- ✅ Workflow triggers on PR
- ✅ All checks complete successfully
- ✅ PR comment posted with plan
- ✅ Status check blocks merge if validation fails

**Phase 2 (Plan):**
- ✅ Workflow triggers on merge to main
- ✅ Plan artifact generated
- ✅ Artifact downloadable from GitHub UI
- ✅ Plan SHA visible in workflow summary

**Phase 3 (Apply):**
- ✅ Manual trigger works
- ✅ Environment approval gate activates
- ✅ Reviewer can download and inspect plan
- ✅ Approval permits workflow to continue
- ✅ Rejection stops workflow
- ✅ terraform apply executes successfully
- ✅ Infrastructure changes reflect in AWS

---

## Risk Assessment

### Risk 1: Workflow Triggers Application Deployment

**Scenario:** Terraform workflow accidentally triggers application build/deploy

**Likelihood:** Low  
**Impact:** Medium (unnecessary ECS deployments)

**Mitigation:**
- ✅ Separate workflow files
- ✅ Path-based triggers (`terraform/**`)
- ✅ No dependencies between workflows

**Residual Risk:** Minimal

---

### Risk 2: Sensitive Data Exposure in PR Comments

**Scenario:** Database password or other secrets appear in PR comments

**Likelihood:** Low  
**Impact:** High (credential compromise)

**Mitigation:**
- ✅ All sensitive variables marked with `sensitive = true`
- ✅ Terraform automatically masks sensitive values
- ✅ Plan output sanitization script
- ✅ Plan artifacts not public (GitHub authentication required)

**Residual Risk:** Low

---

### Risk 3: Unauthorized Terraform Apply

**Scenario:** Unauthorized user triggers infrastructure changes

**Likelihood:** Low  
**Impact:** High (infrastructure damage)

**Mitigation:**
- ✅ GitHub Environment requires approval
- ✅ OIDC trust policy restricts repository
- ✅ GitHub branch protection prevents direct pushes
- ✅ Audit trail logs all approvals

**Additional Recommendation:**
- Configure GitHub Environment to allow only specific users to trigger workflow

**Residual Risk:** Low

---

### Risk 4: Concurrent Terraform Apply Operations

**Scenario:** Two workflows modify infrastructure simultaneously

**Likelihood:** Medium (without controls)  
**Impact:** Critical (state corruption)

**Mitigation:**
- ✅ GitHub workflow concurrency group
- ✅ S3 state locking (`use_lockfile = true`)
- ✅ Second workflow queued (not failed)

**Residual Risk:** Minimal

---

### Risk 5: IAM Permission Escalation

**Scenario:** Workflow uses AdministratorAccess, could modify IAM policies

**Likelihood:** High (current state)  
**Impact:** Critical (full AWS account compromise)

**Mitigation (Current):**
- ⚠️ AdministratorAccess temporary
- ✅ OIDC trust policy restricts repository
- ✅ GitHub Environment approval required

**Mitigation (Future):**
- ✅ Replace AdministratorAccess with least-privilege policies
- ✅ Separate read-only and write policies
- ✅ See: PHASE-7.4-IAM-PERMISSION-ANALYSIS.md

**Residual Risk:** Medium (until IAM policies replaced)

---

### Risk 6: Plan Artifact Tampering

**Scenario:** Attacker modifies plan artifact between plan and apply

**Likelihood:** Very Low  
**Impact:** High (unauthorized infrastructure changes)

**Mitigation:**
- ✅ Plan artifact stored in GitHub (authentication required)
- ✅ Artifact named with commit SHA (tamper-evident)
- ✅ Workflow checks out code at exact SHA
- ✅ GitHub audit log tracks all downloads

**Additional Recommendation:**
- Consider adding plan artifact checksum validation

**Residual Risk:** Very Low

---

### Risk 7: Workflow Failure During Apply

**Scenario:** terraform apply partially completes, then fails

**Likelihood:** Low  
**Impact:** Medium (infrastructure in inconsistent state)

**Mitigation:**
- ✅ Terraform state captures partial apply
- ✅ Next apply continues from last good state
- ✅ Manual intervention possible via local terraform
- ✅ S3 state versioning allows rollback

**Recovery Procedure:**
1. Review workflow logs to identify failure point
2. Download latest state from S3
3. Run terraform plan locally to assess state
4. Either:
   - Re-trigger workflow (if transient failure)
   - Fix issue manually and push fix
   - Rollback state to previous version if needed

**Residual Risk:** Low

---

### Risk 8: State Locking Deadlock

**Scenario:** Workflow crashes, leaving state locked

**Likelihood:** Very Low  
**Impact:** Medium (blocks future applies)

**Mitigation:**
- ✅ S3 lockfile expires automatically (no DynamoDB LockID persistence issue)
- ✅ Manual lock removal possible if needed

**Recovery Procedure:**
```bash
# Download and remove lock file from S3
aws s3 rm s3://cccp-amazon-terraform-state-463605761271/.terraform.lock.info

# Or via terraform
terraform force-unlock <LOCK_ID>
```

**Residual Risk:** Very Low

---

## Summary

### Design Highlights

✅ **Three distinct workflows** for PR validation, plan generation, and approved apply  
✅ **Never auto-apply** - manual trigger and approval required  
✅ **Coexists with existing application CI/CD** - no interference  
✅ **Reuses GitHub OIDC authentication** - no new IAM setup needed  
✅ **Security scanning** with tfsec catches misconfigurations  
✅ **Sensitive data protected** - Terraform masks, plan artifacts not public  
✅ **Concurrency controls** prevent simultaneous applies  
✅ **Audit trail** via GitHub Environments and Actions logs

### Implementation Checklist

**Before Implementation:**
- [ ] Review IAM permission analysis (PHASE-7.4-IAM-PERMISSION-ANALYSIS.md)
- [ ] Review implementation plan (PHASE-7.4-IMPLEMENTATION-PLAN.md)
- [ ] Approve workflow design
- [ ] Decide on gradual rollout vs full deployment

**GitHub Configuration:**
- [ ] Create GitHub Environment: `terraform-production`
- [ ] Configure required reviewers
- [ ] Set deployment branch to main only
- [ ] Configure branch protection rules

**Workflow Deployment:**
- [ ] Create .github/workflows/terraform-pr.yml
- [ ] Create .github/workflows/terraform-plan.yml
- [ ] Create .github/workflows/terraform-apply.yml

**Testing:**
- [ ] Test PR workflow with trivial change
- [ ] Test plan workflow on main branch
- [ ] Test apply workflow with approval gate
- [ ] Verify concurrency controls

**Documentation:**
- [ ] Update team runbook with new procedures
- [ ] Document approval workflow
- [ ] Document recovery procedures

**Future Enhancements:**
- [ ] Replace AdministratorAccess with least-privilege policies
- [ ] Add optional checkov scanning
- [ ] Add drift detection (scheduled terraform plan)
- [ ] Add automatic plan comment formatting

---

**Next Steps:** Review IAM Permission Analysis and Implementation Plan before proceeding with workflow creation.
