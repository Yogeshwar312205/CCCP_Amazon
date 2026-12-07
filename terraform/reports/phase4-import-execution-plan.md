# Phase 4: Import Execution Plan
## Safe Resource-by-Resource Import Strategy

**Date:** December 7, 2026  
**Phase:** 4 of 10  
**Purpose:** Detailed plan for Phase 5 import execution

---

## Import Strategy Overview

### Approach: Incremental Import with Validation

**Method:** Import resources in dependency order, one resource at a time, with validation after each import.

**Safety Principle:** Each import is followed by immediate `terraform plan` to verify no unexpected changes.

**Rollback Capability:** State backup before every import step.

---

## Import vs. Infrastructure Changes

### Critical Understanding

**Import Operation:**
- Adds existing AWS resource to Terraform state
- **Does NOT modify the AWS resource**
- **Does NOT create/update/delete AWS infrastructure**
- Only changes: Terraform's knowledge of the resource

**What Import Does:**
```
AWS Resource (exists) → Terraform State (now tracks it)
```

**What Import Does NOT Do:**
```
AWS Resource → Modified ❌
AWS Resource → Deleted ❌
AWS Resource → Created ❌
```

### Import Safety

✅ **Imports are read-only operations from AWS perspective**
- No AWS API modification calls
- No downtime
- No service interruption
- No resource replacement

⚠️ **Post-Import Apply Could Modify Resources**
- After import, `terraform apply` could make changes
- We will verify with `terraform plan` after each import
- Will NOT apply until all imports validated

---

## Pre-Import Preparation Checklist

### 1. Backup Current State

```powershell
# Create backup directory
New-Item -ItemType Directory -Force -Path "terraform\backups"

# Backup any existing state (if present)
if (Test-Path "terraform\terraform.tfstate") {
    Copy-Item "terraform\terraform.tfstate" `
      "terraform\backups\terraform.tfstate.pre-import-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
}
```

### 2. Verify AWS Authentication

```powershell
aws sts get-caller-identity
# Expected: Account 463605761271, User yogeshwar-devops
```

### 3. Verify Terraform Initialization

```powershell
cd terraform
terraform init
terraform validate
# Expected: Success! The configuration is valid.
```

### 4. Set Database Password (if needed)

```powershell
# Option 1: Environment variable
$env:TF_VAR_db_password = "your-actual-password"

# Option 2: Update terraform.tfvars
# (Edit file and replace placeholder)
```

**Note:** Password protected by `ignore_changes` - safe to use placeholder

### 5. Create Import Log

```powershell
# Start import log
"Import Log - $(Get-Date)" | Out-File "terraform\import-log.txt"
```

---

## Import Execution Order

### Phase-Based Import (6 Phases)

**Total Resources:** 39 (38 original + 1 route added)

**Estimated Time:** 60-90 minutes

**Phases:**
1. Network Foundation (7 resources) - 10 minutes
2. Network Routes & Security (13 resources) - 15 minutes
3. Container Registry (2 resources) - 5 minutes
4. Load Balancer (6 resources) - 10 minutes
5. IAM (5 resources) - 10 minutes
6. Compute & Data (6 resources) - 15 minutes

---

## PHASE 1: Network Foundation (7 Resources)

### Order and Dependencies

```
1. VPC
   ↓
2-5. Subnets (depends on VPC)
   ↓
6. Internet Gateway (depends on VPC)
   ↓
