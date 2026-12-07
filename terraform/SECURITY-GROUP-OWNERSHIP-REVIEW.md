# SECURITY GROUP OWNERSHIP REVIEW

**Date:** December 7, 2026  
**Critical Issue Identified:** Conflicting security group rule management approach  
**Status:** 🚨 **REQUIRES CONFIGURATION CORRECTION BEFORE TERRAFORM APPLY**

---

## Executive Summary

**CRITICAL FINDING:** The current Terraform configuration creates a **dangerous conflict** between inline security group rules (in state) and standalone rule resources (in config). Applying this configuration will cause:

1. ❌ **Perpetual drift** - Rules will be added and removed on every terraform apply
2. ❌ **Duplicate rule creation attempts** - Terraform will try to create rules that already exist
3. ❌ **Potential network disruption** - Rules may be briefly removed and re-added
4. ❌ **Violation of AWS provider best practices** - Mixing inline and standalone rules is explicitly discouraged

**RECOMMENDATION:** Choose **Option 1 (Retain Inline Rules)** as the safest and simplest approach.

---

## Problem Statement

### What The Previous Audit Got Wrong

The previous audit (FINAL-PRE-APPLY-AUDIT.md) incorrectly claimed:

> "AWS API will recognize these match existing rules and Terraform will only add them to state."

**This is INCORRECT.** When you define standalone `aws_vpc_security_group_*_rule` resources in Terraform config while the security groups already have inline rules in state, Terraform will:

1. Keep the inline rules in the security group resources (unchanged in plan)
2. Try to CREATE the 7 new standalone rule resources
3. AWS API will accept the creation (rules match existing)
4. Result: Both inline AND standalone resources will exist in state
5. On next `terraform plan`: Terraform will show perpetual drift because it now sees two sources of truth for the same rules

---

## 1. CURRENT STATE ANALYSIS

### Security Groups in Terraform State (Imported)

All three security groups were imported WITH inline rules:

#### ALB Security Group (sg-0afb251298ff5b3bf)

**Inline Rules in State:**
```hcl
egress = [
  {
    cidr_blocks      = ["0.0.0.0/0"]
    from_port        = 0
    protocol         = "-1"
    to_port          = 0
  }
]
ingress = [
  {
    cidr_blocks      = ["0.0.0.0/0"]
    from_port        = 80
    protocol         = "tcp"
    to_port          = 80
  }
]
```

**Rules:** 1 ingress (HTTP:80) + 1 egress (all) = **2 inline rules**

#### ECS Security Group (sg-02d3fa43801dbce95)

**Inline Rules in State:**
```hcl
egress = [
  {
    cidr_blocks      = ["0.0.0.0/0"]
    from_port        = 0
    protocol         = "-1"
    to_port          = 0
  }
]
ingress = [
  {
    from_port        = 5000
    protocol         = "tcp"
    security_groups  = ["sg-0afb251298ff5b3bf"]
    to_port          = 5000
  },
  {
    from_port        = 80
    protocol         = "tcp"
    security_groups  = ["sg-0afb251298ff5b3bf"]
    to_port          = 80
  }
]
```

**Rules:** 2 ingress (HTTP:80 + Backend:5000 from ALB) + 1 egress (all) = **3 inline rules**

#### RDS Security Group (sg-00ff9c29d6730199b)

**Inline Rules in State:**
```hcl
egress = [
  {
    cidr_blocks      = ["0.0.0.0/0"]
    from_port        = 0
    protocol         = "-1"
    to_port          = 0
  }
]
ingress = [
  {
    from_port        = 3306
    protocol         = "tcp"
    security_groups  = ["sg-02d3fa43801dbce95"]
    to_port          = 3306
  }
]
```

**Rules:** 1 ingress (MySQL:3306 from ECS) + 1 egress (all) = **2 inline rules**

**Total Inline Rules in State:** 7

---

## 2. CURRENT CONFIGURATION ANALYSIS

### Security Groups in Terraform Config

**File:** `terraform/security_groups.tf`

All three security groups are defined **WITHOUT inline rules:**

```hcl
resource "aws_security_group" "alb" {
  name        = "${local.name_prefix}-ALB-SG"
  description = "Security group for CCCP Amazon Application Load Balancer"
  vpc_id      = aws_vpc.main.id
  
  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-ALB-SG"
  })
  
  lifecycle {
    prevent_destroy = true
  }
  # NO ingress = [] block
  # NO egress = [] block
}
```

