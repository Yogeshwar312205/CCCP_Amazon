# AWS Infrastructure Inventory Report
## CCCP Amazon E-Commerce Platform

**Report Generated:** December 7, 2026  
**AWS Account ID:** 463605761271  
**AWS Region:** ap-south-1 (Mumbai)  
**AWS User:** yogeshwar-devops

---

## Executive Summary

This document provides a comprehensive inventory of all AWS resources currently deployed for the CCCP Amazon e-commerce application. This inventory was created as Phase 1 of the Infrastructure as Code (IaC) migration project to convert manually created AWS resources to Terraform-managed infrastructure.

**Total Resource Count:** 36+ resources across 9 service categories

---

## 1. Network Infrastructure (VPC)

### 1.1 VPC
| Property | Value |
|----------|-------|
| **Resource Type** | AWS VPC |
| **VPC ID** | `vpc-0917e9782a133e9df` |
| **Name** | CCCP-Amazon-VPC-vpc |
| **CIDR Block** | 10.0.0.0/16 |
| **State** | available |
| **Tenancy** | default |
| **DNS Support** | Enabled (default) |
| **DNS Hostnames** | Not explicitly configured |
| **DHCP Options** | dopt-0c052beb5d7884ba6 |

**Terraform Resource Address:** `aws_vpc.main`

---

### 1.2 Subnets

#### Public Subnet 1
| Property | Value |
|----------|-------|
| **Subnet ID** | `subnet-0edf212ff0ecede80` |
| **Name** | CCCP-Amazon-VPC-subnet-public1-ap-south-1a |
| **CIDR Block** | 10.0.0.0/20 |
| **Availability Zone** | ap-south-1a |
| **Available IPs** | 4090 |
| **Auto-assign Public IP** | false |
| **State** | available |

**Terraform Resource Address:** `aws_subnet.public_1`

#### Public Subnet 2
| Property | Value |
|----------|-------|
| **Subnet ID** | `subnet-01bbd4a84d9636351` |
| **Name** | CCCP-Amazon-VPC-subnet-public2-ap-south-1b |
| **CIDR Block** | 10.0.16.0/20 |
| **Availability Zone** | ap-south-1b |
| **Available IPs** | 4091 |
| **Auto-assign Public IP** | false |
| **State** | available |

**Terraform Resource Address:** `aws_subnet.public_2`

#### Private Subnet 1
| Property | Value |
|----------|-------|
| **Subnet ID** | `subnet-038a7dc18476ef1f3` |
| **Name** | CCCP-Amazon-VPC-subnet-private1-ap-south-1a |
| **CIDR Block** | 10.0.128.0/20 |
| **Availability Zone** | ap-south-1a |
| **Available IPs** | 4090 |
| **Auto-assign Public IP** | false |
| **State** | available |

**Terraform Resource Address:** `aws_subnet.private_1`

#### Private Subnet 2
| Property | Value |
|----------|-------|
| **Subnet ID** | `subnet-01d11e8635473215c` |
| **Name** | CCCP-Amazon-VPC-subnet-private2-ap-south-1b |
| **CIDR Block** | 10.0.144.0/20 |
| **Availability Zone** | ap-south-1b |
| **Available IPs** | 4091 |
| **Auto-assign Public IP** | false |
| **State** | available |

**Terraform Resource Address:** `aws_subnet.private_2`

---

### 1.3 Internet Gateway
| Property | Value |
|----------|-------|
| **Internet Gateway ID** | `igw-0a6d08b9ad1bf91a1` |
| **Name** | CCCP-Amazon-VPC-igw |
| **VPC ID** | vpc-0917e9782a133e9df |
| **State** | available |

**Terraform Resource Address:** `aws_internet_gateway.main`

---

### 1.4 Route Tables

#### Public Route Table
| Property | Value |
|----------|-------|
| **Route Table ID** | `rtb-003fd08f83e9480f6` |
| **Name** | CCCP-Amazon-VPC-rtb-public |
| **VPC ID** | vpc-0917e9782a133e9df |
| **Associated Subnets** | subnet-0edf212ff0ecede80, subnet-01bbd4a84d9636351 |
| **Routes** | 10.0.0.0/16 → local<br>0.0.0.0/0 → igw-0a6d08b9ad1bf91a1 |

**Terraform Resource Address:** `aws_route_table.public`

**Route Table Associations:**
- `rtbassoc-0361ab05edac52952` → subnet-0edf212ff0ecede80
- `rtbassoc-0577735b521d2353d` → subnet-01bbd4a84d9636351