7. VPC Endpoint (depends on VPC)
```

### Import Commands

#### 1.1 VPC

```powershell
terraform import aws_vpc.main vpc-0917e9782a133e9df
terraform plan | Tee-Object -FilePath "phase1-01-vpc-plan.txt"
# Expected: No changes after import
```

**Verification:**
- State file created: `terraform.tfstate`
- Plan shows: 0 to change (only tags to add on future resources)

---

#### 1.2 Public Subnet 1

```powershell
terraform import aws_subnet.public_1 subnet-0edf212ff0ecede80
terraform plan | Tee-Object -FilePath "phase1-02-subnet-public1-plan.txt"
```

---

#### 1.3 Public Subnet 2

```powershell
terraform import aws_subnet.public_2 subnet-01bbd4a84d9636351
terraform plan | Tee-Object -FilePath "phase1-03-subnet-public2-plan.txt"
```

---

#### 1.4 Private Subnet 1

```powershell
terraform import aws_subnet.private_1 subnet-038a7dc18476ef1f3
terraform plan | Tee-Object -FilePath "phase1-04-subnet-private1-plan.txt"
```

---

#### 1.5 Private Subnet 2

```powershell
terraform import aws_subnet.private_2 subnet-01d11e8635473215c
terraform plan | Tee-Object -FilePath "phase1-05-subnet-private2-plan.txt"
```

---

#### 1.6 Internet Gateway

```powershell
terraform import aws_internet_gateway.main igw-0a6d08b9ad1bf91a1
terraform plan | Tee-Object -FilePath "phase1-06-igw-plan.txt"
```

---

#### 1.7 S3 VPC Endpoint

```powershell
terraform import aws_vpc_endpoint.s3 vpce-0abbbe58c2b1995ab
terraform plan | Tee-Object -FilePath "phase1-07-vpce-plan.txt"
```

---

### Phase 1 Verification

```powershell
# Backup state after Phase 1
Copy-Item "terraform.tfstate" "backups\terraform.tfstate.after-phase1-$(Get-Date -Format 'yyyyMMdd-HHmmss')"

# Verify imported resources
terraform state list
# Should show 7 resources

# Final validation
terraform plan
# Should show remaining resources to import, not modify imported ones
```

---

## PHASE 2: Network Routes & Security (13 Resources)

### Import Order

```
Route Tables (3) → Route (1) → RT Associations (4) → Security Groups (3) → SG Rules (8 - will be added, not imported)
```

**Note:** Security group rules are NEW separate resources. They will be created on apply, not imported.

### Import Commands

#### 2.1 Public Route Table

```powershell
terraform import aws_route_table.public rtb-003fd08f83e9480f6
terraform plan | Tee-Object -FilePath "phase2-01-rtb-public-plan.txt"
```

---

#### 2.2 Private Route Table 1

```powershell
terraform import aws_route_table.private_1 rtb-0fb72b61ca5b909f6
terraform plan | Tee-Object -FilePath "phase2-02-rtb-private1-plan.txt"
```

---

#### 2.3 Private Route Table 2

```powershell
terraform import aws_route_table.private_2 rtb-06ea7d098c83887d1
terraform plan | Tee-Object -FilePath "phase2-03-rtb-private2-plan.txt"
```

---

#### 2.4 Public Internet Route

```powershell
terraform import aws_route.public_internet "rtb-003fd08f83e9480f6_0.0.0.0/0"
terraform plan | Tee-Object -FilePath "phase2-04-route-internet-plan.txt"
```

**Note:** Route ID format: `{route-table-id}_{destination-cidr}`

---

#### 2.5-2.8 Route Table Associations

```powershell
terraform import aws_route_table_association.public_1 "subnet-0edf212ff0ecede80/rtb-003fd08f83e9480f6"
terraform plan | Tee-Object -FilePath "phase2-05-rta-public1-plan.txt"

terraform import aws_route_table_association.public_2 "subnet-01bbd4a84d9636351/rtb-003fd08f83e9480f6"
terraform plan | Tee-Object -FilePath "phase2-06-rta-public2-plan.txt"

terraform import aws_route_table_association.private_1 "subnet-038a7dc18476ef1f3/rtb-0fb72b61ca5b909f6"
terraform plan | Tee-Object -FilePath "phase2-07-rta-private1-plan.txt"

terraform import aws_route_table_association.private_2 "subnet-01d11e8635473215c/rtb-06ea7d098c83887d1"
terraform plan | Tee-Object -FilePath "phase2-08-rta-private2-plan.txt"
```

**Note:** Association ID format: `{subnet-id}/{route-table-id}`

---

#### 2.9-2.11 Security Groups

```powershell
terraform import aws_security_group.alb sg-0afb251298ff5b3bf
terraform plan | Tee-Object -FilePath "phase2-09-sg-alb-plan.txt"

terraform import aws_security_group.ecs sg-02d3fa43801dbce95
terraform plan | Tee-Object -FilePath "phase2-10-sg-ecs-plan.txt"

terraform import aws_security_group.rds sg-00ff9c29d6730199b
terraform plan | Tee-Object -FilePath "phase2-11-sg-rds-plan.txt"
```

---

### Phase 2 Verification

```powershell
# Backup state
Copy-Item "terraform.tfstate" "backups\terraform.tfstate.after-phase2-$(Get-Date -Format 'yyyyMMdd-HHmmss')"

