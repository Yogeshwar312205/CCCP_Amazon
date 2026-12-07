# AWS Infrastructure Inventory

**Date:** December 7, 2026  
**Account:** 463605761271  
**Region:** ap-south-1 (Asia Pacific - Mumbai)  
**Management:** 100% Terraform-managed

---

## Inventory Summary

| Category | Count | Status |
|----------|-------|--------|
| **Total Resources** | 45 | ✅ All Operational |
| Managed Resources | 39 | ✅ Terraform-managed |
| Data Sources | 6 | ✅ Read-only queries |
| **By Service** | | |
| EC2 (Network) | 17 | ✅ VPC, Subnets, Security Groups |
| ELB (Load Balancing) | 8 | ✅ ALB, Target Groups, Listeners |
| ECS (Containers) | 6 | ✅ Cluster, Services, Repositories |
| RDS (Database) | 2 | ✅ MySQL Instance, Subnet Group |
| IAM (Identity) | 5 | ✅ Roles, Policies, OIDC |
| CloudWatch (Monitoring) | 2 | ✅ Log Groups |
| VPC Endpoints | 1 | ✅ S3 Gateway Endpoint |

---

## Network Infrastructure (17 Resources)

### VPC
```
Resource: aws_vpc.main
ID: vpc-0917e9782a133e9df
CIDR: 10.0.0.0/16
DNS Support: Enabled
DNS Hostnames: Enabled
State: available
Terraform: ✅ Managed
```

### Subnets (4)

#### Public Subnets
```
1. Public Subnet 1
   Resource: aws_subnet.public_1
   ID: subnet-0edf212ff0ecede80
   CIDR: 10.0.0.0/20
   AZ: ap-south-1a
   Auto-assign Public IP: Yes
   Terraform: ✅ Managed

2. Public Subnet 2
   Resource: aws_subnet.public_2
   ID: subnet-01bbd4a84d9636351
   CIDR: 10.0.16.0/20
   AZ: ap-south-1b
   Auto-assign Public IP: Yes
   Terraform: ✅ Managed
```

#### Private Subnets
```
3. Private Subnet 1
   Resource: aws_subnet.private_1
   ID: subnet-038a7dc18476ef1f3
   CIDR: 10.0.128.0/20
   AZ: ap-south-1a
   Auto-assign Public IP: No
   Terraform: ✅ Managed

4. Private Subnet 2
   Resource: aws_subnet.private_2
   ID: subnet-01d11e8635473215c
   CIDR: 10.0.144.0/20
   AZ: ap-south-1b
   Auto-assign Public IP: No
   Terraform: ✅ Managed
```

### Internet Gateway
```
Resource: aws_internet_gateway.main
ID: (AWS-managed)
Attachment: vpc-0917e9782a133e9df
State: available
Terraform: ✅ Managed
```

### Route Tables (3)

```
1. Public Route Table
   Resource: aws_route_table.public
   Routes:
   - 10.0.0.0/16 → local
   - 0.0.0.0/0 → Internet Gateway
   Associations: 2 public subnets
   Terraform: ✅ Managed

2. Private Route Table 1
   Resource: aws_route_table.private_1
   Routes:
   - 10.0.0.0/16 → local
   Associations: Private subnet 1
   Terraform: ✅ Managed

3. Private Route Table 2
   Resource: aws_route_table.private_2
   Routes:
   - 10.0.0.0/16 → local
   Associations: Private subnet 2
   Terraform: ✅ Managed
```

### Security Groups (3)

```
1. ALB Security Group
   Resource: aws_security_group.alb
   ID: sg-0afb251298ff5b3bf
   Name: CCCP-Amazon-ALB-SG
   VPC: vpc-0917e9782a133e9df
   Ingress:
   - Port 80 (HTTP) from 0.0.0.0/0
   Egress:
   - All traffic to 0.0.0.0/0
   Terraform: ✅ Managed

2. ECS Security Group
   Resource: aws_security_group.ecs
   ID: sg-02d3fa43801dbce95
   Name: CCCP-Amazon-ECS-SG
   VPC: vpc-0917e9782a133e9df
   Ingress:
   - Port 80 from ALB Security Group
   - Port 5000 from ALB Security Group
   Egress:
   - All traffic to 0.0.0.0/0
   Terraform: ✅ Managed

3. RDS Security Group
   Resource: aws_security_group.rds
   ID: sg-00ff9c29d6730199b
   Name: CCCP-Amazon-RDS-SG
   VPC: vpc-0917e9782a133e9df
   Ingress:
   - Port 3306 (MySQL) from ECS Security Group
   Egress:
   - All traffic to 0.0.0.0/0
   Terraform: ✅ Managed
```