#### Private Route Table 1
| Property | Value |
|----------|-------|
| **Route Table ID** | `rtb-0fb72b61ca5b909f6` |
| **Name** | CCCP-Amazon-VPC-rtb-private1-ap-south-1a |
| **VPC ID** | vpc-0917e9782a133e9df |
| **Associated Subnets** | subnet-038a7dc18476ef1f3 |
| **Routes** | 10.0.0.0/16 → local<br>pl-78a54011 (S3) → vpce-0abbbe58c2b1995ab |

**Terraform Resource Address:** `aws_route_table.private_1`

**Route Table Association:**
- `rtbassoc-003382e7bcae24539` → subnet-038a7dc18476ef1f3

#### Private Route Table 2
| Property | Value |
|----------|-------|
| **Route Table ID** | `rtb-06ea7d098c83887d1` |
| **Name** | CCCP-Amazon-VPC-rtb-private2-ap-south-1b |
| **VPC ID** | vpc-0917e9782a133e9df |
| **Associated Subnets** | subnet-01d11e8635473215c |
| **Routes** | 10.0.0.0/16 → local<br>pl-78a54011 (S3) → vpce-0abbbe58c2b1995ab |

**Terraform Resource Address:** `aws_route_table.private_2`

**Route Table Association:**
- `rtbassoc-04012abcec3ee3cb5` → subnet-01d11e8635473215c

#### Main/Default Route Table
| Property | Value |
|----------|-------|
| **Route Table ID** | `rtb-094da4d9d142d6936` |
| **Name** | (Unnamed - Default VPC route table) |
| **VPC ID** | vpc-0917e9782a133e9df |
| **Main** | Yes |
| **Routes** | 10.0.0.0/16 → local |

**Note:** This is the default main route table. Consider whether to manage this in Terraform or leave as-is.

---

### 1.5 VPC Endpoints

#### S3 Gateway Endpoint
| Property | Value |
|----------|-------|
| **VPC Endpoint ID** | `vpce-0abbbe58c2b1995ab` |
| **Name** | CCCP-Amazon-VPC-vpce-s3 |
| **Service Name** | com.amazonaws.ap-south-1.s3 |
| **Type** | Gateway |
| **State** | available |
| **VPC ID** | vpc-0917e9782a133e9df |
| **Route Tables** | rtb-06ea7d098c83887d1, rtb-0fb72b61ca5b909f6 |
| **Policy** | Allow all (default) |
| **Created** | 2026-10-04T12:27:06+00:00 |

**Terraform Resource Address:** `aws_vpc_endpoint.s3`

---

### 1.6 Security Groups

#### ALB Security Group
| Property | Value |
|----------|-------|
| **Security Group ID** | `sg-0afb251298ff5b3bf` |
| **Name** | CCCP-Amazon-ALB-SG |
| **Description** | Security group for CCCP Amazon Application Load Balancer |
| **VPC ID** | vpc-0917e9782a133e9df |

**Ingress Rules:**
- TCP port 80 from 0.0.0.0/0 (HTTP from internet)

**Egress Rules:**
- All traffic to 0.0.0.0/0

**Terraform Resource Address:** `aws_security_group.alb`

---

#### ECS Security Group
| Property | Value |
|----------|-------|
| **Security Group ID** | `sg-02d3fa43801dbce95` |
| **Name** | CCCP-Amazon-ECS-SG |
| **Description** | Security group for CCCP Amazon ECS services |
| **VPC ID** | vpc-0917e9782a133e9df |

**Ingress Rules:**
- TCP port 80 from sg-0afb251298ff5b3bf (ALB → Frontend)
- TCP port 5000 from sg-0afb251298ff5b3bf (ALB → Backend)

**Egress Rules:**
- All traffic to 0.0.0.0/0

**Terraform Resource Address:** `aws_security_group.ecs`

---

#### RDS Security Group
| Property | Value |
|----------|-------|
| **Security Group ID** | `sg-00ff9c29d6730199b` |
| **Name** | CCCP-Amazon-RDS-SG |
| **Description** | Created by RDS management console |
| **VPC ID** | vpc-0917e9782a133e9df |

**Ingress Rules:**
- TCP port 3306 from sg-02d3fa43801dbce95 (ECS → RDS MySQL)

**Egress Rules:**
- All traffic to 0.0.0.0/0

**Terraform Resource Address:** `aws_security_group.rds`

---

#### Default Security Group
| Property | Value |
|----------|-------|
| **Security Group ID** | `sg-035d741686b00527b` |
| **Name** | default |
| **Description** | default VPC security group |
| **VPC ID** | vpc-0917e9782a133e9df |

**Ingress Rules:**
- All traffic from sg-035d741686b00527b (self-reference)

**Egress Rules:**
- All traffic to 0.0.0.0/0

**Note:** AWS-managed default security group. Consider whether to import or leave unmanaged.

---