# Verify count
terraform state list | Measure-Object
# Should show 20 resources (7 from phase 1 + 13 from phase 2)

# Check plan
terraform plan
# Should show 8 security group rules "to add" (not import)
```

---

## PHASE 3: Container Registry (2 Resources)

### Import Commands

#### 3.1 Frontend ECR Repository

```powershell
terraform import aws_ecr_repository.frontend cccp-amazon-client
terraform plan | Tee-Object -FilePath "phase3-01-ecr-frontend-plan.txt"
```

---

#### 3.2 Backend ECR Repository

```powershell
terraform import aws_ecr_repository.backend cccp-amazon-server
terraform plan | Tee-Object -FilePath "phase3-02-ecr-backend-plan.txt"
```

---

### Phase 3 Verification

```powershell
Copy-Item "terraform.tfstate" "backups\terraform.tfstate.after-phase3-$(Get-Date -Format 'yyyyMMdd-HHmmss')"

terraform state list | Measure-Object
# Should show 22 resources
```

---

## PHASE 4: Load Balancer (6 Resources)

### Import Order

```
Target Groups (2) → ALB (1) → Listener (1) → Listener Rules (2)
```

### Import Commands

#### 4.1 Frontend Target Group

```powershell
terraform import aws_lb_target_group.frontend "arn:aws:elasticloadbalancing:ap-south-1:463605761271:targetgroup/CCCP-Amazon-Frontend-TG/2087634b8d132504"
terraform plan | Tee-Object -FilePath "phase4-01-tg-frontend-plan.txt"
```

---

#### 4.2 Backend Target Group

```powershell
terraform import aws_lb_target_group.backend "arn:aws:elasticloadbalancing:ap-south-1:463605761271:targetgroup/CCCP-Amazon-Backend-TG/d32463bbbf40a6f1"
terraform plan | Tee-Object -FilePath "phase4-02-tg-backend-plan.txt"
```

---

#### 4.3 Application Load Balancer

```powershell
terraform import aws_lb.main "arn:aws:elasticloadbalancing:ap-south-1:463605761271:loadbalancer/app/CCCP-Amazon-ALB/58852597e80a73bc"
terraform plan | Tee-Object -FilePath "phase4-03-alb-plan.txt"
```

---

#### 4.4 HTTP Listener

```powershell
terraform import aws_lb_listener.http "arn:aws:elasticloadbalancing:ap-south-1:463605761271:listener/app/CCCP-Amazon-ALB/58852597e80a73bc/41d9d84ec0cc5016"
terraform plan | Tee-Object -FilePath "phase4-04-listener-plan.txt"
```

---

#### 4.5 API Listener Rule

```powershell
terraform import aws_lb_listener_rule.api "arn:aws:elasticloadbalancing:ap-south-1:463605761271:listener-rule/app/CCCP-Amazon-ALB/58852597e80a73bc/41d9d84ec0cc5016/960768855b2e9593"
terraform plan | Tee-Object -FilePath "phase4-05-rule-api-plan.txt"
```

---

#### 4.6 Uploads Listener Rule

```powershell
terraform import aws_lb_listener_rule.uploads "arn:aws:elasticloadbalancing:ap-south-1:463605761271:listener-rule/app/CCCP-Amazon-ALB/58852597e80a73bc/41d9d84ec0cc5016/671c5f9feabd64f4"
terraform plan | Tee-Object -FilePath "phase4-06-rule-uploads-plan.txt"
```

---

### Phase 4 Verification

```powershell
Copy-Item "terraform.tfstate" "backups\terraform.tfstate.after-phase4-$(Get-Date -Format 'yyyyMMdd-HHmmss')"