### VPC Endpoint
```
Resource: aws_vpc_endpoint.s3
ID: vpce-0abbbe58c2b1995ab
Type: Gateway
Service: com.amazonaws.ap-south-1.s3
VPC: vpc-0917e9782a133e9df
Route Tables: All 3 route tables
Policy: Allow all S3 actions
Terraform: ✅ Managed
```

---

## Load Balancing (8 Resources)

### Application Load Balancer
```
Resource: aws_lb.main
Name: CCCP-Amazon-ALB
ARN: arn:aws:elasticloadbalancing:ap-south-1:463605761271:loadbalancer/app/CCCP-Amazon-ALB/58852597e80a73bc
DNS: CCCP-Amazon-ALB-775750234.ap-south-1.elb.amazonaws.com
Scheme: internet-facing
IP Address Type: ipv4
Subnets: 2 public subnets (multi-AZ)
Security Groups: ALB Security Group
State: active
Terraform: ✅ Managed
```

### Target Groups (2)

```
1. Frontend Target Group
   Resource: aws_lb_target_group.frontend
   Name: CCCP-Amazon-Frontend-TG
   Port: 80
   Protocol: HTTP
   Target Type: IP (Fargate)
   VPC: vpc-0917e9782a133e9df
   Health Check:
   - Path: /
   - Port: traffic-port
   - Protocol: HTTP
   - Interval: 30s
   - Timeout: 5s
   - Healthy Threshold: 2
   - Unhealthy Threshold: 2
   Deregistration Delay: 30s
   Terraform: ✅ Managed

2. Backend Target Group
   Resource: aws_lb_target_group.backend
   Name: CCCP-Amazon-Backend-TG
   Port: 5000
   Protocol: HTTP
   Target Type: IP (Fargate)
   VPC: vpc-0917e9782a133e9df
   Health Check:
   - Path: /api/v1/health
   - Port: traffic-port
   - Protocol: HTTP
   - Interval: 30s
   - Timeout: 5s
   - Healthy Threshold: 2
   - Unhealthy Threshold: 2
   Deregistration Delay: 30s
   Terraform: ✅ Managed
```

### Listeners (1)
```
Resource: aws_lb_listener.http
ARN: arn:aws:elasticloadbalancing:ap-south-1:463605761271:listener/app/CCCP-Amazon-ALB/58852597e80a73bc/41d9d84ec0cc5016
Load Balancer: CCCP-Amazon-ALB
Port: 80
Protocol: HTTP
Default Action: Forward to Frontend Target Group
Terraform: ✅ Managed
```

### Listener Rules (2)

```
1. API Routing Rule
   Resource: aws_lb_listener_rule.api
   ARN: arn:aws:elasticloadbalancing:ap-south-1:463605761271:listener-rule/...
   Priority: 100
   Condition: Path pattern /api/*
   Action: Forward to Backend Target Group
   Terraform: ✅ Managed

2. Uploads Routing Rule
   Resource: aws_lb_listener_rule.uploads
   ARN: arn:aws:elasticloadbalancing:ap-south-1:463605761271:listener-rule/...
   Priority: 200
   Condition: Path pattern /uploads/*
   Action: Forward to Backend Target Group
   Terraform: ✅ Managed
```

---

## Container Services (6 Resources)

### ECS Cluster
```
Resource: aws_ecs_cluster.main
Name: CCCP-Amazon-Cluster
ARN: arn:aws:ecs:ap-south-1:463605761271:cluster/CCCP-Amazon-Cluster
Status: ACTIVE
Registered Container Instances: 0 (Fargate)
Running Tasks: 0 (desired count is 0)
Active Services: 2
Capacity Providers: FARGATE, FARGATE_SPOT
Default Strategy: FARGATE (weight: 1, base: 1)
Terraform: ✅ Managed
```

### ECS Services (2)

