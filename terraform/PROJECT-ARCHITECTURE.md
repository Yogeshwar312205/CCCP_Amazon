# CCCP Amazon E-Commerce Platform - Architecture Documentation

**Date:** December 7, 2026  
**Version:** 1.0  
**Status:** Production

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Architecture Diagram](#architecture-diagram)
3. [Infrastructure Components](#infrastructure-components)
4. [Network Architecture](#network-architecture)
5. [Application Architecture](#application-architecture)
6. [Security Architecture](#security-architecture)
7. [Data Architecture](#data-architecture)
8. [DevOps Architecture](#devops-architecture)
9. [Scalability and High Availability](#scalability-and-high-availability)
10. [Cost Optimization](#cost-optimization)

---

## System Overview

CCCP Amazon is a full-stack e-commerce platform built on AWS using Infrastructure as Code (Terraform). The platform provides complete e-commerce functionality including product catalog, shopping cart, order management, and admin dashboard.

### Technology Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite, TailwindCSS, Redux Toolkit |
| **Backend** | Node.js, Express.js, REST API |
| **Database** | MySQL 8.4.9 on Amazon RDS |
| **Container Runtime** | AWS ECS Fargate |
| **Container Registry** | Amazon ECR |
| **Load Balancer** | Application Load Balancer (ALB) |
| **Infrastructure** | Terraform 1.17.3 |
| **CI/CD** | GitHub Actions with OIDC |
| **Monitoring** | CloudWatch Logs |

### Key Metrics

- **Resources Managed:** 39 AWS resources via Terraform
- **Availability Zones:** 2 (ap-south-1a, ap-south-1b)
- **Network:** VPC with public/private subnets
- **Services:** 2 containerized microservices (frontend + backend)
- **Region:** Asia Pacific (Mumbai) - ap-south-1

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                            Internet                                  │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             │ HTTPS
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   Application Load Balancer                          │
│                     (CCCP-Amazon-ALB)                                │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │  Listener: HTTP:80                                         │    │
│  │  ├─ Rule: /* → Frontend Target Group                       │    │
│  │  ├─ Rule: /api/* → Backend Target Group                    │    │
│  │  └─ Rule: /uploads/* → Backend Target Group                │    │
│  └────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
                             │
                 ┌───────────┴───────────┐
                 │                       │
                 ▼                       ▼
┌──────────────────────────┐  ┌──────────────────────────┐
│  Frontend Target Group   │  │  Backend Target Group    │
│  Port: 80                │  │  Port: 5000              │
│  Health: /               │  │  Health: /api/v1/health  │
└──────────┬───────────────┘  └────────┬─────────────────┘
           │                           │
           │                           │
┌──────────────────────────────────────────────────────────────────────┐
│                      Amazon VPC (10.0.0.0/16)                        │
│                                                                       │
│  ┌────────────────────────── Public Subnets ──────────────────────┐ │
│  │                                                                 │ │
│  │  ┌─────────────────────┐       ┌─────────────────────┐        │ │
│  │  │  Public Subnet 1    │       │  Public Subnet 2    │        │ │
│  │  │  10.0.0.0/20        │       │  10.0.16.0/20       │        │ │
│  │  │  ap-south-1a        │       │  ap-south-1b        │        │ │
│  │  │                     │       │                     │        │ │
│  │  │  - ALB              │       │  - ALB              │        │ │
│  │  │  - Internet Gateway │       │  - Internet Gateway │        │ │
│  │  └─────────────────────┘       └─────────────────────┘        │ │
│  │                                                                 │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                       │
│  ┌────────────────────────── Private Subnets ─────────────────────┐ │
│  │                                                                 │ │
│  │  ┌─────────────────────┐       ┌─────────────────────┐        │ │
│  │  │  Private Subnet 1   │       │  Private Subnet 2   │        │ │
│  │  │  10.0.128.0/20      │       │  10.0.144.0/20      │        │ │
│  │  │  ap-south-1a        │       │  ap-south-1b        │        │ │
│  │  │                     │       │                     │        │ │
│  │  │  ECS Fargate:       │       │  ECS Fargate:       │        │ │
│  │  │  - Frontend (0)     │       │  - Frontend (0)     │        │ │
│  │  │  - Backend (0)      │       │  - Backend (0)      │        │ │
│  │  │                     │       │                     │        │ │
│  │  │  RDS MySQL:         │       │  RDS MySQL:         │        │ │
│  │  │  - Primary DB       │       │  - Standby (future) │        │ │
│  │  └─────────────────────┘       └─────────────────────┘        │ │
│  │                                                                 │ │
│  │  VPC Endpoint: S3 (Gateway)                                    │ │
│  │  - Allows private access to S3 without NAT                     │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                       │
└───────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                        External Services                             │
├─────────────────────────────────────────────────────────────────────┤
│  Amazon ECR                                                          │
│  ├─ cccp-amazon-client (Frontend container images)                  │
│  └─ cccp-amazon-server (Backend container images)                   │
│                                                                      │
│  Amazon S3                                                           │
│  └─ cccp-amazon-terraform-state-463605761271                        │
│     (Terraform state storage)                                        │
│                                                                      │
│  CloudWatch Logs                                                     │
│  ├─ /ecs/cccp-amazon-client                                         │
│  └─ /ecs/cccp-amazon-server                                         │
│                                                                      │
│  GitHub Actions (CI/CD)                                              │
│  └─ OIDC Authentication → IAM Role                                   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Infrastructure Components

### 1. Network Infrastructure (17 resources)

#### VPC
- **Resource:** `aws_vpc.main`
- **CIDR:** 10.0.0.0/16
- **DNS Support:** Enabled
- **DNS Hostnames:** Enabled

#### Subnets (4)
| Subnet | CIDR | AZ | Type | Purpose |
|--------|------|----|----|---------|
| Public 1 | 10.0.0.0/20 | ap-south-1a | Public | ALB, NAT Gateway (future) |
| Public 2 | 10.0.16.0/20 | ap-south-1b | Public | ALB (redundancy) |
| Private 1 | 10.0.128.0/20 | ap-south-1a | Private | ECS services, RDS primary |
| Private 2 | 10.0.144.0/20 | ap-south-1b | Private | ECS services, RDS standby |

#### Internet Gateway
- **Resource:** `aws_internet_gateway.main`
- **Attachment:** VPC
- **Purpose:** Public internet access for ALB

#### Route Tables (3)
1. **Public Route Table**
   - Default route: 0.0.0.0/0 → Internet Gateway
   - Associated with: Public subnets

2. **Private Route Table 1** (ap-south-1a)
   - Local routes only (no internet)
   - Associated with: Private subnet 1

3. **Private Route Table 2** (ap-south-1b)
   - Local routes only (no internet)
   - Associated with: Private subnet 2

#### VPC Endpoints (1)
- **Type:** Gateway endpoint for S3
- **Purpose:** Private access to S3 (Terraform state, future uploads)
- **Cost:** Free

#### Security Groups (3)

1. **ALB Security Group** (`sg-0afb251298ff5b3bf`)
   ```
   Ingress:
   - Port 80 (HTTP) from 0.0.0.0/0
   
   Egress:
   - All traffic to 0.0.0.0/0
   ```

2. **ECS Security Group** (`sg-02d3fa43801dbce95`)
   ```
   Ingress:
   - Port 80 from ALB Security Group
   - Port 5000 from ALB Security Group
   
   Egress:
   - All traffic to 0.0.0.0/0
   ```

3. **RDS Security Group** (`sg-00ff9c29d6730199b`)
   ```
   Ingress:
   - Port 3306 (MySQL) from ECS Security Group
   
   Egress:
   - All traffic to 0.0.0.0/0
   ```

### 2. Load Balancing (8 resources)

#### Application Load Balancer
- **Resource:** `aws_lb.main`
- **Name:** CCCP-Amazon-ALB
- **Scheme:** Internet-facing
- **Subnets:** 2 public subnets (multi-AZ)
- **Security Group:** ALB Security Group
- **DNS:** CCCP-Amazon-ALB-775750234.ap-south-1.elb.amazonaws.com

#### Target Groups (2)

1. **Frontend Target Group**
   - Port: 80
   - Protocol: HTTP
   - Target Type: IP (Fargate)
   - Health Check: GET / (HTTP 200)
   - Deregistration Delay: 30 seconds

2. **Backend Target Group**
   - Port: 5000
   - Protocol: HTTP
   - Target Type: IP (Fargate)
   - Health Check: GET /api/v1/health (HTTP 200)
   - Deregistration Delay: 30 seconds

#### Listeners (1)
- **Port:** 80 (HTTP)
- **Default Action:** Forward to Frontend Target Group

#### Listener Rules (2)
1. **API Traffic:** `/api/*` → Backend Target Group (Priority: 100)
2. **Upload Traffic:** `/uploads/*` → Backend Target Group (Priority: 200)
3. **Default:** `/*` → Frontend Target Group (implicit)

### 3. Compute (6 resources)

#### ECS Cluster
- **Resource:** `aws_ecs_cluster.main`
- **Name:** CCCP-Amazon-Cluster
- **Capacity Providers:** FARGATE, FARGATE_SPOT
- **Default Strategy:** FARGATE (weight: 1, base: 1)

#### ECS Services (2)

1. **Frontend Service**
   - **Name:** CCCP-Amazon-Frontend-service
   - **Launch Type:** FARGATE
   - **Desired Count:** 0 (controlled by Terraform)
   - **Subnets:** 2 private subnets
   - **Security Group:** ECS Security Group
   - **Target Group:** Frontend Target Group
   - **Task Definition:** Managed separately (GitHub Actions)

2. **Backend Service**
   - **Name:** CCCP-Amazon-Backend-service-qd0nfiny
   - **Launch Type:** FARGATE
   - **Desired Count:** 0 (controlled by Terraform)
   - **Subnets:** 2 private subnets
   - **Security Group:** ECS Security Group
   - **Target Group:** Backend Target Group
   - **Task Definition:** Managed separately (GitHub Actions)

**Note:** Task definitions are managed by GitHub Actions CI/CD, not Terraform. This allows application deployments without Terraform changes.

#### ECR Repositories (2)

1. **Frontend Repository**
   - **Name:** cccp-amazon-client
   - **Scan on Push:** Enabled
   - **Image Tag Mutability:** MUTABLE
   - **Lifecycle Policy:** Keep only 10 recent images

2. **Backend Repository**
   - **Name:** cccp-amazon-server
   - **Scan on Push:** Enabled
   - **Image Tag Mutability:** MUTABLE
   - **Lifecycle Policy:** Keep only 10 recent images

### 4. Database (2 resources)

#### RDS MySQL Instance
- **Resource:** `aws_db_instance.main`
- **Identifier:** cccp-amazon-mysql
- **Engine:** MySQL 8.4.9
- **Instance Class:** db.t4g.micro
- **Storage:** 20 GB (gp3), autoscaling to 1000 GB
- **Multi-AZ:** Disabled (future enhancement)
- **Backup Retention:** 1 day
- **Deletion Protection:** Disabled (Terraform managed)
- **Skip Final Snapshot:** True (Terraform managed)
- **Subnet Group:** cccp-amazon-db-subnet-group
- **Security Group:** RDS Security Group

**Network Isolation:**
- Deployed in private subnets only
- Accessible only from ECS security group
- No public access

#### Database Subnet Group
- **Resource:** `aws_db_subnet_group.main`
- **Name:** cccp-amazon-db-subnet-group
- **Subnets:** 2 private subnets (multi-AZ)

### 5. IAM and Security (5 resources)

#### ECS Task Execution Role
- **Resource:** `aws_iam_role.ecs_task_execution`
- **Name:** CCCP-Amazon-ECS-TaskExecutionRole
- **Purpose:** Allows ECS tasks to pull images from ECR and write logs
- **Managed Policy:** AmazonECSTaskExecutionRolePolicy
- **Trust:** ecs-tasks.amazonaws.com

#### GitHub Actions OIDC Role
- **Resource:** `aws_iam_role.github_actions`
- **Name:** CCCP-Amazon-GitHubActions-Role
- **Purpose:** GitHub Actions CI/CD authentication
- **Policy:** AdministratorAccess (temporary - to be replaced)
- **Trust:** GitHub OIDC provider, specific repository
- **Session Duration:** 1 hour

**Trust Policy:**
```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": {
      "Federated": "arn:aws:iam::463605761271:oidc-provider/token.actions.githubusercontent.com"
    },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
        "token.actions.githubusercontent.com:sub": "repo:Yogeshwar312205@195626097/CCCP_Amazon@1401499902:ref:refs/heads/main"
      }
    }
  }]
}
```

#### OIDC Provider
- **Resource:** `aws_iam_openid_connect_provider.github`
- **URL:** https://token.actions.githubusercontent.com
- **Client ID:** sts.amazonaws.com
- **Purpose:** Federated authentication for GitHub Actions
- **Benefits:** No long-lived AWS credentials in GitHub

### 6. Monitoring (2 resources)

#### CloudWatch Log Groups

1. **Frontend Logs**
   - **Resource:** `aws_cloudwatch_log_group.frontend`
   - **Name:** /ecs/cccp-amazon-client
   - **Retention:** Never expire (configurable)

2. **Backend Logs**
   - **Resource:** `aws_cloudwatch_log_group.backend`
   - **Name:** /ecs/cccp-amazon-server
   - **Retention:** Never expire (configurable)

---

## Network Architecture

### IP Address Allocation

```
VPC: 10.0.0.0/16 (65,536 IP addresses)

├── Public Subnets (32,768 IPs available)
│   ├── Public Subnet 1: 10.0.0.0/20 (4,096 IPs) - ap-south-1a
│   │   Reserved: 10.0.0.0 - 10.0.0.3 (AWS reserved)
│   │   Usable: 10.0.0.4 - 10.0.15.254 (4,091 IPs)
│   │
│   └── Public Subnet 2: 10.0.16.0/20 (4,096 IPs) - ap-south-1b
│       Reserved: 10.0.16.0 - 10.0.16.3 (AWS reserved)
│       Usable: 10.0.16.4 - 10.0.31.254 (4,091 IPs)
│
└── Private Subnets (32,768 IPs available)
    ├── Private Subnet 1: 10.0.128.0/20 (4,096 IPs) - ap-south-1a
    │   Reserved: 10.0.128.0 - 10.0.128.3 (AWS reserved)
    │   Usable: 10.0.128.4 - 10.0.143.254 (4,091 IPs)
    │
    └── Private Subnet 2: 10.0.144.0/20 (4,096 IPs) - ap-south-1b
        Reserved: 10.0.144.0 - 10.0.144.3 (AWS reserved)
        Usable: 10.0.144.4 - 10.0.159.254 (4,091 IPs)

Reserved for Future Use:
├── 10.0.32.0/19 - 10.0.63.255 (8,192 IPs)
├── 10.0.64.0/18 - 10.0.127.255 (16,384 IPs)
└── 10.0.160.0/19 - 10.0.255.255 (24,576 IPs)
```

### Traffic Flow

#### User Request Flow

```
1. User Browser
   ↓ (HTTPS - terminated at ALB)
   
2. Application Load Balancer (Public Subnet)
   ├─ Security: ALB Security Group
   ├─ Port: 80 (HTTP)
   └─ Health Checks: Every 30s
   
3. Path-Based Routing
   ├─ /* → Frontend Target Group
   ├─ /api/* → Backend Target Group
   └─ /uploads/* → Backend Target Group
   
4. ECS Fargate Tasks (Private Subnet)
   ├─ Security: ECS Security Group
   ├─ Frontend: React SPA (Port 80)
   └─ Backend: Node.js API (Port 5000)
   
5. Database (Private Subnet)
   ├─ Security: RDS Security Group
   ├─ Port: 3306
   └─ Access: From ECS only
```

#### Outbound Internet Access

**Current:** No NAT Gateway (cost optimization)

**Impact:**
- ECS tasks cannot initiate outbound internet connections
- ECR image pulls work via VPC endpoint
- Database updates/patches manual only

**Future Enhancement:**
- Add NAT Gateway in public subnets for outbound access
- Estimated cost: ~$32/month + data transfer

#### S3 Access

**Via VPC Endpoint (Gateway):**
- Private connectivity to S3
- No internet gateway required
- No data transfer charges for S3 access
- Used for: Terraform state, future file uploads

---

## Application Architecture

### Frontend (React SPA)

**Technology:**
- React 18
- Vite (build tool)
- Redux Toolkit (state management)
- TailwindCSS (styling)
- React Router (routing)

**Container:**
- Base Image: nginx:alpine
- Port: 80
- Deployment: ECS Fargate
- Build: Multi-stage Docker build

**Features:**
- Product browsing and search
- Shopping cart management
- User authentication
- Order tracking
- Admin dashboard
- Wishlist management

### Backend (Node.js API)

**Technology:**
- Node.js 20
- Express.js
- MySQL2 (database driver)
- JWT authentication
- Multer (file uploads)

**Container:**
- Base Image: node:20-alpine
- Port: 5000
- Deployment: ECS Fargate
- Health Check: /api/v1/health

**API Endpoints:**
```
/api/v1/health          - Health check
/api/v1/auth/*          - Authentication
/api/v1/products/*      - Product catalog
/api/v1/cart/*          - Shopping cart
/api/v1/orders/*        - Order management
/api/v1/admin/*         - Admin functions
/api/v1/users/*         - User management
/api/v1/reviews/*       - Product reviews
/api/v1/wishlist/*      - Wishlist
/uploads/*              - Static file uploads
```

### Database Schema

**Database:** cccp_amazon (MySQL 8.4.9)

**Key Tables:**
- users - User accounts and authentication
- products - Product catalog
- categories - Product categories
- cart - Shopping cart items
- orders - Order records
- order_items - Order line items
- reviews - Product reviews
- wishlists - User wishlist
- addresses - Delivery addresses
- admin_users - Admin accounts
- audit_logs - Admin action logs

---

## Security Architecture

### Network Security

**Defense in Depth:**

```
Layer 1: VPC Isolation
├── Private subnets for application and database
├── Public subnets for load balancer only
└── No direct internet access to private resources

Layer 2: Security Groups (Stateful Firewall)
├── ALB: Allow port 80 from internet
├── ECS: Allow ports 80, 5000 from ALB only
└── RDS: Allow port 3306 from ECS only

Layer 3: Application-Level Security
├── Authentication: JWT tokens
├── Authorization: Role-based access control
├── Input validation: Backend API validation
└── SQL injection prevention: Parameterized queries

Layer 4: Infrastructure Security
├── No hardcoded credentials
├── Sensitive variables marked in Terraform
├── State file encrypted in S3
└── HTTPS enforced (future - ALB certificate)
```

### Identity and Access Management

**GitHub Actions OIDC:**
- No AWS credentials stored in GitHub
- Temporary credentials (1-hour session)
- Repository-scoped trust policy
- Branch-restricted (main only)

**ECS Task Execution:**
- Minimal permissions (pull images, write logs)
- AWS-managed policy
- No access to other AWS services

**Future Enhancements:**
- Replace AdministratorAccess with least-privilege policies
- Separate read-only and write IAM roles
- Implement AWS Secrets Manager for database credentials

### Data Security

**At Rest:**
- RDS: Encryption at rest (future - add encryption)
- S3: AES256 encryption enabled
- EBS: Default encryption

**In Transit:**
- ALB to ECS: HTTP (within VPC)
- ECS to RDS: MySQL native encryption
- Future: HTTPS termination at ALB with ACM certificate

**Sensitive Data:**
- Database password: Stored in terraform.tfvars (gitignored)
- Marked as sensitive in Terraform
- Not exposed in state file or logs

---

## Data Architecture

### Database Configuration

**Instance Specifications:**
- Instance Class: db.t4g.micro (2 vCPU, 1 GB RAM)
- Storage: 20 GB gp3 (baseline: 3,000 IOPS)
- Storage Autoscaling: Up to 1,000 GB
- Backup: Automated daily backups (1-day retention)
- Multi-AZ: Disabled (single-AZ deployment)

**Network:**
- VPC: Private subnets only
- Subnet Group: Spans 2 availability zones
- Security Group: MySQL port 3306 from ECS only
- Public Access: Disabled

**Operational Settings:**
- Deletion Protection: Disabled (Terraform managed)
- Skip Final Snapshot: True (Terraform managed)
- Apply Immediately: False (maintenance window)
- Performance Insights: Disabled (cost optimization)

### Backup and Recovery

**Automated Backups:**
- Daily backups during maintenance window
- Retention: 1 day (minimum for RDS)
- Storage: S3 (AWS-managed)

**Point-in-Time Recovery:**
- Enabled via automated backups
- Recovery window: Up to 1 day
- Granularity: 5 minutes

**Manual Snapshots:**
- Can be created via AWS console or CLI
- Retained until manually deleted
- Used for major changes or migrations

---

## DevOps Architecture

### CI/CD Pipeline

**GitHub Actions Workflow:**

```
Trigger: Push to main branch
   ↓
1. Checkout Source Code
   ↓
2. Setup Node.js 20
   ↓
3. Frontend Pipeline
   ├─ Install dependencies (npm ci)
   ├─ Run linter (eslint)
   └─ Build production bundle
   ↓
4. Backend Pipeline
   ├─ Install dependencies (npm ci)
   └─ Audit dependencies (npm audit)
   ↓
5. Security Scanning
   ├─ Gitleaks (secret detection)
   └─ Trivy (container vulnerabilities)
   ↓
6. Build Docker Images
   ├─ Frontend: nginx + React build
   └─ Backend: node:20-alpine + Express
   ↓
7. Scan Images with Trivy
   ├─ Check for CRITICAL/HIGH vulnerabilities
   └─ Fail pipeline if issues found
   ↓
8. Push to Amazon ECR
   ├─ Tag with commit SHA
   └─ Tag as :latest
   ↓
9. Deploy to ECS
   ├─ Update frontend service (force new deployment)
   └─ Update backend service (force new deployment)
   ↓
10. Wait for Stability
    └─ ECS waits for healthy targets
```

**Authentication:**
- GitHub OIDC → AWS IAM Role
- No long-lived credentials
- Temporary session tokens (1 hour)

**Deployment Strategy:**
- Rolling deployment (ECS default)
- Zero-downtime deployments
- Health checks before routing traffic

### Infrastructure as Code

**Terraform Workflow:**

```
Local Development:
1. Edit .tf files
2. terraform fmt (format code)
3. terraform validate (syntax check)
4. terraform plan (preview changes)
5. Review plan output
6. terraform apply (execute changes)
7. Git commit and push

State Management:
├─ Remote: S3 bucket (encrypted, versioned)
├─ Locking: S3 native locking
├─ Backups: 11 local + 6 S3 versions
└─ Bootstrap: Separate state for S3 bucket itself
```

**Future CI/CD (Phase 7.4 - deferred):**
- Automated validation on PR
- Security scanning (tfsec)
- Plan generation on merge
- Manual approval before apply
- Full audit trail in GitHub

---

## Scalability and High Availability

### Current Architecture

**Availability:**
- **Multi-AZ Network:** 2 availability zones
- **ALB:** Distributes across 2 AZs
- **ECS Services:** Can deploy to both AZs
- **RDS:** Single-AZ (future: Multi-AZ)

**Current Limitations:**
- **Single Database:** No automatic failover
- **No Auto-Scaling:** Fixed desired count (currently 0)
- **No NAT Redundancy:** No NAT gateway deployed

### Scaling Strategies

**Horizontal Scaling (ECS):**
```hcl
# In terraform.tfvars
ecs_frontend_desired_count = 2  # Scale to 2 tasks
ecs_backend_desired_count = 2   # Scale to 2 tasks

# Apply changes
terraform apply
```

**Auto-Scaling (Future):**
```hcl
resource "aws_appautoscaling_target" "ecs_frontend" {
  max_capacity       = 10
  min_capacity       = 2
  resource_id        = "service/${aws_ecs_cluster.main.name}/${aws_ecs_service.frontend.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "ecs_frontend" {
  name               = "frontend-cpu-autoscaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.ecs_frontend.resource_id
  scalable_dimension = aws_appautoscaling_target.ecs_frontend.scalable_dimension
  service_namespace  = aws_appautoscaling_target.ecs_frontend.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value = 70.0
  }
}
```

**Database Scaling:**
- **Vertical:** Change instance class (requires downtime)
- **Storage:** Automatic up to 1,000 GB
- **Multi-AZ:** Enable for high availability (additional cost)
- **Read Replicas:** Add read-only replicas (future)

### High Availability Improvements

**Priority 1: Database Redundancy**
```hcl
# Enable Multi-AZ for automatic failover
resource "aws_db_instance" "main" {
  multi_az = true  # Change from false
  # Automatic failover to standby in ap-south-1b
  # RPO: ~5 minutes, RTO: ~2 minutes
}
```

**Priority 2: Application Redundancy**
- Increase ECS desired count to 2+
- Tasks distributed across AZs automatically
- ALB health checks remove unhealthy tasks

**Priority 3: NAT Gateway Redundancy**
- Deploy NAT Gateway in each public subnet
- Prevents single point of failure for outbound traffic

---

## Cost Optimization

### Current Monthly Costs (Estimated)

| Service | Resource | Estimated Cost |
|---------|----------|----------------|
| **Compute** | | |
| ECS Fargate | 0 tasks running | $0 (standby) |
| | 2 tasks @ 0.25 vCPU, 0.5 GB | ~$10/month if running |
| **Database** | | |
| RDS db.t4g.micro | Single-AZ, 20 GB gp3 | ~$15/month |
| **Network** | | |
| ALB | 1 load balancer | ~$18/month |
| Data Transfer | Minimal (intra-VPC) | ~$1/month |
| **Storage** | | |
| S3 (Terraform state) | <1 GB | <$0.10/month |
| ECR | <10 GB images | ~$1/month |
| CloudWatch Logs | <5 GB/month | ~$2.50/month |
| **Total** | | **~$37.60/month** (services off) |
| | | **~$47.60/month** (services on) |

**Note:** Actual costs vary based on usage, data transfer, and running services.

### Cost Optimization Strategies

**1. Right-Sizing**
- Current: db.t4g.micro (smallest RDS instance)
- ECS: Fargate Spot for non-production (70% discount)

**2. Storage Optimization**
- ECR lifecycle policies: Keep only 10 recent images
- CloudWatch log retention: Consider 30-day retention
- RDS automated backups: 1-day retention (minimum)

**3. Network Optimization**
- VPC Endpoint for S3: Avoids data transfer charges
- Keep services in same VPC: Free data transfer
- No NAT Gateway: Saves ~$32/month (trade-off: no outbound internet)

**4. Idle Resource Management**
- ECS desired count at 0 when not in use
- RDS cannot be stopped (always running)
- Consider Aurora Serverless for lower usage patterns

**5. Reserved Capacity (Future)**
- RDS Reserved Instances: ~40% discount for 1-year commitment
- Savings Plans for ECS: ~20% discount

---

## Conclusion

The CCCP Amazon e-commerce platform is built on a solid, scalable AWS foundation managed entirely through Infrastructure as Code. The architecture prioritizes:

✅ **Security:** Multi-layer security with private subnets and security groups  
✅ **Automation:** Fully automated CI/CD pipeline with GitHub Actions  
✅ **Scalability:** Ready to scale horizontally with ECS and vertically with RDS  
✅ **Cost Efficiency:** Optimized resource allocation and lifecycle policies  
✅ **Maintainability:** 100% infrastructure managed by Terraform with comprehensive documentation  

**Current State:** Production-ready infrastructure with services on standby (desired count: 0)

**Next Steps:**
1. Scale ECS services by updating `terraform.tfvars`
2. Add HTTPS/TLS certificate to ALB
3. Enable RDS Multi-AZ for high availability
4. Implement application-level auto-scaling
5. Add CloudWatch alarms and dashboards

---

**Document Version:** 1.0  
**Last Updated:** December 7, 2026  
**Maintained By:** DevOps Team  
**Terraform Version:** 1.17.3  
**AWS Provider:** 5.100.0