## 2. Load Balancing (Application Load Balancer)

### 2.1 Application Load Balancer
| Property | Value |
|----------|-------|
| **ALB ARN** | arn:aws:elasticloadbalancing:ap-south-1:463605761271:loadbalancer/app/CCCP-Amazon-ALB/58852597e80a73bc |
| **Name** | CCCP-Amazon-ALB |
| **DNS Name** | CCCP-Amazon-ALB-775750234.ap-south-1.elb.amazonaws.com |
| **Type** | application |
| **Scheme** | internet-facing |
| **State** | active |
| **VPC ID** | vpc-0917e9782a133e9df |
| **Subnets** | subnet-0edf212ff0ecede80 (ap-south-1a)<br>subnet-01bbd4a84d9636351 (ap-south-1b) |
| **Security Groups** | sg-0afb251298ff5b3bf |
| **IP Address Type** | ipv4 |
| **Created** | 2026-10-04T17:23:54.851000+00:00 |

**Terraform Resource Address:** `aws_lb.main`

---

### 2.2 Target Groups

#### Frontend Target Group
| Property | Value |
|----------|-------|
| **Target Group ARN** | arn:aws:elasticloadbalancing:ap-south-1:463605761271:targetgroup/CCCP-Amazon-Frontend-TG/2087634b8d132504 |
| **Name** | CCCP-Amazon-Frontend-TG |
| **Protocol** | HTTP |
| **Port** | 80 |
| **Target Type** | ip |
| **VPC ID** | vpc-0917e9782a133e9df |
| **Health Check Path** | / |
| **Health Check Protocol** | HTTP |
| **Health Check Port** | traffic-port |
| **Health Check Interval** | 30 seconds |
| **Health Check Timeout** | 5 seconds |
| **Healthy Threshold** | 2 |
| **Unhealthy Threshold** | 2 |
| **Matcher** | 200 |

**Terraform Resource Address:** `aws_lb_target_group.frontend`

---

#### Backend Target Group
| Property | Value |
|----------|-------|
| **Target Group ARN** | arn:aws:elasticloadbalancing:ap-south-1:463605761271:targetgroup/CCCP-Amazon-Backend-TG/d32463bbbf40a6f1 |
| **Name** | CCCP-Amazon-Backend-TG |
| **Protocol** | HTTP |
| **Port** | 5000 |
| **Target Type** | ip |
| **VPC ID** | vpc-0917e9782a133e9df |
| **Health Check Path** | /api/v1/health |
| **Health Check Protocol** | HTTP |
| **Health Check Port** | traffic-port |
| **Health Check Interval** | 30 seconds |
| **Health Check Timeout** | 5 seconds |
| **Healthy Threshold** | 5 |
| **Unhealthy Threshold** | 2 |
| **Matcher** | 200 |

**Terraform Resource Address:** `aws_lb_target_group.backend`

---

### 2.3 Listeners

#### HTTP Listener (Port 80)
| Property | Value |
|----------|-------|
| **Listener ARN** | arn:aws:elasticloadbalancing:ap-south-1:463605761271:listener/app/CCCP-Amazon-ALB/58852597e80a73bc/41d9d84ec0cc5016 |
| **Port** | 80 |
| **Protocol** | HTTP |
| **Default Action** | Forward to CCCP-Amazon-Frontend-TG |
| **Load Balancer ARN** | arn:aws:elasticloadbalancing:ap-south-1:463605761271:loadbalancer/app/CCCP-Amazon-ALB/58852597e80a73bc |

**Terraform Resource Address:** `aws_lb_listener.http`

---

### 2.4 Listener Rules