```
1. Frontend Service
   Resource: aws_ecs_service.frontend
   Name: CCCP-Amazon-Frontend-service
   ARN: arn:aws:ecs:ap-south-1:463605761271:service/CCCP-Amazon-Cluster/CCCP-Amazon-Frontend-service
   Launch Type: FARGATE
   Desired Count: 0
   Running Count: 0
   Platform Version: LATEST
   Task Definition: Managed by GitHub Actions
   Network:
   - Subnets: 2 private subnets
   - Security Groups: ECS Security Group
   - Assign Public IP: No
   Load Balancer:
   - Target Group: Frontend Target Group
   - Container: cccp-amazon-client
   - Port: 80
   Terraform: ✅ Managed (service only, not task definition)

2. Backend Service
   Resource: aws_ecs_service.backend
   Name: CCCP-Amazon-Backend-service-qd0nfiny
   ARN: arn:aws:ecs:ap-south-1:463605761271:service/CCCP-Amazon-Cluster/CCCP-Amazon-Backend-service-qd0nfiny
   Launch Type: FARGATE
   Desired Count: 0
   Running Count: 0
   Platform Version: LATEST
   Task Definition: Managed by GitHub Actions
   Network:
   - Subnets: 2 private subnets
   - Security Groups: ECS Security Group
   - Assign Public IP: No
   Load Balancer:
   - Target Group: Backend Target Group
   - Container: cccp-amazon-server
   - Port: 5000
   Terraform: ✅ Managed (service only, not task definition)
```

### ECR Repositories (2)

```
1. Frontend Repository
   Resource: aws_ecr_repository.frontend
   Name: cccp-amazon-client
   URI: 463605761271.dkr.ecr.ap-south-1.amazonaws.com/cccp-amazon-client
   Registry ID: 463605761271
   Image Scanning: Enabled on push
   Image Tag Mutability: MUTABLE
   Encryption: AES256
   Lifecycle Policy: Keep last 10 images
   Terraform: ✅ Managed

2. Backend Repository
   Resource: aws_ecr_repository.backend
   Name: cccp-amazon-server
   URI: 463605761271.dkr.ecr.ap-south-1.amazonaws.com/cccp-amazon-server
   Registry ID: 463605761271
   Image Scanning: Enabled on push
   Image Tag Mutability: MUTABLE
   Encryption: AES256
   Lifecycle Policy: Keep last 10 images
   Terraform: ✅ Managed
```

---

## Database (2 Resources)

### RDS MySQL Instance
```
Resource: aws_db_instance.main
Identifier: cccp-amazon-mysql
ARN: arn:aws:rds:ap-south-1:463605761271:db:cccp-amazon-mysql
Engine: mysql
Engine Version: 8.4.9
Instance Class: db.t4g.micro
vCPUs: 2
Memory: 1 GB
Storage:
- Type: gp3
- Allocated: 20 GB
- Max Autoscaling: 1000 GB
- IOPS: 3000 (baseline)
- Throughput: 125 MB/s
Multi-AZ: Disabled
Backup:
- Automated: Yes
- Retention: 1 day
- Window: 03:00-04:00 UTC
- Final Snapshot: Skipped (Terraform managed)
Maintenance:
- Window: Sun 04:00-05:00 UTC
- Auto Minor Version Upgrade: Enabled
Network:
- VPC: vpc-0917e9782a133e9df
- Subnet Group: cccp-amazon-db-subnet-group
- Security Group: RDS Security Group
- Public Access: Disabled
- Availability Zone: ap-south-1a
Endpoint: cccp-amazon-mysql.xxxxx.ap-south-1.rds.amazonaws.com:3306
Status: available
Deletion Protection: Disabled (Terraform managed)
Terraform: ✅ Managed
```

### Database Subnet Group
```
Resource: aws_db_subnet_group.main
Name: cccp-amazon-db-subnet-group
Description: Database subnet group for CCCP Amazon
VPC: vpc-0917e9782a133e9df
Subnets: 2 private subnets (multi-AZ capable)
- subnet-038a7dc18476ef1f3 (ap-south-1a)
- subnet-01d11e8635473215c (ap-south-1b)
Status: Complete
Terraform: ✅ Managed
```

---

## IAM and Security (5 Resources)

### IAM Roles (2)

