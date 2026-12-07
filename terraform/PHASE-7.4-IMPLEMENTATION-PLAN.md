# Phase 7.4: Terraform CI/CD Implementation Plan

**Date:** December 7, 2026  
**Status:** 📋 READY FOR IMPLEMENTATION - AWAITING APPROVAL  
**Prerequisites:** Phase 7.3 (S3 Remote State) ✅ Complete

---

## Table of Contents

1. [Implementation Overview](#implementation-overview)
2. [Prerequisites Checklist](#prerequisites-checklist)
3. [Implementation Steps](#implementation-steps)
4. [Testing & Validation](#testing--validation)
5. [Rollback Procedures](#rollback-procedures)
6. [Post-Implementation](#post-implementation)

---

## Implementation Overview

### Objectives

Deploy three GitHub Actions workflows for Terraform infrastructure management:

1. **terraform-pr.yml** - Validate and plan on pull requests
2. **terraform-plan.yml** - Generate plan artifacts on main branch
3. **terraform-apply.yml** - Apply infrastructure changes with approval

### Key Principles

- ✅ **Never auto-apply** - Manual approval always required
- ✅ **Coexist with application CI/CD** - No interference with existing workflows
- ✅ **Use existing authentication** - Reuse GitHub OIDC and IAM role
- ✅ **Security first** - Scan for misconfigurations before merge
- ✅ **Full audit trail** - All actions logged in GitHub

### Timeline

| Phase | Duration | Description |
|-------|----------|-------------|
| **Phase 1: GitHub Configuration** | 1 hour | Create environment, configure protection rules |
| **Phase 2: Workflow Deployment** | 1 hour | Create workflow files, commit to repository |
| **Phase 3: Testing** | 1-2 days | Test all three workflows with real changes |
| **Phase 4: Documentation** | 1 hour | Update team runbooks |
| **Total** | 2-3 days | Including testing period |

---

## Prerequisites Checklist

### Infrastructure Prerequisites

- [x] **S3 remote backend operational**
  - Bucket: `cccp-amazon-terraform-state-463605761271`
  - State locking: S3 native (`use_lockfile = true`)
  - State file: `terraform.tfstate`
  - Status: ✅ Verified in Phase 7.3

- [x] **Terraform configuration clean**
  - `terraform plan` shows: "No changes"
  - All 39 resources managed
  - No drift detected
  - Status: ✅ Verified

- [x] **GitHub OIDC configured**
  - IAM role: `CCCP-Amazon-GitHubActions-Role`
  - OIDC provider: `token.actions.githubusercontent.com`
  - Trust policy: Repository-scoped
  - Status: ✅ Verified

- [x] **GitHub repository variable set**
  - Variable: `AWS_ROLE_ARN`
  - Value: `arn:aws:iam::463605761271:role/CCCP-Amazon-GitHubActions-Role`
  - Scope: Repository-wide
  - Status: ✅ Already configured for application CI/CD

### GitHub Prerequisites

- [ ] **GitHub account with admin access**
  - Required to create environments
  - Required to configure branch protection

- [ ] **Repository permissions**
  - Required: Create workflows
  - Required: Configure environments
  - Required: Manage branch protection rules

### Team Prerequisites

- [ ] **Team reviewed design documents**
  - PHASE-7.4-CICD-DESIGN.md
  - PHASE-7.4-IAM-PERMISSION-ANALYSIS.md

- [ ] **Team understands new workflow**
  - How to create infrastructure changes
  - How to review plans in PRs
  - How to approve and apply changes

---

## Implementation Steps

### Phase 1: GitHub Configuration

#### Step 1.1: Create GitHub Environment

**Purpose:** Enable manual approval gate for terraform apply

**Actions:**

1. Navigate to: `Repository Settings → Environments`
2. Click: `New environment`
3. Name: `terraform-production`
4. Configure protection rules:

```yaml
Environment Protection Rules:
  
  ✅ Required reviewers: 1 or more
     Reviewers: @Yogeshwar312205@195626097
     
  ✅ Wait timer: 0 minutes
     (Optional: Set to 5 for cooldown period)
     
  ✅ Deployment branches and tags: Selected branches
     Allowed branches: main
```

5. Add environment variables (optional):

```yaml
Environment Variables:
  AWS_REGION: ap-south-1
  AWS_ACCOUNT_ID: "463605761271"
```

6. Click: `Save protection rules`

**Verification:**
```bash
# Environment should appear in Settings → Environments
# Protection rules should be visible
```

**Expected Result:** Environment `terraform-production` created with 1 required reviewer

---

#### Step 1.2: Configure Branch Protection (Optional but Recommended)

**Purpose:** Require PR checks to pass before merging

**Actions:**

1. Navigate to: `Repository Settings → Branches`
2. Click: `Add branch protection rule`
3. Branch name pattern: `main`
4. Configure rules:

```yaml
Branch Protection Rules:

✅ Require a pull request before merging
   ✅ Require approvals: 1
   ✅ Dismiss stale pull request approvals when new commits are pushed
   
✅ Require status checks to pass before merging
   ✅ Require branches to be up to date before merging
   Status checks (will auto-populate after first run):
      - terraform-pr-checks
      - terraform-security-scan (optional)
   
✅ Require conversation resolution before merging

⬜ Require signed commits (nice-to-have)

✅ Include administrators (apply rules to all)
```

5. Click: `Create` or `Save changes`

**Verification:**
```bash
# Navigate to main branch on GitHub
# Should see branch protection badge
```

**Expected Result:** Main branch protected, requires PR review and passing checks

---

### Phase 2: Workflow Deployment

#### Step 2.1: Create Workflow File - PR Validation

**File:** `.github/workflows/terraform-pr.yml`

**Action:** Create file with the following content:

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

  terraform-security-scan:
    name: Terraform Security Scan
    runs-on: ubuntu-24.04
    defaults:
      run:
        working-directory: terraform

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Run tfsec security scan
        uses: aquasecurity/tfsec-action@v1.0.3
        with:
          working_directory: terraform
          soft_fail: true
          format: sarif
          additional_args: --minimum-severity MEDIUM

      - name: Upload tfsec results to GitHub Security
        uses: github/codeql-action/upload-sarif@v3
        if: always()
        with:
          sarif_file: tfsec.sarif

      - name: Security Scan Complete
        run: echo "✅ Security scan completed"
```

**Commands:**
```bash
# Create workflow file
mkdir -p .github/workflows
# Copy content above to .github/workflows/terraform-pr.yml

# Commit
git add .github/workflows/terraform-pr.yml
git commit -m "feat: Add Terraform PR validation workflow"
```

---

#### Step 2.2: Create Workflow File - Plan on Main

**File:** `.github/workflows/terraform-plan.yml`

**Action:** Create file with the following content:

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

      - name: Create Human-Readable Plan
        run: terraform show tfplan > plan.txt

      - name: Upload Plan Artifact
        uses: actions/upload-artifact@v4
        with:
          name: tfplan-${{ github.sha }}
          path: |
            terraform/tfplan
            terraform/plan.txt
          retention-days: 5

      - name: Plan Summary
        run: |
          echo "✅ Terraform plan generated successfully"
          echo "📦 Plan artifact: tfplan-${{ github.sha }}"
          echo "🚀 To apply this plan, manually trigger the terraform-apply workflow"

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

**Commands:**
```bash
# Copy content above to .github/workflows/terraform-plan.yml

# Commit
git add .github/workflows/terraform-plan.yml
git commit -m "feat: Add Terraform plan workflow for main branch"
```

---

#### Step 2.3: Create Workflow File - Apply with Approval

**File:** `.github/workflows/terraform-apply.yml`

**Action:** Create file with the following content:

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

concurrency:
  group: terraform-apply
  cancel-in-progress: false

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

**Commands:**
```bash
# Copy content above to .github/workflows/terraform-apply.yml

# Commit
git add .github/workflows/terraform-apply.yml
git commit -m "feat: Add Terraform apply workflow with approval gate"
```

---

#### Step 2.4: Push Workflow Files

**Commands:**
```bash
# Push all three workflows
git push origin main

# Or if working in feature branch:
git checkout -b feature/terraform-cicd
git add .github/workflows/terraform-*.yml
git commit -m "feat: Add Terraform CI/CD workflows"
git push origin feature/terraform-cicd

# Then create PR and merge after review
```

**Expected Result:**
- Three workflow files in `.github/workflows/`
- Workflows visible in `Actions` tab
- Ready for testing

---

### Phase 3: Testing & Validation

#### Test 1: PR Validation Workflow

**Objective:** Verify terraform-pr.yml triggers and validates changes

**Steps:**

1. Create test branch:
```bash
git checkout -b test/terraform-workflow
```

2. Make trivial terraform change:
```bash
cd terraform
echo "" >> README.md
git add README.md
git commit -m "test: Trigger terraform PR workflow"
```

3. Push and open PR:
```bash
git push origin test/terraform-workflow
# Open PR on GitHub: main ← test/terraform-workflow
```

4. Observe workflow execution:
   - Go to `Actions` tab
   - Find `Terraform PR Validation` workflow
   - Verify all steps complete successfully

5. Check PR comment:
   - PR should have automated comment with:
     - Format check result
     - Validation result
     - Plan output

6. Check PR status checks:
   - PR should show status check: `terraform-pr-checks`
   - Status should be: ✅ Success

**Success Criteria:**
- ✅ Workflow triggered automatically
- ✅ All steps completed successfully
- ✅ PR comment posted with plan
- ✅ Status check passed
- ✅ Security scan completed

**Expected Duration:** 2-3 minutes

---

#### Test 2: Plan on Main Workflow

**Objective:** Verify terraform-plan.yml generates plan artifact

**Steps:**

1. Merge test PR:
```bash
# Approve and merge PR on GitHub
```

2. Observe workflow execution:
   - Go to `Actions` tab
   - Find `Terraform Plan on Main` workflow
   - Verify workflow runs automatically after merge

3. Check plan artifact:
   - Workflow should complete successfully
   - Artifact `tfplan-<SHA>` should be uploaded
   - Workflow summary should show plan SHA

4. Download and inspect artifact:
   - Click on workflow run
   - Download `tfplan-<SHA>` artifact
   - Extract and review `plan.txt`

**Success Criteria:**
- ✅ Workflow triggered automatically on merge
- ✅ Terraform init succeeded
- ✅ Terraform plan succeeded
- ✅ Plan artifact uploaded
- ✅ Plan SHA visible in summary
- ✅ Artifact downloadable

**Expected Duration:** 2-3 minutes

**Note Plan SHA:** Copy the SHA for next test

---

#### Test 3: Apply with Approval Workflow

**Objective:** Verify terraform-apply.yml requires approval and applies changes

**Steps:**

1. Navigate to Actions tab:
   - Click: `Terraform Apply` workflow
   - Click: `Run workflow` dropdown

2. Trigger workflow:
   - Branch: `main`
   - Plan SHA: `<SHA from Test 2>`
   - Click: `Run workflow`

3. Observe environment approval gate:
   - Workflow should start
   - Workflow should pause at: "Waiting for approval"
   - Notification should be sent to required reviewers

4. Review plan artifact:
   - Download plan artifact from Test 2
   - Review changes in `plan.txt`
   - Verify changes are expected

5. Approve deployment:
   - Click: `Review deployments` button
   - Select: `terraform-production`
   - Add comment (optional): "Approved for testing"
   - Click: `Approve and deploy`

6. Observe workflow completion:
   - Workflow should resume
   - Terraform apply should execute
   - Workflow should complete successfully

7. Verify infrastructure:
```bash
cd terraform
terraform plan
# Should show: "No changes" (or expected changes from test)
```

**Success Criteria:**
- ✅ Workflow triggered manually
- ✅ Approval gate activated
- ✅ Reviewer notified
- ✅ Approval required to proceed
- ✅ Terraform apply succeeded
- ✅ Infrastructure matches expected state

**Expected Duration:** 5-10 minutes (including approval time)

---

#### Test 4: Application CI/CD Coexistence

**Objective:** Verify existing application workflow still works

**Steps:**

1. Push application code change:
```bash
# Make trivial change to application code
echo "" >> client/README.md
git add client/README.md
git commit -m "test: Verify application CI/CD works"
git push origin main
```

2. Observe workflow execution:
   - Go to `Actions` tab
   - Find `CCCP Amazon CI/CD` workflow (existing)
   - Verify workflow runs automatically

3. Verify terraform workflows DO NOT trigger:
   - `Terraform Plan on Main` should NOT run
   - Only application CI/CD should run

4. Verify application deployment:
   - Workflow should complete successfully
   - Images pushed to ECR
   - ECS services updated

**Success Criteria:**
- ✅ Application CI/CD triggered
- ✅ Terraform workflows NOT triggered
- ✅ No interference between workflows
- ✅ Application deployed successfully

**Expected Duration:** 10-15 minutes

---

#### Test 5: Concurrency Control

**Objective:** Verify only one terraform apply runs at a time

**Steps:**

1. Trigger first apply:
   - Actions → Terraform Apply → Run workflow
   - Enter plan SHA
   - Approve immediately

2. While first apply is running, trigger second apply:
   - Actions → Terraform Apply → Run workflow
   - Enter same or different plan SHA
   - Approve immediately

3. Observe behavior:
   - First workflow should run
   - Second workflow should queue
   - GitHub UI should show: "Waiting for in-progress run"

4. Wait for first workflow to complete:
   - Second workflow should start automatically
   - Should not require new approval

**Success Criteria:**
- ✅ Only one apply runs at a time
- ✅ Second apply queued (not failed)
- ✅ Second apply starts after first completes
- ✅ State locking prevents conflicts

**Expected Duration:** 10-15 minutes

---

### Phase 4: Rollback Procedures

#### Scenario 1: Workflow Failure During Apply

**Symptoms:**
- Terraform apply fails mid-execution
- Infrastructure in inconsistent state

**Recovery Steps:**

1. Check workflow logs:
```bash
# Navigate to failed workflow run
# Review error messages
# Identify failing resource
```

2. Assess state:
```bash
cd terraform

# Download latest state from S3
terraform state pull > current-state.json

# Review state
terraform plan
```

3. Options:

**Option A: Re-run apply**
```bash
# If transient failure (network, API rate limit)
# Trigger terraform-apply workflow again with same SHA
# Terraform will continue from last good state
```

**Option B: Manual fix**
```bash
# If configuration error
git checkout -b fix/terraform-apply-failure
# Fix issue in terraform code
git commit -m "fix: Address apply failure"
git push origin fix/terraform-apply-failure
# Create PR, merge, generate new plan, apply
```

**Option C: State rollback (last resort)**
```bash
# If severe corruption
# Download previous state version from S3
aws s3api list-object-versions \
  --bucket cccp-amazon-terraform-state-463605761271 \
  --prefix terraform.tfstate

# Restore specific version
aws s3api get-object \
  --bucket cccp-amazon-terraform-state-463605761271 \
  --key terraform.tfstate \
  --version-id <VERSION_ID> \
  terraform.tfstate.restored

# Manual review and recovery
```

---

#### Scenario 2: Stuck State Lock

**Symptoms:**
- Terraform plan/apply fails with: "Error acquiring state lock"
- Lock file exists but no active operation

**Recovery Steps:**

1. Verify no workflows running:
```bash
# Check GitHub Actions tab
# Ensure no terraform workflows are running
```

2. Remove lock file:
```bash
# Option A: Via AWS CLI
aws s3 rm s3://cccp-amazon-terraform-state-463605761271/.terraform.lock.info

# Option B: Via Terraform (if lock ID known)
cd terraform
terraform force-unlock <LOCK_ID>
```

3. Retry operation:
```bash
terraform plan
# Should succeed without lock error
```

---

#### Scenario 3: Disable Workflows (Emergency)

**Symptoms:**
- Workflows causing issues
- Need immediate stop

**Recovery Steps:**

1. Disable workflows:
   - Go to: `Repository Settings → Actions → General`
   - Select: `Disable workflows`
   - Click: `Save`

2. Or disable specific workflow:
   - Go to: `Actions` tab
   - Click on specific workflow
   - Click: `...` menu
   - Select: `Disable workflow`

3. Fix issues locally:
```bash
cd terraform
# Manual terraform operations
terraform plan
terraform apply
```

4. Re-enable workflows:
   - Reverse steps above
   - Test thoroughly before production use

---

### Phase 5: Post-Implementation

#### Update Documentation

**Team Runbook Updates:**

1. Add section: "Terraform Infrastructure Changes"
```markdown
## Making Terraform Infrastructure Changes

### Process:
1. Create feature branch: `git checkout -b terraform/feature-name`
2. Make changes in `terraform/` directory
3. Commit and push: `git push origin terraform/feature-name`
4. Open PR - automated checks will run
5. Review plan output in PR comment
6. Address any security scan findings
7. Get PR approved by team member
8. Merge PR to main
9. Navigate to Actions → Terraform Plan on Main
10. Note the plan SHA from workflow summary
11. Navigate to Actions → Terraform Apply
12. Click "Run workflow"
13. Enter plan SHA
14. Approve deployment when prompted
15. Verify infrastructure changes

### Emergency Procedures:
- If workflow fails: See PHASE-7.4-IMPLEMENTATION-PLAN.md § Rollback
- If state locked: Contact DevOps team
- If urgent: Disable workflows, apply locally
```

2. Add section: "Terraform Approval Guidelines"
```markdown
## Approving Terraform Changes

### Before Approval:
1. Download plan artifact from terraform-plan workflow
2. Review `plan.txt` for all changes
3. Verify changes match PR description
4. Check for unexpected deletions or modifications
5. Verify no sensitive data exposed

### Red Flags (Reject):
- Unexpected resource deletions
- Broad security group rules (0.0.0.0/0 ingress)
- IAM policy changes without justification
- Changes to production database
- Plan shows "destroy" without explanation

### Approval Process:
1. Click "Review deployments" in workflow
2. Select "terraform-production"
3. Add comment explaining approval reasoning
4. Click "Approve and deploy"
```

---

#### Team Training

**Topics to Cover:**

1. **New Workflow Overview** (30 minutes)
   - Three workflows and their purposes
   - When each workflow triggers
   - Manual approval process

2. **Making Infrastructure Changes** (30 minutes)
   - Create branch, make changes, open PR
   - Review plan in PR comment
   - Merge and apply process

3. **Reviewing Plans** (30 minutes)
   - How to download plan artifacts
   - What to look for in plans
   - Security considerations

4. **Approval Best Practices** (15 minutes)
   - When to approve
   - When to reject
   - Emergency procedures

5. **Troubleshooting** (15 minutes)
   - Common errors
   - Rollback procedures
   - Who to contact

---

#### Monitoring Setup

**GitHub Notifications:**

1. Enable workflow notifications:
   - Settings → Notifications
   - Enable: "Actions workflow runs"
   - Enable: "Deployment review requests"

2. Set up Slack/Teams integration (if available):
```yaml
# Add to workflows for critical events
- name: Notify on failure
  if: failure()
  uses: slack-notify/action@v1
  with:
    webhook-url: ${{ secrets.SLACK_WEBHOOK }}
    message: "Terraform apply failed!"
```

**CloudTrail Monitoring:**

1. Enable CloudTrail logging (should already be enabled)

2. Create EventBridge rule for critical IAM changes:
```json
{
  "source": ["aws.iam"],
  "detail-type": ["AWS API Call via CloudTrail"],
  "detail": {
    "eventSource": ["iam.amazonaws.com"],
    "eventName": ["AttachUserPolicy", "CreateAccessKey"]
  }
}
```

---

#### Success Metrics

**Track These Metrics:**

| Metric | Target | Tracking Method |
|--------|--------|-----------------|
| **PR Validation Success Rate** | >95% | GitHub Actions dashboard |
| **Average Plan Review Time** | <24 hours | Manual tracking |
| **Average Approval Time** | <1 hour | GitHub deployment history |
| **Apply Success Rate** | >98% | GitHub Actions dashboard |
| **Security Scan Findings** | <5 per month | GitHub Security tab |

**Monthly Review:**
- Review all terraform changes
- Identify common issues
- Update workflows if needed
- Adjust policies based on experience

---

## Summary

### Implementation Checklist

**Phase 1: GitHub Configuration**
- [ ] Create GitHub Environment: `terraform-production`
- [ ] Configure required reviewers
- [ ] Set deployment branch to main only
- [ ] (Optional) Configure branch protection rules

**Phase 2: Workflow Deployment**
- [ ] Create `.github/workflows/terraform-pr.yml`
- [ ] Create `.github/workflows/terraform-plan.yml`
- [ ] Create `.github/workflows/terraform-apply.yml`
- [ ] Commit and push workflow files

**Phase 3: Testing**
- [ ] Test: PR validation workflow
- [ ] Test: Plan generation on main
- [ ] Test: Apply with approval
- [ ] Test: Application CI/CD coexistence
- [ ] Test: Concurrency control

**Phase 4: Documentation**
- [ ] Update team runbook
- [ ] Document approval guidelines
- [ ] Document troubleshooting procedures

**Phase 5: Training**
- [ ] Conduct team training session
- [ ] Review with all team members
- [ ] Practice approval process

### Next Steps

1. **Review all three design documents:**
   - PHASE-7.4-CICD-DESIGN.md
   - PHASE-7.4-IAM-PERMISSION-ANALYSIS.md
   - PHASE-7.4-IMPLEMENTATION-PLAN.md (this document)

2. **Approve implementation** (or request changes)

3. **Schedule implementation:**
   - Recommend: During low-activity period
   - Allocate: 2-3 days including testing
   - Ensure: Team availability for testing

4. **Execute Phase 1-5** as outlined above

5. **Monitor for 1-2 weeks:**
   - Ensure workflows stable
   - Address any issues
   - Gather team feedback

6. **(Future) Replace AdministratorAccess:**
   - After workflows validated
   - Follow IAM Permission Analysis migration plan
   - Estimated 2-3 weeks additional timeline

---

**Status:** 📋 Ready for approval and implementation

**Estimated Effort:** 2-3 days (including testing period)

**Risk Level:** 🟢 Low (non-destructive, can be rolled back)

**Team Impact:** Medium (new process to learn)

**Business Value:** High (automated validation, improved security, full audit trail)
