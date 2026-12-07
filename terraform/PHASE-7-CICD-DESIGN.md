# Phase 7.4: GitHub Actions Terraform CI/CD Pipeline Design

**Date:** December 7, 2026  
**Status:** 📋 DESIGN PHASE - AWAITING APPROVAL  
**Current State:** Application CI/CD exists, no Terraform automation  
**Target State:** Separate Terraform workflow with approval gates

---

## Table of Contents

1. [Current State Analysis](#current-state-analysis)
2. [Design Principles](#design-principles)
3. [Workflow Architecture](#workflow-architecture)
4. [IAM Permissions Design](#iam-permissions-design)
5. [GitHub Environments & Protection](#github-environments--protection)
6. [Workflow Files](#workflow-files)
7. [Security Considerations](#security-considerations)
8. [Testing Strategy](#testing-strategy)
9. [Operational Procedures](#operational-procedures)
10. [Risk Assessment](#risk-assessment)

---

## Current State Analysis

### Existing Application CI/CD

**File:** `.github/workflows/ci-cd.yml`

**Purpose:** Build, test, scan, and deploy application containers to ECS

**Key Features:**
- ✅ Runs on push to `main` branch
- ✅ Uses GitHub OIDC for AWS authentication (no long-lived credentials)
- ✅ Builds frontend + backend Docker images
- ✅ Security scanning (Gitleaks, Trivy)
- ✅ Pushes to ECR
- ✅ Deploys to ECS with `force-new-deployment`

**GitHub OIDC Configuration:**
```yaml
permissions:
  id-token: write
  contents: read

- name: Configure AWS credentials
  uses: aws-actions/configure-aws-credentials@v6.3.0
  with:
    role-to-assume: ${{ vars.AWS_ROLE_ARN }}  # CCCP-Amazon-GitHubActions-Role
    aws-region: ap-south-1
```

**Current IAM Role:**
- Name: `CCCP-Amazon-GitHubActions-Role`
- Permissions: `AdministratorAccess` (temporary - too broad)
- Trust Policy: GitHub OIDC with repository condition

**Status:** ✅ Working well - **DO NOT MODIFY**

---

### Terraform Infrastructure State

**Current Workflow:** Manual local execution

```
Developer Local Machine
   ├── terraform plan
   ├── terraform apply (with approval)
   └── Manual verification
```

**Gaps:**
- ❌ No automated validation on PRs
- ❌ No pre-apply plan review in CI
- ❌ No drift detection
- ❌ Manual approval process
- ❌ No audit trail

**Goal:** Automate while maintaining safety and control

---

## Design Principles

### 1. Separation of Concerns

```
┌──────────────────────────────────────────────────────┐
│          Application CI/CD Workflow                  │
│  (.github/workflows/ci-cd.yml)                       │
├──────────────────────────────────────────────────────┤
│  Purpose: Build & deploy application code            │
│  Trigger: Push to main                               │
│  Actions: Build → Test → Scan → Deploy to ECS       │
│  Status: ✅ DO NOT MODIFY                            │
└──────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────┐
│       Terraform Infrastructure Workflow              │
│  (.github/workflows/terraform.yml) NEW               │
├──────────────────────────────────────────────────────┤
│  Purpose: Manage infrastructure as code              │
│  Trigger: PR + Manual on main                        │
│  Actions: Validate → Plan → Approve → Apply          │
│  Status: 🆕 TO BE CREATED                            │
└──────────────────────────────────────────────────────┘
```

**Key Separation:**
- Application code changes do NOT trigger Terraform workflow
- Terraform changes do NOT trigger application deployment
- Each workflow has dedicated purpose and permissions

---

### 2. Safety First

**Golden Rules:**

1. **Never auto-apply** - Always require human approval
2. **Plan on PR** - Show changes before merging
3. **Verify before apply** - Clean plan required on main
4. **Audit everything** - GitHub environments track all approvals
5. **Fail safe** - Errors block progression, never force through

---

### 3. Least Privilege

**Current:** GitHub Actions role has `AdministratorAccess`  
**Future:** Separate policies for different operations

```
┌─────────────────────────────────────────────────┐
│  PR Plan (Read-Only Operations)                 │
├─────────────────────────────────────────────────┤
│  • Read Terraform state from S3                 │
│  • Read AWS resource configurations             │
│  • List/Describe AWS resources                  │
│  NO write permissions                           │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│  Main Apply (Infrastructure Changes)            │
├─────────────────────────────────────────────────┤
│  • Read/Write Terraform state                   │
│  • Create/Update/Delete infrastructure          │
│  • Full resource management                     │
│  Requires explicit approval                     │
└─────────────────────────────────────────────────┘
```

---

### 4. Reuse Existing Auth

**GitHub OIDC Already Configured:**
- ✅ OIDC provider exists: `token.actions.githubusercontent.com`
- ✅ Trust policy configured for repository
- ✅ No long-lived AWS credentials needed

**Terraform workflow will use same OIDC mechanism:**
```yaml
- uses: aws-actions/configure-aws-credentials@v6.3.0
  with:
    role-to-assume: ${{ vars.AWS_ROLE_ARN }}  # Reuse existing role
    aws-region: ap-south-1
```

---

## Workflow Architecture

### Overall Flow

```
┌──────────────────────────────────────────────────────────────┐
│                    Developer Workflow                        │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  1. Create Feature Branch                                    │
│     • git checkout -b terraform/add-new-resource             │
│     • Make infrastructure changes in /terraform              │
│     • git commit & git push                                  │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  2. Open Pull Request                                        │
│     ✅ Triggers: Terraform PR Workflow                       │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  3. Automated PR Checks (Read-Only)                          │
├──────────────────────────────────────────────────────────────┤
│  ✓ terraform fmt -check                                      │
│  ✓ terraform init                                            │
│  ✓ terraform validate                                        │
│  ✓ terraform plan                                            │
│  ✓ Post plan as PR comment                                  │
│  ✓ Security scan (tfsec/checkov - optional)                 │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  4. Code Review                                              │
│     • Review Terraform changes                               │
│     • Review plan output in PR comment                       │
│     • Request changes or approve                             │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  5. Merge to Main                                            │
│     ✅ Triggers: Terraform Plan on Main                      │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  6. Generate Official Plan on Main                           │
├──────────────────────────────────────────────────────────────┤
│  ✓ terraform init                                            │
│  ✓ terraform plan -out=tfplan                                │
│  ✓ Upload plan artifact                                      │
│  ⏸  Workflow PAUSES - Requires manual trigger                │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  7. Manual Apply Trigger (workflow_dispatch)                 │
│     • Authorized user manually triggers apply                │
│     • GitHub environment protection requires approval        │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  8. Terraform Apply (Protected Environment)                  │
├──────────────────────────────────────────────────────────────┤
│  ✓ Download plan artifact                                    │
│  ✓ terraform apply tfplan                                    │
│  ✓ Post results                                              │
│  ✓ Notify team                                               │
└──────────────────────────────────────────────────────────────┘
```

### Three Distinct Workflows

#### Workflow 1: PR Validation
**File:** `.github/workflows/terraform-pr.yml`  
**Trigger:** Pull request opened/synchronized/reopened  
**Permissions:** Read-only  
**Purpose:** Validate changes and show plan

#### Workflow 2: Plan on Main
**File:** `.github/workflows/terraform-plan.yml`  
**Trigger:** Push to main (paths: `terraform/**`)  
**Permissions:** Read-only  
**Purpose:** Generate official plan artifact

#### Workflow 3: Apply with Approval
**File:** `.github/workflows/terraform-apply.yml`  
**Trigger:** Manual (`workflow_dispatch`)  
**Permissions:** Read/Write  
**Purpose:** Execute approved infrastructure changes

---

## IAM Permissions Design

### Current IAM Role

```
Resource: aws_iam_role.github_actions
Name: CCCP-Amazon-GitHubActions-Role
ARN: arn:aws:iam::463605761271:role/CCCP-Amazon-GitHubActions-Role
Policy: AdministratorAccess (arn:aws:iam::aws:policy/AdministratorAccess)
Trust: GitHub OIDC (repo:Yogeshwar312205@195626097/CCCP_Amazon@1401499902:ref:refs/heads/main)
```

### Proposed Least-Privilege Policies

#### Policy 1: Terraform State Access

**Purpose:** Read/write Terraform state in S3

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "TerraformStateRead",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:ListBucket",
        "s3:GetBucketVersioning"
      ],
      "Resource": [
        "arn:aws:s3:::cccp-amazon-terraform-state-463605761271",
        "arn:aws:s3:::cccp-amazon-terraform-state-463605761271/*"
      ]
    },
    {
      "Sid": "TerraformStateWrite",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": [
        "arn:aws:s3:::cccp-amazon-terraform-state-463605761271/prod/terraform.tfstate",
        "arn:aws:s3:::cccp-amazon-terraform-state-463605761271/prod/.terraform.lock.info"
      ]
    },
    {
      "Sid": "TerraformStateLocking",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::cccp-amazon-terraform-state-463605761271/prod/.terraform.lock.info"
    }
  ]
}
```

**Resource:** `aws_iam_policy.github_actions_terraform_state`

---

#### Policy 2: Infrastructure Read (Plan Only)

**Purpose:** Read AWS resources for terraform plan

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "EC2ReadOnly",
      "Effect": "Allow",
      "Action": [
        "ec2:Describe*",
        "ec2:Get*",
        "ec2:List*"
      ],
      "Resource": "*"
    },
    {
      "Sid": "ECSReadOnly",
      "Effect": "Allow",
      "Action": [
        "ecs:Describe*",
        "ecs:List*"
      ],
      "Resource": "*"
    },
    {
      "Sid": "RDSReadOnly",
      "Effect": "Allow",
      "Action": [
        "rds:Describe*",
        "rds:List*"
      ],
      "Resource": "*"
    },
    {
      "Sid": "IAMReadOnly",
      "Effect": "Allow",
      "Action": [
        "iam:Get*",
        "iam:List*"
      ],
      "Resource": "*"
    },
    {
      "Sid": "ELBReadOnly",
      "Effect": "Allow",
      "Action": [
        "elasticloadbalancing:Describe*"
      ],
      "Resource": "*"
    },
    {
      "Sid": "ECRReadOnly",
      "Effect": "Allow",
      "Action": [
        "ecr:Describe*",
        "ecr:List*",
        "ecr:GetAuthorizationToken"
      ],
      "Resource": "*"
    },
    {
      "Sid": "LogsReadOnly",
      "Effect": "Allow",
      "Action": [
        "logs:Describe*",
        "logs:List*"
      ],
      "Resource": "*"
    }
  ]
}
```

**Resource:** `aws_iam_policy.github_actions_infrastructure_read`

---

#### Policy 3: Infrastructure Write (Apply)

**Purpose:** Create/update/delete infrastructure resources

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "VPCManagement",
      "Effect": "Allow",
      "Action": [
        "ec2:CreateVpc",
        "ec2:DeleteVpc",
        "ec2:ModifyVpcAttribute",
        "ec2:CreateSubnet",
        "ec2:DeleteSubnet",
        "ec2:CreateRouteTable",
        "ec2:DeleteRouteTable",
        "ec2:CreateRoute",
        "ec2:DeleteRoute",
        "ec2:AssociateRouteTable",
        "ec2:DisassociateRouteTable",
        "ec2:CreateInternetGateway",
        "ec2:DeleteInternetGateway",
        "ec2:AttachInternetGateway",
        "ec2:DetachInternetGateway",
        "ec2:CreateVpcEndpoint",
        "ec2:DeleteVpcEndpoint",
        "ec2:ModifyVpcEndpoint",
        "ec2:CreateSecurityGroup",
        "ec2:DeleteSecurityGroup",
        "ec2:AuthorizeSecurityGroupIngress",
        "ec2:RevokeSecurityGroupIngress",
        "ec2:AuthorizeSecurityGroupEgress",
        "ec2:RevokeSecurityGroupEgress",
        "ec2:CreateTags",
        "ec2:DeleteTags"
      ],
      "Resource": "*",
      "Condition": {
        "StringEquals": {
          "aws:RequestedRegion": "ap-south-1"
        }
      }
    },
    {
      "Sid": "ECSManagement",
      "Effect": "Allow",
      "Action": [
        "ecs:CreateCluster",
        "ecs:DeleteCluster",
        "ecs:UpdateCluster",
        "ecs:PutClusterCapacityProviders",
        "ecs:CreateService",
        "ecs:DeleteService",
        "ecs:UpdateService",
        "ecs:TagResource",
        "ecs:UntagResource"
      ],
      "Resource": "*"
    },
    {
      "Sid": "RDSManagement",
      "Effect": "Allow",
      "Action": [
        "rds:CreateDBInstance",
        "rds:DeleteDBInstance",
        "rds:ModifyDBInstance",
        "rds:CreateDBSubnetGroup",
        "rds:DeleteDBSubnetGroup",
        "rds:ModifyDBSubnetGroup",
        "rds:AddTagsToResource",
        "rds:RemoveTagsFromResource"
      ],
      "Resource": "*"
    },
    {
      "Sid": "IAMManagement",
      "Effect": "Allow",
      "Action": [
        "iam:CreateRole",
        "iam:DeleteRole",
        "iam:UpdateRole",
        "iam:AttachRolePolicy",
        "iam:DetachRolePolicy",
        "iam:PutRolePolicy",
        "iam:DeleteRolePolicy",
        "iam:CreateOpenIDConnectProvider",
        "iam:DeleteOpenIDConnectProvider",
        "iam:TagRole",
        "iam:UntagRole",
        "iam:TagOpenIDConnectProvider",
        "iam:UntagOpenIDConnectProvider"
      ],
      "Resource": [
        "arn:aws:iam::463605761271:role/CCCP-Amazon-*",
        "arn:aws:iam::463605761271:oidc-provider/token.actions.githubusercontent.com"
      ]
    },
    {
      "Sid": "IAMPassRole",
      "Effect": "Allow",
      "Action": "iam:PassRole",
      "Resource": "arn:aws:iam::463605761271:role/CCCP-Amazon-ECS-TaskExecutionRole"
    },
    {
      "Sid": "ELBManagement",
      "Effect": "Allow",
      "Action": [
        "elasticloadbalancing:*"
      ],
      "Resource": "*"
    },
    {
      "Sid": "ECRManagement",
      "Effect": "Allow",
      "Action": [
        "ecr:CreateRepository",
        "ecr:DeleteRepository",
        "ecr:PutLifecyclePolicy",
        "ecr:SetRepositoryPolicy",
        "ecr:TagResource",
        "ecr:UntagResource"
      ],
      "Resource": "arn:aws:ecr:ap-south-1:463605761271:repository/cccp-amazon-*"
    },
    {
      "Sid": "LogsManagement",
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:DeleteLogGroup",
        "logs:PutRetentionPolicy",
        "logs:TagResource",
        "logs:UntagResource"
      ],
      "Resource": "arn:aws:logs:ap-south-1:463605761271:log-group:/ecs/cccp-amazon-*"
    }
  ]
}
```

**Resource:** `aws_iam_policy.github_actions_infrastructure_write`

---

### Role Attachments

```hcl
# File: terraform/iam.tf (to be updated)

# CURRENT (temporary)
resource "aws_iam_role_policy_attachment" "github_actions_admin" {
  role       = aws_iam_role.github_actions.name
  policy_arn = data.aws_iam_policy.admin_access.arn
  
  lifecycle {
    prevent_destroy = true
  }
}

# NEW (replace above after CI/CD is working)
resource "aws_iam_role_policy_attachment" "github_actions_terraform_state" {
  role       = aws_iam_role.github_actions.name
  policy_arn = aws_iam_policy.github_actions_terraform_state.arn
}

resource "aws_iam_role_policy_attachment" "github_actions_infrastructure_read" {
  role       = aws_iam_role.github_actions.name
  policy_arn = aws_iam_policy.github_actions_infrastructure_read.arn
}

resource "aws_iam_role_policy_attachment" "github_actions_infrastructure_write" {
  role       = aws_iam_role.github_actions.name
  policy_arn = aws_iam_policy.github_actions_infrastructure_write.arn
}

# Keep application deployment permissions (existing CI/CD needs these)
resource "aws_iam_role_policy_attachment" "github_actions_ecr" {
  role       = aws_iam_role.github_actions.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryPowerUser"
}

resource "aws_iam_role_policy_attachment" "github_actions_ecs_deploy" {
  role       = aws_iam_role.github_actions.name
  policy_arn = aws_iam_policy.github_actions_ecs_deployment.arn
}
```

**Migration Plan:**
1. Create new least-privilege policies
2. Test Terraform workflow with AdministratorAccess (current)
3. Attach new policies alongside AdministratorAccess
4. Test again - verify everything works
5. Remove AdministratorAccess attachment
6. Monitor for permission issues

---

## GitHub Environments & Protection

### Environment: `terraform-production`

**Purpose:** Require manual approval for terraform apply

**Configuration:**

```yaml
# GitHub Repository Settings → Environments → New environment
Name: terraform-production

Protection Rules:
  ✅ Required reviewers: 1
     └── Add: @Yogeshwar312205@195626097 (or team)
  
  ✅ Wait timer: 0 minutes (optional: add 5 min cooldown)
  
  ✅ Deployment branches: main only
  
Environment Secrets: (none needed - uses OIDC)

Environment Variables:
  AWS_REGION: ap-south-1
  AWS_ACCOUNT_ID: "463605761271"
```

**How It Works:**

```
1. Developer triggers workflow_dispatch for terraform-apply
   ↓
2. GitHub pauses workflow at environment gate
   ↓
3. Notification sent to required reviewers
   ↓
4. Reviewer inspects plan artifact, checks changes
   ↓
5. Reviewer approves or rejects
   ↓
6. If approved: workflow continues with terraform apply
   If rejected: workflow stops
```

**Audit Trail:**
- GitHub logs all approvals with timestamp and approver identity
- Deployment history visible in Actions tab
- Environment deployment history shows who approved what

---

## Workflow Files

### Workflow 1: PR Validation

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
  id-token: write   # Required for OIDC
  contents: read    # Read repository code
  pull-requests: write  # Post comments on PR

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

---

### Workflow 2: Plan on Main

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

---

### Workflow 3: Apply with Approval

**File:** `.github/workflows/terraform-apply.yml`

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
    environment: terraform-production  # 🔒 Requires manual approval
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
            echo "Make sure the terraform-plan workflow completed successfully"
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
          echo "**Timestamp:** $(date -u +%Y-%m-%dT%H:%M:%SZ)" >> $GITHUB_STEP_SUMMARY

      - name: Notify on Failure
        if: failure()
        run: |
          echo "### ❌ Terraform Apply Failed" >> $GITHUB_STEP_SUMMARY
          echo "" >> $GITHUB_STEP_SUMMARY
          echo "Check the logs for details" >> $GITHUB_STEP_SUMMARY
          echo "The infrastructure may be in an inconsistent state" >> $GITHUB_STEP_SUMMARY
          echo "Review and potentially run terraform apply manually" >> $GITHUB_STEP_SUMMARY
```

---

## Security Considerations

### 1. No Hardcoded Credentials

✅ **Using GitHub OIDC**
- No AWS access keys in repository secrets
- No long-lived credentials
- Temporary credentials issued per workflow run
- Automatically rotated by AWS

### 2. State File Protection

✅ **Never Expose State**
- State file remains in S3 (never downloaded to Actions logs)
- Plan artifacts auto-expire after 5 days
- No state outputs in PR comments
- .gitignore prevents local state commits

### 3. Variable Protection

✅ **Sensitive Variables**
```hcl
# terraform/variables.tf
variable "db_password" {
  description = "RDS master password"
  type        = string
  sensitive   = true  # Masked in logs
}
```

✅ **GitHub Secrets** (if needed)
```yaml
# Use GitHub encrypted secrets for truly sensitive data
env:
  TF_VAR_db_password: ${{ secrets.DB_PASSWORD }}
```

**Current Setup:**
- Database password already set in AWS (not changed by Terraform)
- Password stored in `terraform.tfvars` (gitignored)
- No secrets needed in GitHub (OIDC handles auth)

### 4. Branch Protection

**Recommended GitHub Settings:**

```
Repository Settings → Branches → Branch protection rules

Branch: main
├── ✅ Require pull request reviews before merging
├── ✅ Require status checks to pass (terraform-pr-checks)
├── ✅ Require branches to be up to date before merging
├── ✅ Require conversation resolution before merging
├── ⬜ Require signed commits (nice-to-have)
└── ✅ Include administrators (apply rules to admins too)
```

### 5. Workflow Security

**Security Best Practices:**

```yaml
# ✅ Explicit permissions (not default)
permissions:
  id-token: write
  contents: read
  pull-requests: write

# ✅ Pin action versions (not @main)
uses: actions/checkout@v4  # Not @main

# ✅ Validate inputs
- name: Validate Plan SHA
  run: |
    if [[ ! "${{ inputs.plan_sha }}" =~ ^[a-f0-9]{40}$ ]]; then
      exit 1
    fi

# ✅ Use continue-on-error carefully
continue-on-error: true  # Only for non-critical checks
```

---

## Testing Strategy

### Pre-Production Testing

**Phase 1: Workflow Syntax Validation**
```bash
# Local validation with act (optional)
act -l  # List workflows
act pull_request -n  # Dry-run PR workflow
```

**Phase 2: Sandbox Testing**
1. Create test branch with dummy Terraform change
2. Open PR → verify terraform-pr.yml runs
3. Check PR comment shows plan output
4. Merge PR → verify terraform-plan.yml runs
5. Manual trigger terraform-apply.yml → verify approval gate works

**Phase 3: Real Change Testing**
1. Make non-critical change (e.g., add tag)
2. Follow full workflow
3. Verify apply works correctly
4. Verify state is updated in S3

### Post-Deployment Monitoring

**Week 1-2:**
- Monitor all Terraform workflow runs
- Check for IAM permission errors
- Verify state locking works under concurrent access
- Gather team feedback on approval process

**Month 1:**
- Review deployment frequency
- Analyze workflow run times
- Optimize artifact retention
- Consider additional automation

---

## Operational Procedures

### Standard Deployment Workflow

**Step 1: Create Feature Branch**
```bash
git checkout main
git pull origin main
git checkout -b terraform/add-cloudfront
```

**Step 2: Make Terraform Changes**
```bash
cd terraform
# Edit files
terraform fmt -recursive
terraform validate
terraform plan  # Local verification
```

**Step 3: Commit and Push**
```bash
git add terraform/
git commit -m "feat(terraform): add CloudFront distribution"
git push origin terraform/add-cloudfront
```

**Step 4: Open Pull Request**
- GitHub automatically runs `terraform-pr.yml`
- Review plan output in PR comment
- Address any validation failures
- Request code review

**Step 5: Review and Merge**
- Wait for approvals
- Merge PR to main
- GitHub automatically runs `terraform-plan.yml`
- Plan artifact is generated

**Step 6: Apply Changes**
- Navigate to Actions → Terraform Apply
- Click "Run workflow"
- Enter commit SHA from terraform-plan run
- Click "Run workflow"
- Wait for approval notification
- Review plan in job logs
- Approve deployment
- Monitor apply progress

### Emergency Procedures

**Scenario: Critical Infrastructure Issue**

```bash
# Option 1: Use local Terraform (fastest)
cd terraform
terraform plan
terraform apply

# Option 2: Use CI/CD with expedited approval
# 1. Create emergency fix branch
# 2. Push changes
# 3. Merge PR (skip lengthy review if urgent)
# 4. Trigger apply immediately
# 5. Document incident after resolution
```

**Scenario: Failed Apply in CI/CD**

```bash
# 1. Check workflow logs for error
# 2. Download state file from S3 (if needed)
aws s3 cp s3://cccp-amazon-terraform-state-463605761271/prod/terraform.tfstate .

# 3. Run locally to fix
terraform init
terraform plan  # Verify what failed
# Fix issue
terraform apply

# 4. CI/CD will sync on next run
```

---

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| **Workflow syntax errors** | MEDIUM | LOW | Pre-flight validation, gradual rollout |
| **IAM permission issues** | MEDIUM | MEDIUM | Keep AdminAccess temporarily, test thoroughly |
| **State locking conflicts** | LOW | MEDIUM | S3 native locking, timeout handling |
| **Accidental auto-apply** | VERY LOW | CRITICAL | Environment protection, no auto-trigger |
| **Approval bypass** | VERY LOW | HIGH | GitHub environment enforcement, audit logs |
| **Plan/apply mismatch** | LOW | MEDIUM | SHA validation, artifact expiry, verify before apply |
| **Secrets exposure in logs** | LOW | HIGH | Sensitive variables, no state in comments |

**Overall Risk:** 🟡 MEDIUM (acceptable with proper testing and monitoring)

---

## Success Criteria

### Must-Have

- ✅ PR validation workflow runs successfully
- ✅ Plan workflow generates artifact on main push
- ✅ Apply workflow requires manual approval
- ✅ GitHub environment protection works
- ✅ OIDC authentication works for Terraform operations
- ✅ State locking prevents concurrent applies
- ✅ No sensitive data exposed in logs/comments
- ✅ Application CI/CD unaffected and still works

### Should-Have

- ✅ Least-privilege IAM policies implemented
- ✅ Branch protection rules enforced
- ✅ PR comments show clean plan output
- ✅ Audit trail visible in GitHub Actions history
- ✅ Documentation updated for team

### Nice-to-Have

- ⬜ Slack/email notifications on apply
- ⬜ Cost estimation in PR comments (Infracost)
- ⬜ Security scanning (tfsec/checkov)
- ⬜ Automated drift detection schedule

---

## Implementation Order

1. ✅ **Phase 7.1-7.2:** Design review (this document)
2. ⬜ **Phase 7.3:** Execute S3 backend migration
3. ⬜ **Phase 7.4.1:** Create GitHub environment (terraform-production)
4. ⬜ **Phase 7.4.2:** Add terraform-pr.yml workflow
5. ⬜ **Phase 7.4.3:** Test with dummy PR
6. ⬜ **Phase 7.4.4:** Add terraform-plan.yml workflow
7. ⬜ **Phase 7.4.5:** Add terraform-apply.yml workflow
8. ⬜ **Phase 7.4.6:** Test full workflow end-to-end
9. ⬜ **Phase 7.4.7:** Create least-privilege IAM policies
10. ⬜ **Phase 7.4.8:** Migrate from AdminAccess to scoped policies
11. ⬜ **Phase 7.4.9:** Monitor for 1-2 weeks
12. ⬜ **Phase 7.4.10:** Team training and documentation

---

## Approval Required

🛑 **DO NOT PROCEED WITHOUT EXPLICIT APPROVAL**

**Approver:** Project Owner  
**Date:** Pending  
**Status:** 📋 AWAITING APPROVAL

**To Approve:**
Reply with: "Approved - Proceed with Phase 7.4 CI/CD implementation"

---

**Document Version:** 1.0  
**Last Updated:** December 7, 2026  
**Next Review:** After CI/CD implementation