### Standalone Rule Resources in Config

**7 separate rule resources defined:**

1. **aws_vpc_security_group_ingress_rule.alb_http**
   - Security Group: ALB (sg-0afb251298ff5b3bf)
   - Type: Ingress
   - Protocol: TCP port 80
   - Source: 0.0.0.0/0

2. **aws_vpc_security_group_egress_rule.alb_all**
   - Security Group: ALB (sg-0afb251298ff5b3bf)
   - Type: Egress
   - Protocol: All (-1)
   - Destination: 0.0.0.0/0

3. **aws_vpc_security_group_ingress_rule.ecs_http_from_alb**
   - Security Group: ECS (sg-02d3fa43801dbce95)
   - Type: Ingress
   - Protocol: TCP port 80
   - Source: sg-0afb251298ff5b3bf (ALB)

4. **aws_vpc_security_group_ingress_rule.ecs_backend_from_alb**
   - Security Group: ECS (sg-02d3fa43801dbce95)
   - Type: Ingress
   - Protocol: TCP port 5000
   - Source: sg-0afb251298ff5b3bf (ALB)

5. **aws_vpc_security_group_egress_rule.ecs_all**
   - Security Group: ECS (sg-02d3fa43801dbce95)
   - Type: Egress
   - Protocol: All (-1)
   - Destination: 0.0.0.0/0

6. **aws_vpc_security_group_ingress_rule.rds_mysql_from_ecs**
   - Security Group: RDS (sg-00ff9c29d6730199b)
   - Type: Ingress
   - Protocol: TCP port 3306
   - Source: sg-02d3fa43801dbce95 (ECS)

7. **aws_vpc_security_group_egress_rule.rds_all**
   - Security Group: RDS (sg-00ff9c29d6730199b)
   - Type: Egress
   - Protocol: All (-1)
   - Destination: 0.0.0.0/0

---

## 3. AWS ACTUAL SECURITY GROUP RULES

### Retrieved from AWS API

**Command:** `aws ec2 describe-security-group-rules`

| Security Group | Rule ID | Type | Protocol | Port | Source/Dest |
|---------------|---------|------|----------|------|-------------|
| ALB | sgr-070c8d4ccc2a69ad9 | Ingress | TCP | 80 | 0.0.0.0/0 |
| ALB | sgr-089cc31dcd45c8158 | Egress | All | All | 0.0.0.0/0 |
| ECS | sgr-024401f19fc768cdb | Ingress | TCP | 80 | sg-0afb251298ff5b3bf |
| ECS | sgr-06e12ea7ac39a2cab | Ingress | TCP | 5000 | sg-0afb251298ff5b3bf |
| ECS | sgr-053cbc5af9ff6dbbd | Egress | All | All | 0.0.0.0/0 |
| RDS | sgr-0fca5c93a4a42c2cb | Ingress | TCP | 3306 | sg-02d3fa43801dbce95 |
| RDS | sgr-0711e2ae4c27de42f | Egress | All | All | 0.0.0.0/0 |

**Total Rules in AWS:** 7 (all currently managed as inline rules in Terraform state)

---

## 4. RULE MATCHING VERIFICATION

### Direct Comparison: State vs Config vs AWS

| AWS Rule ID | In State (Inline) | In Config (Standalone) | Match |
|-------------|-------------------|------------------------|-------|
| sgr-070c8d4ccc2a69ad9 | ✅ ALB ingress:80 | ✅ alb_http | ✅ Exact |
| sgr-089cc31dcd45c8158 | ✅ ALB egress:all | ✅ alb_all | ✅ Exact |
| sgr-024401f19fc768cdb | ✅ ECS ingress:80 | ✅ ecs_http_from_alb | ✅ Exact |
| sgr-06e12ea7ac39a2cab | ✅ ECS ingress:5000 | ✅ ecs_backend_from_alb | ✅ Exact |
| sgr-053cbc5af9ff6dbbd | ✅ ECS egress:all | ✅ ecs_all | ✅ Exact |
| sgr-0fca5c93a4a42c2cb | ✅ RDS ingress:3306 | ✅ rds_mysql_from_ecs | ✅ Exact |
| sgr-0711e2ae4c27de42f | ✅ RDS egress:all | ✅ rds_all | ✅ Exact |

