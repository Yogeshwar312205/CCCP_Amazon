# ============================================
# RDS MySQL Instance Configuration
# ============================================

resource "aws_db_instance" "main" {
  identifier = "cccp-amazon-mysql"

  # Engine Configuration
  engine         = "mysql"
  engine_version = "8.4.9"
  instance_class = var.db_instance_class

  # Database Configuration
  db_name  = var.db_name
  username = var.db_username
  password = var.db_password
  port     = 3306

  # Storage Configuration
  allocated_storage     = var.db_allocated_storage
  max_allocated_storage = var.db_max_allocated_storage
  storage_type          = "gp2"
  storage_encrypted     = true
  # Note: KMS key will be imported from existing instance
  # kms_key_id = "arn:aws:kms:ap-south-1:463605761271:key/6f519615-33d6-4191-8c47-28e0d2eb0af9"

  # Network Configuration
  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.rds.id]
  publicly_accessible    = false
  availability_zone      = var.availability_zones[0]
  multi_az               = false

  # Backup Configuration
  backup_retention_period   = var.db_backup_retention_period
  backup_window             = "21:57-22:27"
  maintenance_window        = "tue:09:19-tue:09:49"
  skip_final_snapshot       = true # Preserve existing setting
  final_snapshot_identifier = "${var.project_name}-final-snapshot-${formatdate("YYYY-MM-DD-hhmm", timestamp())}"
  copy_tags_to_snapshot     = true

  # Advanced Configuration
  auto_minor_version_upgrade = true
  deletion_protection        = false # Preserve existing setting # Changed from false to true for safety

  # Parameter and Option Groups (using defaults)
  parameter_group_name = "default.mysql8.4"
  option_group_name    = "default:mysql-8-4"

  # Monitoring
  enabled_cloudwatch_logs_exports = []
  performance_insights_enabled    = false
  monitoring_interval             = 0

  # Authentication
  iam_database_authentication_enabled = false

  tags = merge(
    local.common_tags,
    {
      Name = "cccp-amazon-mysql"
    }
  )

  lifecycle {
    prevent_destroy = true
    ignore_changes = [
      # Ignore password changes after initial creation
      password,
      # Ignore final_snapshot_identifier to avoid timestamp conflicts
      final_snapshot_identifier
    ]
  }
}