terraform state list | Measure-Object
# Should show 28 resources
```

---

## PHASE 5: IAM (5 Resources)

### Import Order

```
OIDC Provider (1) → IAM Roles (2) → Policy Attachments (2)
```

### Import Commands

#### 5.1 GitHub OIDC Provider

```powershell
terraform import aws_iam_openid_connect_provider.github "arn:aws:iam::463605761271:oidc-provider/token.actions.githubusercontent.com"
terraform plan | Tee-Object -FilePath "phase5-01-oidc-plan.txt"
```

---

#### 5.2 GitHub Actions Role

```powershell
terraform import aws_iam_role.github_actions CCCP-Amazon-GitHubActions-Role
terraform plan | Tee-Object -FilePath "phase5-02-role-github-plan.txt"
```

---

#### 5.3 ECS Task Execution Role

```powershell
terraform import aws_iam_role.ecs_task_execution CCCP-Amazon-ECS-TaskExecutionRole
terraform plan | Tee-Object -FilePath "phase5-03-role-ecs-plan.txt"
```

---

#### 5.4 GitHub Actions Policy Attachment

```powershell
terraform import aws_iam_role_policy_attachment.github_actions_admin "CCCP-Amazon-GitHubActions-Role/arn:aws:iam::aws:policy/AdministratorAccess"
terraform plan | Tee-Object -FilePath "phase5-04-attach-github-plan.txt"
```

**Note:** Attachment ID format: `{role-name}/{policy-arn}`

---

#### 5.5 ECS Task Execution Policy Attachment

```powershell
terraform import aws_iam_role_policy_attachment.ecs_task_execution "CCCP-Amazon-ECS-TaskExecutionRole/arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
terraform plan | Tee-Object -FilePath "phase5-05-attach-ecs-plan.txt"
```

---

### Phase 5 Verification

```powershell
Copy-Item "terraform.tfstate" "backups\terraform.tfstate.after-phase5-$(Get-Date -Format 'yyyyMMdd-HHmmss')"

terraform state list | Measure-Object
# Should show 33 resources
```

---

## PHASE 6: Compute & Data (6 Resources)

### Import Order

```
CloudWatch Logs (2) → ECS Cluster (1) → ECS Capacity Providers (1) → ECS Services (2) → DB Subnet Group (1) → RDS (1)
```

**Note:** ECS Services import LAST because they depend on many other resources.

### Import Commands

#### 6.1 Frontend CloudWatch Log Group

```powershell
terraform import aws_cloudwatch_log_group.frontend /ecs/cccp-amazon-client
terraform plan | Tee-Object -FilePath "phase6-01-logs-frontend-plan.txt"
```

---

#### 6.2 Backend CloudWatch Log Group

```powershell
terraform import aws_cloudwatch_log_group.backend /ecs/cccp-amazon-server
terraform plan | Tee-Object -FilePath "phase6-02-logs-backend-plan.txt"
```

---

#### 6.3 ECS Cluster

```powershell
terraform import aws_ecs_cluster.main CCCP-Amazon-Cluster
terraform plan | Tee-Object -FilePath "phase6-03-ecs-cluster-plan.txt"
```

---

#### 6.4 ECS Cluster Capacity Providers

```powershell
terraform import aws_ecs_cluster_capacity_providers.main CCCP-Amazon-Cluster
terraform plan | Tee-Object -FilePath "phase6-04-ecs-capacity-plan.txt"
```

**Note:** Uses same cluster name as ID

---

#### 6.5 Frontend ECS Service

```powershell
terraform import aws_ecs_service.frontend "CCCP-Amazon-Cluster/CCCP-Amazon-Frontend-service"
terraform plan | Tee-Object -FilePath "phase6-05-ecs-frontend-plan.txt"
```

**Note:** Service ID format: `{cluster-name}/{service-name}`

---

#### 6.6 Backend ECS Service

```powershell
terraform import aws_ecs_service.backend "CCCP-Amazon-Cluster/CCCP-Amazon-Backend-service-qd0nfiny"
terraform plan | Tee-Object -FilePath "phase6-06-ecs-backend-plan.txt"
```

---

#### 6.7 RDS Subnet Group

```powershell
terraform import aws_db_subnet_group.main cccp-amazon-private-db-subnet-group
terraform plan | Tee-Object -FilePath "phase6-07-db-subnet-group-plan.txt"
```

---

#### 6.8 RDS Instance

```powershell
terraform import aws_db_instance.main cccp-amazon-mysql
terraform plan | Tee-Object -FilePath "phase6-08-rds-instance-plan.txt"
```

**⚠️ Important:** RDS import does NOT modify the database or change password

---

### Phase 6 Verification

```powershell
Copy-Item "terraform.tfstate" "backups\terraform.tfstate.after-phase6-$(Get-Date -Format 'yyyyMMdd-HHmmss')"

terraform state list | Measure-Object
# Should show 39 resources

# Final verification
terraform state list
```

---

## Post-Import Final Validation

### Comprehensive Validation

```powershell
# 1. Count all imported resources
terraform state list | Measure-Object
# Expected: 39 resources