#### Rule 1: Backend API Traffic
| Property | Value |
|----------|-------|
| **Rule ARN** | arn:aws:elasticloadbalancing:ap-south-1:463605761271:listener-rule/app/CCCP-Amazon-ALB/58852597e80a73bc/41d9d84ec0cc5016/960768855b2e9593 |
| **Priority** | 10 |
| **Condition** | path-pattern = /api/* |
| **Action** | Forward to CCCP-Amazon-Backend-TG |
| **Is Default** | false |

**Terraform Resource Address:** `aws_lb_listener_rule.api`

---

#### Rule 2: Backend Uploads Traffic
| Property | Value |
|----------|-------|
| **Rule ARN** | arn:aws:elasticloadbalancing:ap-south-1:463605761271:listener-rule/app/CCCP-Amazon-ALB/58852597e80a73bc/41d9d84ec0cc5016/671c5f9feabd64f4 |
| **Priority** | 20 |
| **Condition** | path-pattern = /uploads/* |
| **Action** | Forward to CCCP-Amazon-Backend-TG |
| **Is Default** | false |

**Terraform Resource Address:** `aws_lb_listener_rule.uploads`

---

#### Rule 3: Default Rule
| Property | Value |
|----------|-------|
| **Rule ARN** | arn:aws:elasticloadbalancing:ap-south-1:463605761271:listener-rule/app/CCCP-Amazon-ALB/58852597e80a73bc/41d9d84ec0cc5016/6d690632279188a8 |
| **Priority** | default |
| **Condition** | (none - default rule) |
| **Action** | Forward to CCCP-Amazon-Frontend-TG |
| **Is Default** | true |

**Note:** This is configured as the listener's default action. May not need separate rule resource.

---

## 3. Container Services (ECS Fargate)

### 3.1 ECS Cluster
| Property | Value |
|----------|-------|
| **Cluster ARN** | arn:aws:ecs:ap-south-1:463605761271:cluster/CCCP-Amazon-Cluster |
| **Cluster Name** | CCCP-Amazon-Cluster |
| **Status** | ACTIVE |
| **Active Services** | 2 |
| **Running Tasks** | 0 (currently stopped) |
| **Pending Tasks** | 0 |
| **Capacity Providers** | FARGATE, FARGATE_SPOT |

**Terraform Resource Address:** `aws_ecs_cluster.main`

---

### 3.2 ECS Services

#### Frontend Service
| Property | Value |
|----------|-------|
| **Service ARN** | arn:aws:ecs:ap-south-1:463605761271:service/CCCP-Amazon-Cluster/CCCP-Amazon-Frontend-service |
| **Service Name** | CCCP-Amazon-Frontend-service |
| **Cluster** | CCCP-Amazon-Cluster |
| **Task Definition** | CCCP-Amazon-Frontend:1 (most recent) |
| **Desired Count** | 0 (scaled down) |
| **Running Count** | 0 |
| **Launch Type** | FARGATE |
| **Platform Version** | LATEST |
| **Scheduling Strategy** | REPLICA |
| **Deployment Controller** | ECS |
| **Created By** | arn:aws:iam::463605761271:user/yogeshwar-devops |

**Network Configuration:**
- Subnets: subnet-038a7dc18476ef1f3, subnet-01d11e8635473215c
- Security Groups: sg-02d3fa43801dbce95
- Assign Public IP: ENABLED

**Load Balancer Configuration:**
- Target Group: arn:aws:elasticloadbalancing:ap-south-1:463605761271:targetgroup/CCCP-Amazon-Frontend-TG/2087634b8d132504
- Container Name: cccp-amazon-client
- Container Port: 80

**Terraform Resource Address:** `aws_ecs_service.frontend`

**Note:** Task definition is currently managed by GitHub Actions CI/CD. Decide ownership model before importing.

---

#### Backend Service
| Property | Value |
|----------|-------|
| **Service ARN** | arn:aws:ecs:ap-south-1:463605761271:service/CCCP-Amazon-Cluster/CCCP-Amazon-Backend-service-qd0nfiny |
| **Service Name** | CCCP-Amazon-Backend-service-qd0nfiny |
| **Cluster** | CCCP-Amazon-Cluster |
| **Task Definition** | CCCP-Amazon-Backend:3 (most recent) |
| **Desired Count** | 0 (scaled down) |
| **Running Count** | 0 |
| **Launch Type** | FARGATE |
| **Platform Version** | LATEST |
| **Scheduling Strategy** | REPLICA |
| **Deployment Controller** | ECS |
| **Created By** | arn:aws:iam::463605761271:user/yogeshwar-devops |

**Network Configuration:**
- Subnets: subnet-038a7dc18476ef1f3, subnet-01d11e8635473215c
- Security Groups: sg-02d3fa43801dbce95
- Assign Public IP: ENABLED

**Load Balancer Configuration:**
- Target Group: arn:aws:elasticloadbalancing:ap-south-1:463605761271:targetgroup/CCCP-Amazon-Backend-TG/d32463bbbf40a6f1
- Container Name: cccp-amazon-server
- Container Port: 5000

**Terraform Resource Address:** `aws_ecs_service.backend`

**Note:** Task definition is currently managed by GitHub Actions CI/CD. Decide ownership model before importing.

---

### 3.3 Task Definitions

The following task definition families exist:

1. **CCCP-Amazon-Frontend**
   - Revisions: 1
   - Latest: CCCP-Amazon-Frontend:1

2. **CCCP-Amazon-Backend**
   - Revisions: 1, 2, 3
   - Latest: CCCP-Amazon-Backend:3

**Important Decision Required:**

Task definitions are currently created and updated by GitHub Actions during deployment. Options for Terraform management:

1. **Do Not Import:** Let GitHub Actions continue to manage task definitions (recommended for active deployments)
2. **Import Base Only:** Import current task definition as baseline, allow GitHub Actions to create new revisions
3. **Full Management:** Terraform manages task definitions (requires CI/CD pipeline changes)

**Recommendation:** Do not import task definitions into Terraform. Keep them managed by CI/CD to maintain deployment workflow.

---

## 4. Container Registry (ECR)

### 4.1 Frontend Repository
| Property | Value |
|----------|-------|
| **Repository ARN** | arn:aws:ecr:ap-south-1:463605761271:repository/cccp-amazon-client |
| **Repository Name** | cccp-amazon-client |
| **Repository URI** | 463605761271.dkr.ecr.ap-south-1.amazonaws.com/cccp-amazon-client |
| **Registry ID** | 463605761271 |
| **Created** | 2026-10-04T19:26:03 |
| **Image Tag Mutability** | MUTABLE |
| **Image Scanning** | Scan on push: false |
| **Encryption** | AES256 (AWS-managed) |

**Terraform Resource Address:** `aws_ecr_repository.frontend`

---

### 4.2 Backend Repository
| Property | Value |
|----------|-------|
| **Repository ARN** | arn:aws:ecr:ap-south-1:463605761271:repository/cccp-amazon-server |
| **Repository Name** | cccp-amazon-server |
| **Repository URI** | 463605761271.dkr.ecr.ap-south-1.amazonaws.com/cccp-amazon-server |
| **Registry ID** | 463605761271 |
| **Created** | 2026-10-04T19:26:14 |
| **Image Tag Mutability** | MUTABLE |
| **Encryption** | AES256 (AWS-managed) |
| **Image Scanning** | Scan on push: false |

**Terraform Resource Address:** `aws_ecr_repository.backend`

**Notes:**
- Both repositories use default AWS-managed encryption
- Image scanning is disabled (consider enabling for security)
- Tags are mutable (matches CI/CD workflow needs)
- No lifecycle policies currently configured
- No repository policies currently configured

---

## 5. Database (RDS MySQL)

### 5.1 RDS Instance
| Property | Value |
|----------|-------|
| **DB Instance Identifier** | cccp-amazon-mysql |
| **ARN** | arn:aws:rds:ap-south-1:463605761271:db:cccp-amazon-mysql |
| **Engine** | mysql |
| **Engine Version** | 8.4.9 |
| **Instance Class** | db.t4g.micro |
| **Status** | stopped |
| **Master Username** | cccp_admin |
| **Database Name** | cccp_amazon |
| **Port** | 3306 |
| **Endpoint** | cccp-amazon-mysql.cx2oka4gy0af.ap-south-1.rds.amazonaws.com |
| **Availability Zone** | ap-south-1a |
| **Multi-AZ** | false |
| **Publicly Accessible** | false |
| **VPC ID** | vpc-0917e9782a133e9df |

**Storage:**
- Allocated Storage: 20 GB
- Max Allocated Storage: 1000 GB (autoscaling enabled)
- Storage Type: gp2
- Storage Encrypted: true
- KMS Key: arn:aws:kms:ap-south-1:463605761271:key/6f519615-33d6-4191-8c47-28e0d2eb0af9

**Backup:**
- Backup Retention: 1 day
- Backup Window: 21:57-22:27 UTC
- Latest Restorable Time: 2026-12-03T19:30:23+00:00

**Maintenance:**
- Maintenance Window: tue:09:19-tue:09:49 UTC
- Auto Minor Version Upgrade: true

**Security:**
- Security Groups: sg-00ff9c29d6730199b
- DB Subnet Group: cccp-amazon-private-db-subnet-group
- Parameter Group: default.mysql8.4
- Option Group: default:mysql-8-4
- IAM Database Authentication: false
- Deletion Protection: false
- CA Certificate: rds-ca-rsa2048-g1 (valid until 2027-10-04)

**Monitoring:**
- Performance Insights: false
- Enhanced Monitoring: false
- CloudWatch Logs: Not configured

**Terraform Resource Address:** `aws_db_instance.main`

**CRITICAL NOTES:**
- Database is currently STOPPED
- Master password will need to be provided via secure variable
- Do NOT start the database for import - it can be imported while stopped
- Deletion protection is disabled - consider enabling in Terraform
- Consider enabling automated backups beyond 1 day
- Consider enabling Performance Insights for monitoring

---

### 5.2 DB Subnet Group
| Property | Value |
|----------|-------|
| **Name** | cccp-amazon-private-db-subnet-group |
| **ARN** | arn:aws:rds:ap-south-1:463605761271:subgrp:cccp-amazon-private-db-subnet-group |
| **Description** | Private DB subnet group for CCCP Amazon RDS |
| **VPC ID** | vpc-0917e9782a133e9df |
| **Status** | Complete |
| **Subnets** | subnet-038a7dc18476ef1f3 (ap-south-1a)<br>subnet-01d11e8635473215c (ap-south-1b) |

**Terraform Resource Address:** `aws_db_subnet_group.main`

---

### 5.3 DB Parameter Group
| Property | Value |
|----------|-------|
| **Name** | default.mysql8.4 |
| **Status** | in-sync |

**Note:** Using AWS default parameter group. This is AWS-managed and should NOT be imported unless custom parameters are needed.

---

## 6. IAM (Identity and Access Management)

### 6.1 ECS Task Execution Role
| Property | Value |
|----------|-------|
| **Role Name** | CCCP-Amazon-ECS-TaskExecutionRole |
| **ARN** | arn:aws:iam::463605761271:role/CCCP-Amazon-ECS-TaskExecutionRole |
| **Description** | Allows ECS tasks to call AWS services on your behalf. |
| **Path** | / |
| **Created** | 2026-10-04T14:29:51+00:00 |
| **Last Used** | 2026-11-20T11:17:38+00:00 (ap-south-1) |

**Trust Policy (AssumeRole):**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "",
      "Effect": "Allow",
      "Principal": {
        "Service": "ecs-tasks.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
```

**Attached Managed Policies:**
- AmazonECSTaskExecutionRolePolicy (arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy)

**Terraform Resource Address:** `aws_iam_role.ecs_task_execution`

**Policy Attachment:** `aws_iam_role_policy_attachment.ecs_task_execution`

---

### 6.2 GitHub Actions Deployment Role
| Property | Value |
|----------|-------|
| **Role Name** | CCCP-Amazon-GitHubActions-Role |
| **ARN** | arn:aws:iam::463605761271:role/CCCP-Amazon-GitHubActions-Role |
| **Description** | OIDC role for GitHub Actions CI/CD deployment of CCCP Amazon |
| **Path** | / |
| **Created** | 2026-10-05T16:25:20+00:00 |
| **Last Used** | 2026-10-28T19:03:40+00:00 (ap-south-1) |

**Trust Policy (AssumeRoleWithWebIdentity):**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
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
    }
  ]
}
```

**Attached Managed Policies:**
- AdministratorAccess (arn:aws:iam::aws:policy/AdministratorAccess)

**Terraform Resource Address:** `aws_iam_role.github_actions`

**Policy Attachment:** `aws_iam_role_policy_attachment.github_actions_admin`

**SECURITY CONCERN:** This role has AdministratorAccess. Consider creating a least-privilege custom policy for Terraform-managed infrastructure deployments.

---

### 6.3 GitHub OIDC Provider
| Property | Value |
|----------|-------|
| **ARN** | arn:aws:iam::463605761271:oidc-provider/token.actions.githubusercontent.com |
| **URL** | token.actions.githubusercontent.com |
| **Client ID List** | sts.amazonaws.com |
| **Thumbprint** | ab9d0263244dd0326eb67015705a667e79cfe998 |
| **Created** | 2026-10-05T16:18:21+00:00 |

**Terraform Resource Address:** `aws_iam_openid_connect_provider.github`

---

### 6.4 CodeBuild Service Role
| Property | Value |
|----------|-------|
| **Role Name** | codebuild-CCCP-Amazon-CodeBuild-service-role |
| **ARN** | arn:aws:iam::463605761271:role/service-role/codebuild-CCCP-Amazon-CodeBuild-service-role |
| **Path** | /service-role/ |
| **Created** | 2026-10-05T13:36:18+00:00 |

**Trust Policy:**
- Principal: codebuild.amazonaws.com
- Action: sts:AssumeRole

**Note:** This role appears to be for AWS CodeBuild, but the project uses GitHub Actions. Determine if this resource is still needed or should be excluded from Terraform.

---

## 7. CloudWatch Logs

### 7.1 Frontend Log Group
| Property | Value |
|----------|-------|
| **Log Group Name** | /ecs/cccp-amazon-client |
| **ARN** | arn:aws:logs:ap-south-1:463605761271:log-group:/ecs/cccp-amazon-client |
| **Creation Time** | 1791141022185 (2026-10-29) |
| **Retention** | Never expire (not set) |
| **Stored Bytes** | 13,498,256 (~13 MB) |
| **Log Group Class** | STANDARD |
| **Deletion Protection** | false |
| **Encryption** | Not configured (default) |

**Terraform Resource Address:** `aws_cloudwatch_log_group.frontend`

---

### 7.2 Backend Log Group
| Property | Value |
|----------|-------|
| **Log Group Name** | /ecs/cccp-amazon-server |
| **ARN** | arn:aws:logs:ap-south-1:463605761271:log-group:/ecs/cccp-amazon-server |
| **Creation Time** | 1791125174058 (2026-10-29) |
| **Retention** | Never expire (not set) |
| **Stored Bytes** | 42,119 (~42 KB) |
| **Log Group Class** | STANDARD |
| **Deletion Protection** | false |
| **Encryption** | Not configured (default) |

**Terraform Resource Address:** `aws_cloudwatch_log_group.backend`

**RECOMMENDATIONS:**
- Set retention period (e.g., 7, 30, or 90 days) to manage costs
- Enable deletion protection for production
- Consider KMS encryption for sensitive logs

---

## 8. Summary of Dependencies

### Critical Resource Dependencies

```
VPC (vpc-0917e9782a133e9df)
├── Subnets
│   ├── Public Subnets (subnet-0edf212ff0ecede80, subnet-01bbd4a84d9636351)
│   └── Private Subnets (subnet-038a7dc18476ef1f3, subnet-01d11e8635473215c)
├── Internet Gateway (igw-0a6d08b9ad1bf91a1)
├── Route Tables
│   ├── Public (rtb-003fd08f83e9480f6) → Internet Gateway
│   ├── Private 1 (rtb-0fb72b61ca5b909f6) → S3 Endpoint
│   └── Private 2 (rtb-06ea7d098c83887d1) → S3 Endpoint
├── VPC Endpoint S3 (vpce-0abbbe58c2b1995ab)
├── Security Groups
│   ├── ALB SG (sg-0afb251298ff5b3bf)
│   ├── ECS SG (sg-02d3fa43801dbce95) → depends on ALB SG
│   └── RDS SG (sg-00ff9c29d6730199b) → depends on ECS SG
├── Application Load Balancer
│   ├── ALB (CCCP-Amazon-ALB) → Public Subnets + ALB SG
│   ├── Target Groups → VPC
│   ├── Listener → ALB + Target Groups
│   └── Listener Rules → Listener + Target Groups
├── ECS
│   ├── Cluster (CCCP-Amazon-Cluster)
│   ├── Frontend Service → Cluster + Private Subnets + ECS SG + Frontend TG + Task Execution Role
│   └── Backend Service → Cluster + Private Subnets + ECS SG + Backend TG + Task Execution Role
├── RDS
│   ├── DB Subnet Group → Private Subnets
│   └── RDS Instance → DB Subnet Group + RDS SG
└── CloudWatch Log Groups (independent)

IAM (independent of VPC)
├── OIDC Provider (GitHub)
├── GitHub Actions Role → OIDC Provider
└── ECS Task Execution Role

ECR (independent)
├── Frontend Repository
└── Backend Repository
```

---

## 9. Import Order Recommendation

Based on dependencies, import in this order:

### Phase 1: Networking Foundation
1. VPC
2. Subnets (all 4)
3. Internet Gateway
4. VPC Endpoint (S3)
5. Route Tables
6. Route Table Associations
7. Security Groups (ALB, ECS, RDS in that order due to references)

### Phase 2: Container Registry
8. ECR Repositories (frontend, backend)

### Phase 3: Load Balancing
9. Target Groups
10. Application Load Balancer
11. Listener
12. Listener Rules

### Phase 4: IAM
13. OIDC Provider
14. IAM Roles (GitHub Actions, ECS Task Execution)
15. IAM Policy Attachments

### Phase 5: Compute
16. ECS Cluster
17. CloudWatch Log Groups
18. ECS Services (DO NOT import task definitions)

### Phase 6: Database
19. RDS Subnet Group
20. RDS Instance

---

## 10. Resources NOT to Import

The following resources should NOT be managed by Terraform:

1. **ECS Task Definitions**
   - Reason: Dynamically created by GitHub Actions during deployment
   - Current: CCCP-Amazon-Frontend:1, CCCP-Amazon-Backend:3

2. **Default VPC Security Group** (sg-035d741686b00527b)
   - Reason: AWS-managed default resource

3. **Main/Default Route Table** (rtb-094da4d9d142d6936)
   - Reason: AWS-managed default resource
   - Decision: Can be imported if needed for explicit control

4. **Default RDS Parameter Group** (default.mysql8.4)
   - Reason: AWS-managed default resource
   - Alternative: Create custom parameter group only if custom settings needed

5. **Default RDS Option Group** (default:mysql-8-4)
   - Reason: AWS-managed default resource

6. **CodeBuild Service Role** (codebuild-CCCP-Amazon-CodeBuild-service-role)
   - Reason: Not currently used by active CI/CD
   - Decision: Confirm if this resource is needed before importing

---

## 11. Security and Compliance Findings

### High Priority
1. ⚠️ **GitHub Actions Role has AdministratorAccess** - Replace with least-privilege policy
2. ⚠️ **RDS Deletion Protection Disabled** - Enable in Terraform
3. ⚠️ **CloudWatch Log Groups have no retention** - Implement retention policy
4. ⚠️ **ECR Image Scanning Disabled** - Enable scan on push
5. ⚠️ **No CloudWatch Log Encryption** - Consider KMS encryption

### Medium Priority
6. 📋 **RDS Backup Retention is 1 day** - Consider increasing to 7+ days
7. 📋 **RDS Multi-AZ Disabled** - Consider for production resilience
8. 📋 **RDS Performance Insights Disabled** - Consider enabling for monitoring
9. 📋 **No ECR Lifecycle Policies** - Implement image retention policy

### Low Priority / Informational
10. ℹ️ **Public Subnets don't auto-assign public IPs** - Intentional for ALB-only access
11. ℹ️ **ECS Services scaled to 0** - Normal for cost management
12. ℹ️ **RDS Instance Stopped** - Normal for development

---

## 12. Terraform Variables Required

The following sensitive values will need to be provided:

```hcl
# Required Variables
variable "db_password" {
  description = "Master password for RDS MySQL instance"
  type        = string
  sensitive   = true
}

variable "aws_account_id" {
  description = "AWS Account ID"
  type        = string
  default     = "463605761271"
}

variable "aws_region" {
  description = "AWS Region"
  type        = string
  default     = "ap-south-1"
}

variable "github_repo" {
  description = "GitHub repository for OIDC trust"
  type        = string
  default     = "Yogeshwar312205@195626097/CCCP_Amazon@1401499902"
}
```

---

## 13. Next Steps

1. ✅ **Phase 1 Complete** - AWS infrastructure inventory created
2. ⏭️ **Phase 2** - Create Terraform project structure
3. ⏭️ **Phase 3** - Configure Terraform provider and backend
4. ⏭️ **Phase 4** - Write Terraform configurations
5. ⏭️ **Phase 5** - Import existing resources
6. ⏭️ **Phase 6** - Validate and test
7. ⏭️ **Phase 7** - Integrate with GitHub Actions

---

## Appendix A: AWS CLI Commands Reference

All commands used for this inventory:

```bash
# Identity verification
aws sts get-caller-identity

# VPC Discovery
aws ec2 describe-vpcs --region ap-south-1
aws ec2 describe-subnets --region ap-south-1 --filters "Name=vpc-id,Values=vpc-0917e9782a133e9df"
aws ec2 describe-internet-gateways --region ap-south-1 --filters "Name=attachment.vpc-id,Values=vpc-0917e9782a133e9df"
aws ec2 describe-route-tables --region ap-south-1 --filters "Name=vpc-id,Values=vpc-0917e9782a133e9df"
aws ec2 describe-vpc-endpoints --region ap-south-1 --filters "Name=vpc-id,Values=vpc-0917e9782a133e9df"
aws ec2 describe-security-groups --region ap-south-1 --filters "Name=vpc-id,Values=vpc-0917e9782a133e9df"

# Load Balancer Discovery
aws elbv2 describe-load-balancers --region ap-south-1
aws elbv2 describe-target-groups --region ap-south-1
aws elbv2 describe-listeners --load-balancer-arn <ARN> --region ap-south-1
aws elbv2 describe-rules --listener-arn <ARN> --region ap-south-1

# ECS Discovery
aws ecs list-clusters --region ap-south-1
aws ecs describe-clusters --clusters "CCCP-Amazon-Cluster" --region ap-south-1
aws ecs list-services --cluster "CCCP-Amazon-Cluster" --region ap-south-1
aws ecs describe-services --cluster "CCCP-Amazon-Cluster" --services <service-names> --region ap-south-1
aws ecs list-task-definitions --region ap-south-1

# ECR Discovery
aws ecr describe-repositories --region ap-south-1

# RDS Discovery
aws rds describe-db-instances --region ap-south-1
aws rds describe-db-subnet-groups --region ap-south-1 --db-subnet-group-name <name>

# IAM Discovery
aws iam list-roles
aws iam get-role --role-name <role-name>
aws iam list-attached-role-policies --role-name <role-name>
aws iam list-open-id-connect-providers
aws iam get-open-id-connect-provider --open-id-connect-provider-arn <ARN>

# CloudWatch Discovery
aws logs describe-log-groups --region ap-south-1 --log-group-name-prefix "/ecs/cccp-amazon"
```

---

**End of Inventory Report**

**Report Author:** Kiro AI Assistant  
**Date:** December 7, 2026  
**Status:** Phase 1 Complete - Ready for Phase 2 (Terraform Configuration)