**Result:** All 7 rules are:
1. Present in AWS
2. Present in Terraform state as inline rules
3. Present in Terraform config as standalone rule resources
4. Functionally identical

**Problem:** The same 7 rules are represented in TWO places:
- Once as inline rules in the security group resources (state)
- Once as separate standalone rule resources (config)

---

## 5. THE CONFLICT EXPLAINED

### AWS Provider Warning

From Terraform AWS Provider documentation:

> **NOTE on Security Groups and Security Group Rules:** Terraform currently provides both a standalone Security Group Rule resource and allows for ingress and egress rules to be defined in-line within a Security Group resource. At this time you cannot use a Security Group with in-line rules in conjunction with any Security Group Rule resources. Doing so will cause a conflict of rule settings and will overwrite rules.

### What Will Happen If We Run terraform apply

#### Current State (After Import):
```
aws_security_group.alb (with inline ingress + egress)
aws_security_group.ecs (with inline ingress + egress)
aws_security_group.rds (with inline ingress + egress)
```

#### Config Wants:
```
aws_security_group.alb (empty - no inline rules)
aws_security_group.ecs (empty - no inline rules)
aws_security_group.rds (empty - no inline rules)
+ aws_vpc_security_group_ingress_rule.alb_http
+ aws_vpc_security_group_egress_rule.alb_all
+ aws_vpc_security_group_ingress_rule.ecs_http_from_alb
+ aws_vpc_security_group_ingress_rule.ecs_backend_from_alb
+ aws_vpc_security_group_egress_rule.ecs_all
+ aws_vpc_security_group_ingress_rule.rds_mysql_from_ecs
+ aws_vpc_security_group_egress_rule.rds_all
```

#### What terraform apply Will Actually Do:

1. **Update 3 security groups** (add tags, add revoke_rules_on_delete attribute)
2. **Keep inline rules unchanged** (shown as "7 unchanged attributes hidden")
3. **Create 7 standalone rule resources** (new API calls to AWS)
4. **AWS accepts creations** (rules already exist, returns existing IDs)
5. **State now has BOTH representations:**
   - 3 security groups with inline rules
   - 7 standalone rule resources
6. **Next terraform plan shows drift:**
   - Terraform sees security groups have inline rules
   - Terraform config says they should be empty
   - Terraform config says standalone rules should exist
   - Confusion and perpetual changes

#### Terraform Behavior After First Apply:

```
$ terraform plan
# Shows changes to remove inline rules from security groups
# Shows changes to add standalone rule resources
# This will repeat forever (perpetual drift)
```

---

## 6. TERRAFORM AWS PROVIDER BEST PRACTICE

### Recommended Approaches

The AWS provider documentation is clear: **Choose ONE approach and stick with it:**

**Option A: Inline Rules Only**
- Define all ingress/egress rules inside the `aws_security_group` resource
- Do NOT use `aws_vpc_security_group_*_rule` resources
- Simpler for small numbers of rules
- All rules visible in one place

**Option B: Standalone Rules Only**
- Define `aws_security_group` with NO inline ingress/egress blocks
- Use separate `aws_vpc_security_group_*_rule` resources for each rule
- Better for large numbers of rules
- Easier to add/remove individual rules
- Better for modular Terraform code

**❌ NEVER: Mix Both Approaches**
- Do NOT use both inline AND standalone rules on the same security group
- This is the current situation and MUST be corrected

---

## 7. RECOMMENDED SOLUTION

### Option 1: Retain Inline Rules (RECOMMENDED - Safest)

**Why This is Safer:**
- Rules already imported and working in state
- No complex migration needed
- No risk of rule deletion/recreation
- Minimal changes required
- Faster to implement

**Changes Required:**

1. **Delete the 7 standalone rule resource definitions** from `terraform/security_groups.tf`
   - Remove `aws_vpc_security_group_ingress_rule.alb_http`
   - Remove `aws_vpc_security_group_egress_rule.alb_all`
   - Remove `aws_vpc_security_group_ingress_rule.ecs_http_from_alb`
   - Remove `aws_vpc_security_group_ingress_rule.ecs_backend_from_alb`
   - Remove `aws_vpc_security_group_egress_rule.ecs_all`
   - Remove `aws_vpc_security_group_ingress_rule.rds_mysql_from_ecs`
   - Remove `aws_vpc_security_group_egress_rule.rds_all`