# 2. Generate final plan
terraform plan | Tee-Object -FilePath "final-post-import-plan.txt"
# Expected: 8 security group rules to add, tags on resources

# 3. Verify no destroys
terraform plan | Select-String "destroy"
# Expected: 0 to destroy

# 4. Check state file
Get-ChildItem terraform.tfstate
# Should exist and be non-zero size

# 5. List all resources
terraform state list | Out-File "imported-resources-list.txt"
```

---

## Expected Final Plan After All Imports

### Resources Status

```
Plan: 8 to add, 30 to change, 0 to destroy

To Add (8):
- 8 security group rules (separate management)

To Change (30):
- 26 resources: Tags only
- 4 resources: State alignment (no AWS changes)

To Destroy (0):
- None ✅
```

### What Changes Remain

**After import, before first apply:**
1. Security group rules (8) - New separate resources
2. Tags (26 resources) - Organizational metadata
3. State formatting (4 resources) - Terraform tracking

**All changes are safe and non-destructive.**

---

## Rollback Procedures

### If Import Goes Wrong

#### Scenario 1: Single Import Fails

```powershell
# Restore from most recent backup
Copy-Item "backups\terraform.tfstate.after-phaseX-*.tfstate" "terraform.tfstate" -Force

# Verify restoration
terraform state list

# Continue from next resource
```

---

#### Scenario 2: Plan Shows Unexpected Changes

```powershell
# DO NOT APPLY
# Document the unexpected change
terraform plan | Out-File "unexpected-change-investigation.txt"

# Restore previous state
Copy-Item "backups\terraform.tfstate.after-phaseX-*.tfstate" "terraform.tfstate" -Force

# Investigate configuration
# Fix Terraform config
# Re-import the resource
```

---

#### Scenario 3: Need to Start Over

```powershell
# Remove state file
Remove-Item "terraform.tfstate" -Force
Remove-Item "terraform.tfstate.backup" -Force -ErrorAction SilentlyContinue

# Re-initialize
terraform init

# Start import from beginning
# (Use backups as checkpoints)
```

---

## Safety Checklist

### Before Starting Phase 5 Import

- [ ] ✅ AWS authentication verified
- [ ] ✅ Terraform validated
- [ ] ✅ Configuration preserved (CloudWatch, RDS)
- [ ] ✅ Backup directory created
- [ ] ✅ Import log started
- [ ] ✅ Database password set (if needed)
- [ ] ✅ All 39 import blocks defined
- [ ] ✅ All 39 resources configured

### During Import

- [ ] Import one resource at a time
- [ ] Run `terraform plan` after each import
- [ ] Save plan output to file
- [ ] Backup state after each phase
- [ ] Verify no unexpected changes
- [ ] Do NOT run `terraform apply`

### After All Imports

- [ ] Verify 39 resources in state
- [ ] Generate final plan
- [ ] Confirm 0 to destroy
- [ ] Review all proposed changes
- [ ] Backup final state
- [ ] Document any issues

---

## Success Criteria

### Import is Successful When:

1. ✅ All 39 resources imported into state
2. ✅ `terraform plan` shows 0 to destroy
3. ✅ Remaining changes are only:
   - 8 security group rules (new separate resources)
   - 30 resources with tags/state changes
4. ✅ No unexpected modifications proposed
5. ✅ State file backed up
6. ✅ All resources listed in `terraform state list`

---

## Estimated Timeline

| Phase | Resources | Time Estimate |
|-------|-----------|---------------|
| Preparation | - | 10 minutes |
| Phase 1: Network Foundation | 7 | 10 minutes |
| Phase 2: Routes & Security | 13 | 15 minutes |
| Phase 3: Container Registry | 2 | 5 minutes |
| Phase 4: Load Balancer | 6 | 10 minutes |
| Phase 5: IAM | 5 | 10 minutes |
| Phase 6: Compute & Data | 6 | 15 minutes |
| Final Validation | - | 10 minutes |
| **TOTAL** | **39** | **85 minutes** |

**Recommended:** Allocate 2 hours with breaks

---

## Next Steps After Phase 5 Complete

1. Review final terraform plan
2. Verify all changes are acceptable
3. Consider first terraform apply (with approval)
4. Migrate to S3 backend (optional)
5. Document lessons learned

---

**Report Generated:** December 7, 2026  
**Status:** Import execution plan ready  
**Approval Required:** Yes - before starting Phase 5