```
1. ECS Task Execution Role
   Resource: aws_iam_role.ecs_task_execution
   Name: CCCP-Amazon-ECS-TaskExecutionRole
   ARN: arn:aws:iam::463605761271:role/CCCP-Amazon-ECS-TaskExecutionRole
   Description: Allows ECS tasks to call AWS services
   Assume Role Policy: ecs-tasks.amazonaws.com
   Managed Policies:
   - AmazonECSTaskExecutionRolePolicy
   Created: AWS managed creation
   Last Used: Recently (ECS services)
   Terraform: ✅ Managed

2. GitHub Actions Role
   Resource: aws_iam_role.github_actions
   Name: CCCP-Amazon-GitHubActions-Role
   ARN: arn:aws:iam::463605761271:role/CCCP-Amazon-GitHubActions-Role
   Description: OIDC role for GitHub Actions CI/CD
   Assume Role Policy: GitHub OIDC (token.actions.githubusercontent.com)
   Trust Conditions:
   - Audience: sts.amazonaws.com
   - Subject: repo:Yogeshwar312205@195626097/CCCP_Amazon@1401499902:ref:refs/heads/main
   Managed Policies:
   - AdministratorAccess (temporary - to be replaced)
   Session Duration: 1 hour
   Created: October 5, 2026
   Last Used: October 28, 2026
   Terraform: ✅ Managed
```

### OIDC Provider
```
Resource: aws_iam_openid_connect_provider.github
Provider ARN: arn:aws:iam::463605761271:oidc-provider/token.actions.githubusercontent.com
Provider URL: https://token.actions.githubusercontent.com
Client ID List: sts.amazonaws.com
Thumbprint: ab9d0263244dd0326eb67015705a667e79cfe998
Created: October 5, 2026
Terraform: ✅ Managed
```

### IAM Policy Attachments (2)

```
1. ECS Task Execution Policy Attachment
   Resource: aws_iam_role_policy_attachment.ecs_task_execution
   Role: CCCP-Amazon-ECS-TaskExecutionRole
   Policy: arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy
   Terraform: ✅ Managed

2. GitHub Actions Admin Policy Attachment
   Resource: aws_iam_role_policy_attachment.github_actions_admin
   Role: CCCP-Amazon-GitHubActions-Role
   Policy: arn:aws:iam::aws:policy/AdministratorAccess
   Note: Temporary - to be replaced with least-privilege policies
   Terraform: ✅ Managed
```

---

## Monitoring (2 Resources)

### CloudWatch Log Groups

```
1. Frontend Log Group
   Resource: aws_cloudwatch_log_group.frontend
   Name: /ecs/cccp-amazon-client
   Retention: Never expire (configurable)
   Stored Bytes: Varies
   Metric Filters: None
   Subscriptions: None
   Terraform: ✅ Managed

2. Backend Log Group
   Resource: aws_cloudwatch_log_group.backend
   Name: /ecs/cccp-amazon-server
   Retention: Never expire (configurable)
   Stored Bytes: Varies
   Metric Filters: None
   Subscriptions: None
   Terraform: ✅ Managed
```

---

## Data Sources (6 Resources)

**Read-Only Queries (Not Created by Terraform):**

```
1. data.aws_availability_zones.available
   Purpose: Query available AZs in region
   Used By: Subnet placement

2. data.aws_caller_identity.current
   Purpose: Get current AWS account ID
   Used By: Resource naming, ARN construction

3. data.aws_region.current
   Purpose: Get current AWS region
   Used By: Resource configuration

4. data.aws_vpc_endpoint_service.s3
   Purpose: Get S3 VPC endpoint service details
   Used By: VPC endpoint configuration

5. data.aws_iam_policy.ecs_task_execution_role_policy
   Purpose: Reference AWS-managed ECS policy
   Used By: IAM role attachment

6. data.aws_iam_policy.admin_access
   Purpose: Reference AWS-managed admin policy
   Used By: GitHub Actions role (temporary)
```

---

## External Dependencies

### S3 Bucket (Terraform State)
```
Bucket: cccp-amazon-terraform-state-463605761271
Region: ap-south-1
Purpose: Terraform remote state storage
Versioning: Enabled (6 versions)
Encryption: AES256 (SSE-S3)
Public Access: Blocked (all 4 blocks)
Policy: HTTPS-only enforced
Lifecycle: 90-day noncurrent version expiration
Management: Terraform bootstrap (separate state)
State File: terraform.tfstate (95,084 bytes)
Terraform: ✅ Managed by bootstrap/
```

### Non-Terraform Managed Resources