2. **Add inline rule blocks to security group configs** to match state
   - Update `aws_security_group.alb` to include ingress/egress blocks
   - Update `aws_security_group.ecs` to include ingress/egress blocks
   - Update `aws_security_group.rds` to include ingress/egress blocks

3. **Run terraform plan** - Should show ONLY tag changes (32 resources)

**Example Config (ALB):**
```hcl
resource "aws_security_group" "alb" {
  name        = "${local.name_prefix}-ALB-SG"
  description = "Security group for CCCP Amazon Application Load Balancer"
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "Allow HTTP traffic from internet"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "Allow all outbound traffic"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-ALB-SG"
  })

  lifecycle {
    prevent_destroy = true
  }
}
```

**Post-Fix Validation:**
```powershell
terraform fmt
terraform validate
terraform plan
# Expected: Plan: 0 to add, 32 to change, 0 to destroy
```

---

### Option 2: Migrate to Standalone Rules (More Complex)

**Why This is More Complex:**
- Requires removing inline rules from state
- Requires importing 7 standalone rule resources
- Higher risk of error
- More steps to execute
- Potential for temporary rule deletion

**Changes Required:**

1. **Remove inline rules from state** (using terraform state commands)
   ```powershell
   terraform state rm aws_security_group.alb
   terraform import aws_security_group.alb sg-0afb251298ff5b3bf
   # This will re-import WITHOUT inline rules (config has none)
   # Repeat for ecs and rds
   ```

2. **Import 7 standalone rule resources**
   ```powershell
   terraform import aws_vpc_security_group_ingress_rule.alb_http sgr-070c8d4ccc2a69ad9
   terraform import aws_vpc_security_group_egress_rule.alb_all sgr-089cc31dcd45c8158
   terraform import aws_vpc_security_group_ingress_rule.ecs_http_from_alb sgr-024401f19fc768cdb
   terraform import aws_vpc_security_group_ingress_rule.ecs_backend_from_alb sgr-06e12ea7ac39a2cab
   terraform import aws_vpc_security_group_egress_rule.ecs_all sgr-053cbc5af9ff6dbbd
   terraform import aws_vpc_security_group_ingress_rule.rds_mysql_from_ecs sgr-0fca5c93a4a42c2cb
   terraform import aws_vpc_security_group_egress_rule.rds_all sgr-0711e2ae4c27de42f
   ```

3. **Run terraform plan** - Should show ONLY tag changes

**Risks:**
- State manipulation can be error-prone
- If import fails midway, state becomes inconsistent
- Requires backup and careful rollback planning
- More time consuming

---

## 8. CURRENT PLAN ANALYSIS

### Fresh terraform plan Output

**Command:** `terraform plan -no-color`

**Result:**
```
Plan: 7 to add, 32 to change, 0 to destroy
```

### What These Numbers Mean (Current Understanding)

**7 to add:**
- ❌ 7 standalone security group rule resources (CONFLICT with inline rules)

**32 to change:**
- ✅ All 32 are tag additions only (confirmed safe)
- Security groups show "(7 unchanged attributes hidden)" - these are the inline rules

**0 to destroy:**
- ✅ No resources being deleted

### Critical Issue in Current Plan

The plan shows security groups will be updated with:
- Tags added ✅
- `revoke_rules_on_delete = false` added ✅
- "(7 unchanged attributes hidden)" ⚠️ - **This hides the inline rules**

**Problem:** Terraform plans to:
1. Keep inline rules in security groups (unchanged)
2. ADD 7 new standalone rule resources
3. Result: Conflict and perpetual drift

---

## 9. DISCREPANCY RECONCILIATION

### Previous Audit Claim: "All 32 changes are tag-only"

**This was INCOMPLETE.**

The 32 changes ARE tag-only changes, but the plan ALSO includes:
- **7 resources to ADD** (the standalone rule resources)

**Corrected Statement:**
- 32 resources will be updated with tags only (TRUE)
- 7 NEW resources will be added (the standalone rules) (TRUE)
- These 7 additions will CONFLICT with existing inline rules (TRUE - but missed)

---

## 10. SAFETY VERIFICATION

### Terraform Formatting
```
terraform fmt -check -recursive
Result: ✅ PASS - All files formatted correctly
```

