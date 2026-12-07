# S3 Backend Recovery Guide

**Purpose:** Emergency procedures for Terraform S3 backend issues  
**Audience:** DevOps team managing CCCP Amazon infrastructure  
**Last Updated:** December 7, 2026

---

## Table of Contents

1. [Quick Reference](#quick-reference)
2. [Scenario 1: State File Corruption](#scenario-1-state-file-corruption)
3. [Scenario 2: State Locking Issues](#scenario-2-state-locking-issues)
4. [Scenario 3: Accidental State Deletion](#scenario-3-accidental-state-deletion)
5. [Scenario 4: Need to Return to Local Backend](#scenario-4-need-to-return-to-local-backend)
6. [Scenario 5: S3 Bucket Access Issues](#scenario-5-s3-bucket-access-issues)
7. [Scenario 6: State File Too Large](#scenario-6-state-file-too-large)
8. [Scenario 7: Backend Configuration Errors](#scenario-7-backend-configuration-errors)
9. [Prevention Best Practices](#prevention-best-practices)
10. [Emergency Contacts](#emergency-contacts)

---

## Quick Reference

### Key Information

| Item | Value |
|------|-------|
| **S3 Bucket** | cccp-amazon-terraform-state-463605761271 |
| **Region** | ap-south-1 |
| **State Key** | prod/terraform.tfstate |
| **Lock File** | prod/.terraform.lock.info |
| **Account** | 463605761271 |
| **Local Backup** | terraform.tfstate.pre-s3-migration-20261207-190740 |

### Emergency Commands

```bash
# Download current S3 state
aws s3 cp s3://cccp-amazon-terraform-state-463605761271/prod/terraform.tfstate terraform.tfstate.from-s3

# List state versions
aws s3api list-object-versions --bucket cccp-amazon-terraform-state-463605761271 --prefix prod/terraform.tfstate

# Remove stuck lock
aws s3 rm s3://cccp-amazon-terraform-state-463605761271/prod/.terraform.lock.info

# Switch to local backend (emergency)
# 1. Comment out backend "s3" block in versions.tf
# 2. Run: terraform init -reconfigure
```

---

## Scenario 1: State File Corruption

### Symptoms

- `terraform plan` shows unexpected massive changes
- Resource count doesn't match (should be 45)
- JSON parse errors when reading state
- Resources appear as "will be created" when they exist

### Root Causes

- Incomplete upload during `terraform apply`
- Concurrent modifications (state locking failed)
- Manual S3 file edits (never do this!)
- S3 replication issues (rare)

### Recovery Steps

#### Step 1: Assess the Damage

```bash
cd d:\CCCP_Amazon\terraform

# Download current S3 state
aws s3 cp s3://cccp-amazon-terraform-state-463605761271/prod/terraform.tfstate \
  terraform.tfstate.possibly-corrupt

# Try to parse it
terraform state list -state=terraform.tfstate.possibly-corrupt

# Count resources (should be 45)
terraform state list -state=terraform.tfstate.possibly-corrupt | Measure-Object -Line
```

**If JSON is corrupt:** Proceed to Step 2  
**If JSON is valid but wrong resources:** Proceed to Step 3

---

#### Step 2: Restore from S3 Version History

**S3 versioning keeps previous versions for 90 days.**

```bash
# List all versions
aws s3api list-object-versions \
  --bucket cccp-amazon-terraform-state-463605761271 \
  --prefix prod/terraform.tfstate \
  --query 'Versions[*].[VersionId,LastModified,Size]' \
  --output table

# Download a specific previous version
aws s3api get-object \
  --bucket cccp-amazon-terraform-state-463605761271 \
  --key prod/terraform.tfstate \
  --version-id <VERSION_ID_FROM_LIST> \
  terraform.tfstate.from-version

# Verify the restored version
terraform state list -state=terraform.tfstate.from-version
# Should show 45 resources

# Test the restored state
terraform plan -state=terraform.tfstate.from-version
# Should show "No changes" or minimal changes

# If good, upload as current version
aws s3 cp terraform.tfstate.from-version \
  s3://cccp-amazon-terraform-state-463605761271/prod/terraform.tfstate

# Verify by running normal terraform plan
terraform plan
```

---

#### Step 3: Restore from Local Backup

**Use the pre-migration backup if S3 versions are all corrupt.**

```bash
cd d:\CCCP_Amazon\terraform

# Locate the backup
Get-ChildItem terraform.tfstate.pre-s3-migration-*

# Verify backup integrity
$backupFile = "terraform.tfstate.pre-s3-migration-20261207-190740"
$content = Get-Content $backupFile -Raw | ConvertFrom-Json
echo "Resources: $($content.resources.Count)"
# Should be 45

# Restore to S3
aws s3 cp $backupFile \
  s3://cccp-amazon-terraform-state-463605761271/prod/terraform.tfstate

# Re-initialize Terraform
terraform init -reconfigure

# Verify restoration
terraform plan
# May show some changes (time-based attributes like LastModified)
# But should NOT show resources being recreated
```

---

#### Step 4: Last Resort - Rebuild State

**Only if all backups are corrupt. This is risky.**

```bash
# Start with an empty local state
Remove-Item .terraform\terraform.tfstate

# Re-import all 39 resources one by one
# (See PHASE5-IMPORT-COMPLETION-REPORT.md for resource IDs)

terraform import aws_vpc.main vpc-0917e9782a133e9df
terraform import aws_subnet.public_1 subnet-0edf212ff0ecede80
# ... (continue for all 39 resources)

# After all imports, verify
terraform state list | Measure-Object -Line
# Should be 45

terraform plan
# Should show "No changes"

# Upload to S3
# (terraform apply will auto-upload since backend is configured)
```

**⚠️ Warning:** This is time-consuming and error-prone. Exhaust all backup options first.

---

## Scenario 2: State Locking Issues

### Symptoms

- Error: "Error acquiring the state lock"
- Lock ID and timestamp shown in error
- Another user's operation interrupted
- Stuck lock after network failure

### Root Causes

- Terraform process killed mid-operation
- Network interruption during apply
- Concurrent operations (rare with proper workflow)
- Manual lock file left behind

### Recovery Steps

#### Step 1: Verify Lock is Actually Stuck

```bash
# Check if lock file exists
aws s3 ls s3://cccp-amazon-terraform-state-463605761271/prod/.terraform.lock.info

# Download and inspect lock file
aws s3 cp s3://cccp-amazon-terraform-state-463605761271/prod/.terraform.lock.info lock.json
Get-Content lock.json | ConvertFrom-Json | Format-List

# Check:
# - Created: timestamp (how old?)
# - ID: who created it?
# - Operation: plan or apply?
```

**If lock is < 10 minutes old:** Someone might be actively working  
**If lock is > 10 minutes old:** Likely stuck

---

#### Step 2: Coordinate with Team

**Before removing lock:**

1. Check team communication (Slack, email)
2. Verify no one is running terraform apply
3. Confirm the lock is from a failed operation

---

#### Step 3: Force Unlock

**Option A: Using Terraform (Preferred)**

```bash
cd d:\CCCP_Amazon\terraform

# Get lock ID from error message
# Example error: "Lock ID: f1a2b3c4-5678-90ab-cdef-123456789012"

terraform force-unlock f1a2b3c4-5678-90ab-cdef-123456789012

# Confirm when prompted
# Type: yes
```

**Option B: Manual S3 Deletion**

```bash
# Remove lock file directly
aws s3 rm s3://cccp-amazon-terraform-state-463605761271/prod/.terraform.lock.info

# Verify removal
aws s3 ls s3://cccp-amazon-terraform-state-463605761271/prod/
# Should NOT show .terraform.lock.info
```

---

#### Step 4: Verify Lock Released

```bash
# Try a simple operation
terraform plan

# Should work without lock errors
```

---

#### Step 5: Document Incident

After resolving, document:
- Who had the lock?
- What operation was running?
- Why did it get stuck?
- How was it resolved?

---

## Scenario 3: Accidental State Deletion

### Symptoms

- Error: "The state file could not be found"
- S3 bucket shows no terraform.tfstate
- `terraform plan` shows all resources will be created

### Recovery Steps

#### Step 1: Don't Panic - Check S3 Versions

**S3 versioning means nothing is truly deleted for 90 days.**

```bash
# List all versions including deleted
aws s3api list-object-versions \
  --bucket cccp-amazon-terraform-state-463605761271 \
  --prefix prod/terraform.tfstate

# Look for DeleteMarkers
# Latest version might be a delete marker
```

---

#### Step 2: Restore from Delete Marker

```bash
# Remove the delete marker to restore latest version
aws s3api delete-object \
  --bucket cccp-amazon-terraform-state-463605761271 \
  --key prod/terraform.tfstate \
  --version-id <DELETE_MARKER_VERSION_ID>

# Verify restoration
aws s3 ls s3://cccp-amazon-terraform-state-463605761271/prod/

# Should now show terraform.tfstate
```

---

#### Step 3: Verify Restored State

```bash
cd d:\CCCP_Amazon\terraform

# Download and verify
aws s3 cp s3://cccp-amazon-terraform-state-463605761271/prod/terraform.tfstate \
  terraform.tfstate.restored

terraform state list -state=terraform.tfstate.restored
# Should show 45 resources

# Test with Terraform
terraform plan
# Should show "No changes" or minimal changes
```

---

#### Step 4: If Versioning Didn't Help

**Use local backup:**

```bash
# Use pre-migration backup
aws s3 cp terraform.tfstate.pre-s3-migration-20261207-190740 \
  s3://cccp-amazon-terraform-state-463605761271/prod/terraform.tfstate

# Verify
terraform plan
```

---

## Scenario 4: Need to Return to Local Backend

### Reasons

- S3 service outage
- Troubleshooting backend issues
- Organizational policy change
- Testing local changes

### Migration Steps

#### Step 1: Download Current S3 State

```bash
cd d:\CCCP_Amazon\terraform

# Download latest state from S3
aws s3 cp s3://cccp-amazon-terraform-state-463605761271/prod/terraform.tfstate \
  terraform.tfstate

# Backup the download
Copy-Item terraform.tfstate terraform.tfstate.from-s3-$(Get-Date -Format "yyyyMMdd-HHmmss")
```

---

#### Step 2: Update Backend Configuration

**Edit:** `d:\CCCP_Amazon\terraform\versions.tf`

**Current (S3 backend):**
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

**Change to (local backend):**
```hcl
terraform {
  required_version = ">= 1.9.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.80"
    }
  }

  # backend "s3" {
  #   bucket       = "cccp-amazon-terraform-state-463605761271"
  #   key          = "prod/terraform.tfstate"
  #   region       = "ap-south-1"
  #   encrypt      = true
  #   use_lockfile = true
  # }
}
```

---

#### Step 3: Reconfigure Terraform

```bash
# Reconfigure to local backend
terraform init -reconfigure

# Expected output:
# Backend configuration changed!
# Terraform will now use local backend.
```

---

#### Step 4: Verify Local Backend

```bash
# Verify state is local
Get-Item terraform.tfstate

# Verify resource count
terraform state list | Measure-Object -Line
# Should be 45

# Verify no changes
terraform plan
# Should show "No changes"
```

---

#### Step 5: Document the Change

Create a note documenting:
- Why switched to local backend
- Date of switch
- How to switch back to S3 (reverse process)

---

#### Switching Back to S3

When ready to return to S3:

1. Uncomment backend "s3" block in versions.tf
2. Run: `terraform init -migrate-state`
3. Confirm migration when prompted
4. Verify: `terraform plan` (should show no changes)

---

## Scenario 5: S3 Bucket Access Issues

### Symptoms

- Error: "AccessDenied" when running terraform
- Unable to list bucket contents
- Unable to read/write state file
- IAM permission errors

### Recovery Steps

#### Step 1: Verify AWS Credentials

```bash
# Check current AWS identity
aws sts get-caller-identity

# Should show:
# User: yogeshwar-devops
# Account: 463605761271
```

**If wrong user:** Configure correct AWS profile

```bash
aws configure
# Or use: aws configure --profile <profile-name>
```

---

#### Step 2: Verify IAM Permissions

```bash
# Test bucket access
aws s3 ls s3://cccp-amazon-terraform-state-463605761271/

# Test object read
aws s3 cp s3://cccp-amazon-terraform-state-463605761271/prod/terraform.tfstate test-read.txt

# Test object write
echo "test" | Out-File test-write.txt
aws s3 cp test-write.txt s3://cccp-amazon-terraform-state-463605761271/test-write.txt
aws s3 rm s3://cccp-amazon-terraform-state-463605761271/test-write.txt
Remove-Item test-write.txt, test-read.txt
```

**Required Permissions:**
- s3:ListBucket
- s3:GetObject
- s3:PutObject
- s3:DeleteObject

---

#### Step 3: Check Bucket Policy

```bash
# View bucket policy
aws s3api get-bucket-policy \
  --bucket cccp-amazon-terraform-state-463605761271 \
  --query Policy \
  --output text | ConvertFrom-Json | ConvertTo-Json -Depth 10

# Verify HTTPS-only policy doesn't block legitimate access
```

---

#### Step 4: Temporary Workaround

**If IAM permissions can't be fixed immediately:**

1. Download state from S3 (using admin account)
2. Switch to local backend temporarily
3. Continue work locally
4. Fix IAM permissions
5. Switch back to S3 backend

---

## Scenario 6: State File Too Large

### Symptoms

- Slow terraform plan/apply operations
- S3 upload timeouts
- State file > 10 MB
- Many resources managed in single state

### Analysis

```bash
# Check current state file size
aws s3api head-object \
  --bucket cccp-amazon-terraform-state-463605761271 \
  --key prod/terraform.tfstate \
  --query ContentLength

# Count resources
terraform state list | Measure-Object -Line
```

**Current state:** ~93 KB (45 resources) - **HEALTHY**  
**Warning threshold:** > 1 MB  
**Critical threshold:** > 10 MB

### Prevention

- Use separate state files for different environments
- Split large modules into smaller ones
- Use terraform workspaces for isolation

### If State Becomes Too Large

**Consider state splitting (future - not needed now):**

```bash
# Move resources to separate state file
terraform state mv -state-out=new.tfstate aws_resource_name new_name

# Requires careful planning and coordination
```

---

## Scenario 7: Backend Configuration Errors

### Symptoms

- Error: "Failed to get existing workspaces"
- Error: "Backend initialization required"
- Terraform can't find state file
- Wrong bucket or key configured

### Common Mistakes

1. Typo in bucket name
2. Wrong region configured
3. Wrong key path
4. Missing backend configuration

### Fix Steps

#### Step 1: Verify Backend Configuration

**Check:** `terraform/versions.tf`

```hcl
backend "s3" {
  bucket       = "cccp-amazon-terraform-state-463605761271"  # Verify exact name
  key          = "prod/terraform.tfstate"                    # Verify path
  region       = "ap-south-1"                                # Verify region
  encrypt      = true
  use_lockfile = true
}
```

---

#### Step 2: Reinitialize Backend

```bash
# Remove backend configuration cache
Remove-Item -Recurse -Force .terraform\

# Reinitialize
terraform init

# Should download state from S3
```

---

#### Step 3: If Wrong Bucket/Key Was Used

**Find the correct state location:**

```bash
# List all state files in bucket
aws s3 ls s3://cccp-amazon-terraform-state-463605761271/ --recursive

# Download from correct location
aws s3 cp s3://cccp-amazon-terraform-state-463605761271/<correct-path> terraform.tfstate

# Update backend configuration to correct path
# Then: terraform init -reconfigure
```

---

## Prevention Best Practices

### 1. Regular Backups

**Automated (via S3 versioning):**
- ✅ Already enabled
- 90-day retention
- Automatic on every change

**Manual backups before major changes:**
```bash
# Before risky operations
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
aws s3 cp s3://cccp-amazon-terraform-state-463605761271/prod/terraform.tfstate \
  "terraform.tfstate.backup-$timestamp"
```

---

### 2. State Locking Discipline

**Always:**
- ✅ Use Terraform commands (never manual S3 edits)
- ✅ Let operations complete (don't Ctrl+C mid-apply)
- ✅ Coordinate with team before terraform apply

**Never:**
- ❌ Edit state files manually
- ❌ Run concurrent applies
- ❌ Kill terraform process mid-operation

---

### 3. Access Control

**IAM Principle: Least Privilege**
- Limit who can modify state
- Use IAM policies, not bucket policies
- Require MFA for production state access (future enhancement)

---

### 4. Monitoring

**Set up CloudWatch alerts (future):**
- State file modifications
- Failed S3 access attempts
- Unusual state file size changes

---

### 5. Documentation

**Keep updated:**
- This recovery guide
- Team contact information
- Recent changes to infrastructure
- Backup locations

---

### 6. Testing

**Regular disaster recovery drills:**
- Restore from S3 version history (quarterly)
- Switch to local backend and back (annually)
- Test force-unlock procedure
- Verify backup integrity

---

## Emergency Contacts

### Primary

**DevOps Team Lead:** [TO BE FILLED]  
**On-Call Engineer:** [TO BE FILLED]

### AWS Support

**Support Level:** [TO BE FILLED]  
**Case URL:** https://console.aws.amazon.com/support/home

### Documentation

**Main Docs:** d:\CCCP_Amazon\terraform\  
**This Guide:** S3-BACKEND-RECOVERY-GUIDE.md  
**Migration Report:** PHASE-7-S3-MIGRATION-REPORT.md

---

## Appendix: State File Anatomy

### Understanding Terraform State

**What's in the state file:**
- Resource IDs and ARNs
- Resource attributes and configurations
- Dependencies between resources
- Provider configurations
- Output values

**What's NOT in the state file:**
- Terraform configuration code (.tf files)
- Provider credentials
- Local-only data

### State File Structure

```json
{
  "version": 4,
  "terraform_version": "1.17.3",
  "serial": 123,
  "lineage": "unique-id",
  "resources": [
    {
      "type": "aws_vpc",
      "name": "main",
      "instances": [{...}]
    }
  ]
}
```

**Key Fields:**
- **version:** Terraform state format version
- **serial:** Increments on each change (conflict detection)
- **lineage:** Unique ID for this state file
- **resources:** Array of managed resources

---

## Appendix: S3 Versioning Deep Dive

### How Versioning Works

**Every PUT creates a new version:**
- Version ID: Unique identifier
- Last Modified: Timestamp
- Size: File size in bytes

**Delete creates a delete marker:**
- Not a real deletion
- Marks the object as "deleted"
- Previous versions remain accessible

### Listing Versions

```bash
aws s3api list-object-versions \
  --bucket cccp-amazon-terraform-state-463605761271 \
  --prefix prod/terraform.tfstate
```

### Downloading Specific Version

```bash
aws s3api get-object \
  --bucket cccp-amazon-terraform-state-463605761271 \
  --key prod/terraform.tfstate \
  --version-id <VERSION_ID> \
  output-file.tfstate
```

### Restoring Previous Version

**Method 1: Copy old version as new current**
```bash
aws s3api copy-object \
  --bucket cccp-amazon-terraform-state-463605761271 \
  --copy-source cccp-amazon-terraform-state-463605761271/prod/terraform.tfstate?versionId=<OLD_VERSION_ID> \
  --key prod/terraform.tfstate
```

**Method 2: Delete delete marker**
```bash
aws s3api delete-object \
  --bucket cccp-amazon-terraform-state-463605761271 \
  --key prod/terraform.tfstate \
  --version-id <DELETE_MARKER_ID>
```

---

## Checklist: Recovery Procedure Template

**Use this checklist during any recovery operation:**

- [ ] 1. Document the issue (symptoms, errors, timestamp)
- [ ] 2. Notify team (don't work alone on production)
- [ ] 3. Create backup of current state (even if corrupt)
- [ ] 4. Identify root cause
- [ ] 5. Choose recovery strategy
- [ ] 6. Test recovery in isolated environment (if possible)
- [ ] 7. Execute recovery steps
- [ ] 8. Verify terraform plan shows expected results
- [ ] 9. Run terraform apply if needed
- [ ] 10. Document what happened and how it was fixed
- [ ] 11. Update procedures to prevent recurrence

---

**Last Updated:** December 7, 2026  
**Next Review:** March 7, 2027 (quarterly)  
**Version:** 1.0