**CodeBuild Role (Pre-existing):**
```
Name: codebuild-CCCP-Amazon-CodeBuild-service-role
Purpose: Legacy CodeBuild service (not in use)
Status: Exists but not Terraform-managed
Action: No action required (not interfering)
```

---

## Resource Dependencies

### Critical Dependencies

```
VPC → Subnets → Security Groups → ALB/ECS/RDS
├── Internet Gateway → Public Route Table → Public Subnets → ALB
├── Private Subnets → ECS Services
└── Private Subnets → RDS Database

ALB → Target Groups → ECS Services
├── ALB Listener → Listener Rules → Target Groups
└── Target Groups → ECS Service Load Balancer Configuration

ECS Cluster → ECS Services → Task Definitions (GitHub Actions)
├── Task Execution Role → ECS Services
└── ECR Repositories → Task Definitions

RDS → Database Subnet Group → Private Subnets
└── RDS Security Group → ECS Security Group

GitHub OIDC Provider → GitHub Actions Role
└── Used by GitHub Actions CI/CD
```

---

## Cost Breakdown (Estimated Monthly)

| Resource | Configuration | Estimated Cost |
|----------|--------------|----------------|
| **VPC** | | |
| VPC, Subnets, IGW, Route Tables | Standard | $0 (free) |
| VPC Endpoint (S3 Gateway) | Gateway type | $0 (free) |
| **Compute** | | |
| ECS Fargate (0 tasks) | Standby | $0 |
| ECS Fargate (2 tasks @ 0.25 vCPU, 0.5 GB) | If running | ~$10/month |
| **Load Balancing** | | |
| Application Load Balancer | 1 ALB | ~$18/month |
| ALB Data Processing | Minimal | ~$1/month |
| **Database** | | |
| RDS db.t4g.micro (Single-AZ) | 20 GB gp3 | ~$15/month |
| RDS Backup Storage | 1-day retention | Included |
| **Storage** | | |
| S3 (Terraform state) | <1 GB | <$0.10/month |
| ECR (Container images) | <10 GB | ~$1/month |
| **Monitoring** | | |
| CloudWatch Logs | <5 GB/month | ~$2.50/month |
| **Total (Services Off)** | | **~$37.60/month** |
| **Total (Services Running)** | | **~$47.60/month** |

**Notes:**
- ECS desired count currently 0 (services on standby)
- Actual costs vary based on usage, data transfer, and running time
- Multi-AZ RDS would add ~100% to database cost
- NAT Gateway would add ~$32/month if added

---

## Maintenance Windows

### RDS Maintenance
- Window: Sunday 04:00-05:00 UTC (09:30-10:30 IST)
- Auto Minor Version Upgrade: Enabled
- Impact: Possible database restart

### RDS Backup
- Window: 03:00-04:00 UTC (08:30-09:30 IST)
- Retention: 1 day
- Impact: Minimal (I/O increase)

---

## Compliance and Tags

### Common Tags on All Resources

```
Project: CCCP-Amazon
Environment: production
ManagedBy: Terraform
Terraform: true
Owner: DevOps-Team (where applicable)
```

### Resource Naming Convention

```
Pattern: CCCP-Amazon-<Service>-<Type>-<Suffix>

Examples:
- CCCP-Amazon-ALB (Load Balancer)
- CCCP-Amazon-Frontend-TG (Target Group)
- CCCP-Amazon-ECS-SG (Security Group)
- CCCP-Amazon-Cluster (ECS Cluster)
- cccp-amazon-client (Repository - lowercase)
- cccp-amazon-mysql (Database - lowercase)
```

---

## Disaster Recovery

### RDS Recovery Point Objective (RPO)

- Automated Backups: 5 minutes (transaction log)
- Manual Snapshots: Point-in-time of snapshot
- Current RPO: Up to 5 minutes of data loss

### RDS Recovery Time Objective (RTO)

- Automated Restore: 10-30 minutes (depends on size)
- Manual Snapshot Restore: 10-30 minutes
- Multi-AZ Failover: 1-2 minutes (if enabled)
- Current RTO: 10-30 minutes

### Terraform State Recovery

- S3 Versioning: 6 versions available
- Local Backups: 11 backup files
- Recovery Time: < 5 minutes
- RPO: Last terraform apply

---

**Last Updated:** December 7, 2026  
**Inventory Version:** 1.0  
**Total Managed Resources:** 39  
**All Systems:** ✅ Operational