### Terraform Validation
```
terraform validate
Result: ✅ PASS - Configuration is valid
```

### Terraform Plan
```
terraform plan
Result: ⚠️ WARNING - Shows 7 to add (conflicting rule resources)
```

---

## 11. IMPACT ASSESSMENT

### If We Run terraform apply WITHOUT Fixing

**Immediate Impact:**
1. ✅ 32 resources updated with tags (safe)
2. ❌ 7 standalone rule resources created
3. ❌ Security groups still have inline rules
4. ❌ State now has BOTH inline and standalone representations

**Next terraform plan Impact:**
1. ❌ Shows drift - wants to remove inline rules
2. ❌ Shows drift - wants to modify standalone rules
3. ❌ Perpetual changes on every apply
4. ❌ Risk of rules being temporarily removed during "correction"

**Network/Security Impact:**
- 🚨 **HIGH RISK** - Potential for brief rule removal
- 🚨 **HIGH RISK** - Potential for duplicate rule attempts
- 🚨 **HIGH RISK** - Perpetual configuration drift
- 🚨 **MODERATE RISK** - Application connectivity issues

---

## 12. RECOMMENDED ACTION PLAN

### Immediate Actions (DO NOT SKIP)

**Step 1: Choose Ownership Strategy**

✅ **RECOMMENDED: Option 1 (Retain Inline Rules)**
- Safest approach
- Least risky
- Faster implementation
- No complex state manipulation

**Step 2: Implement Configuration Changes**

If Option 1 chosen:
1. Update `terraform/security_groups.tf`
2. Remove 7 standalone rule resource definitions
3. Add inline ingress/egress blocks to 3 security group resources
4. Match exact rules from current state

**Step 3: Validate Changes**
```powershell
terraform fmt
terraform validate
terraform plan
# Expected: Plan: 0 to add, 32 to change, 0 to destroy
```

**Step 4: Review Fresh Plan**
- Verify ONLY tag changes shown
- Verify NO security group rule additions
- Verify NO security group rule deletions
- Verify security groups show inline rules unchanged

**Step 5: Obtain User Approval**
- Present corrected configuration
- Present fresh plan showing only tag changes
- Await explicit approval before terraform apply

---

## 13. CORRECTED CONFIGURATION FILES

### Option 1: Inline Rules Configuration

See separate file: `terraform/security_groups.tf.inline` (to be created)

This file will contain:
- 3 security group resources with inline ingress/egress blocks
- NO standalone rule resources
- Matching exact rules from current state

---

## 14. ROLLBACK PLAN

### If Issues Occur

**Immediate Rollback:**
```powershell
cd terraform
Copy-Item terraform.tfstate.complete-import.backup terraform.tfstate
terraform plan
# Verify state restored
```

**Available Backups:**
- terraform.tfstate.complete-import.backup (before any apply)
- terraform.tfstate.phase6.backup
- terraform.tfstate.phase5.backup
- ... (all previous phase backups)

---

## FINAL RECOMMENDATIONS

### DO NOT Run terraform apply Until:

1. ✅ Configuration corrected (inline vs standalone rules resolved)
2. ✅ Fresh terraform plan generated
3. ✅ Plan shows ZERO rule additions (only tag changes)
4. ✅ User explicitly approves corrected configuration
5. ✅ Backup of current state confirmed

### Recommended Path Forward:

**STEP 1:** Choose Option 1 (Retain Inline Rules) ✅ SAFEST

**STEP 2:** Update configuration files to match inline rule approach

**STEP 3:** Generate fresh plan showing ONLY tag changes

**STEP 4:** Create new audit report with corrected plan

**STEP 5:** Obtain user approval

**STEP 6:** Execute terraform apply with corrected configuration

---

## CONCLUSION

**Critical Issue Identified:** ✅ Conflicting rule management approach

**Root Cause:** Imported security groups have inline rules, but config defines standalone rule resources

**Risk Level:** 🚨 **HIGH** - Potential for network disruption and perpetual drift

**Solution:** Choose Option 1 (Retain Inline Rules) and update configuration

**Next Action:** Await user decision on which option to implement

**Status:** ⏸️ **BLOCKED - Configuration correction required before terraform apply**

---

**Report Created:** December 7, 2026  
**Issue Severity:** CRITICAL  
**Requires:** User decision + configuration correction  
**Do NOT Proceed:** With terraform apply until corrected
