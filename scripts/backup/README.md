# Database Backup and Recovery Procedures

## Overview

This document describes the backup and recovery procedures for the OXY AdSense Publishing Network PostgreSQL database.

## Backup Strategy

### Backup Types

| Type | Frequency | Retention | Description |
|------|-----------|-----------|-------------|
| **Full** | Daily (02:00 UTC) | 30 days | Complete database dump |
| **Incremental** | Every 6 hours | 7 days | Changes since last full backup |

### Storage

- **Local**: `./backups/` directory (development)
- **Production**: S3-compatible storage with versioning and cross-region replication
- **Format**: PostgreSQL custom format (`.dump`) compressed with gzip

### Backup Contents

- All schemas and data
- Excludes: `pg_stat_*`, `pg_toast_*`, temporary tables
- Includes: Roles, permissions, sequences, functions

---

## Running Backups

### Development (PowerShell)

```powershell
# Full backup
.\scripts\backup\Backup-Database.ps1 -BackupType Full -RetentionDays 30

# Incremental backup
.\scripts\backup\Backup-Database.ps1 -BackupType Incremental -RetentionDays 7
```

### Development (Bash/Linux)

```bash
# Full backup
./scripts/backup/backup.sh full 30

# Incremental backup
./scripts/backup/backup.sh incremental 7
```

### Production (Cron)

```cron
# Daily full backup at 02:00 UTC
0 2 * * * /opt/oxy/scripts/backup/backup.sh full 30 >> /var/log/oxy-backup.log 2>&1

# Incremental every 6 hours
0 */6 * * * /opt/oxy/scripts/backup/backup.sh incremental 7 >> /var/log/oxy-backup.log 2>&1
```

---

## Restoring Backups

### Development (PowerShell)

```powershell
# Restore latest full backup to new database
.\scripts\backup\Restore-Database.ps1 -BackupFile .\backups\adsense_publishing_Full_latest.sql.gz

# Restore specific backup to named database
.\scripts\backup\Restore-Database.ps1 -BackupFile .\backups\adsense_publishing_Full_20261219_020000.sql.gz -TargetDatabase oxy_restore_20261219 -Force
```

### Development (Bash/Linux)

```bash
# Restore latest full backup
./scripts/backup/restore.sh

# Restore specific backup
./scripts/backup/restore.sh /backups/adsense_publishing_Full_20261219_020000.sql.gz oxy_restore_20261219
```

### Production Emergency Restore

```bash
# 1. Stop application traffic
kubectl scale deployment oxy-api --replicas=0

# 2. Restore to new database
./scripts/backup/restore.sh /backups/adsense_publishing_Full_latest.sql.gz oxy_production_restored

# 3. Verify data integrity
./scripts/backup/verify-restore.sh oxy_production_restored

# 4. Switch DNS / update connection string
# 5. Restart application
kubectl scale deployment oxy-api --replicas=3
```

---

## Backup Verification

### Automated Verification

Run weekly to ensure backups are valid:

```bash
#!/bin/bash
# verify-backups.sh
BACKUP_DIR="/backups"
DB_CONTAINER="adsense-db"
DB_USER="postgres"
DB_NAME="adsense_publishing"

for backup in "$BACKUP_DIR"/${DB_NAME}_Full_*.sql.gz; do
    if gzip -t "$backup" 2>/dev/null; then
        echo "✓ $backup: OK"
    else
        echo "✗ $backup: CORRUPT"
        # Alert on-call
    fi
done
```

### Test Restore (Monthly)

```bash
# Monthly test restore to verify recovery procedures
./scripts/backup/restore.sh /backups/adsense_publishing_Full_latest.sql.gz oxy_test_restore_$(date +%Y%m)
# Run integration tests against restored database
# Cleanup
docker exec adsense-db psql -U postgres -d postgres -c "DROP DATABASE oxy_test_restore_$(date +%Y%m) WITH (FORCE)"
```

---

## Recovery Point Objectives (RPO) / Recovery Time Objectives (RTO)

| Environment | RPO | RTO | Backup Frequency |
|-------------|-----|-----|------------------|
| Development | 6 hours | 30 minutes | Every 6 hours (incremental) |
| Staging | 1 hour | 15 minutes | Every hour (incremental) |
| Production | 15 minutes | 5 minutes | Continuous (WAL archiving) |

---

## Production: WAL Archiving (Continuous Backup)

For production, use PostgreSQL WAL archiving for point-in-time recovery (PITR):

### Primary Server Configuration (`postgresql.conf`)

```ini
wal_level = replica
archive_mode = on
archive_command = 'aws s3 cp %p s3://oxy-backups/wal/%f || exit 1'
max_wal_senders = 10
wal_keep_segments = 64
```

### WAL-G Setup (Recommended)

```bash
# Install wal-g
GO111MODULE=on go install github.com/wal-g/wal-g@latest

# Configure
export WALG_S3_PREFIX=s3://oxy-backups/wal
export AWS_REGION=us-east-1

# Push base backup daily
0 2 * * * wal-g backup-push /var/lib/postgresql/data

# Push WAL continuously
wal-g wal-push /var/lib/postgresql/data/archive_status/%f
```

### Point-in-Time Recovery

```bash
# Restore to specific timestamp
wal-g backup-fetch /var/lib/postgresql/data LATEST --target-time="2026-12-19 14:30:00"

# Configure recovery.signal and restore_command in postgresql.conf
# Start PostgreSQL - it will replay WAL to target time
```

---

## Monitoring and Alerting

### Key Metrics to Monitor

| Metric | Warning | Critical |
|--------|---------|----------|
| Backup age | > 25 hours | > 30 hours |
| Backup size change | > 50% | > 100% |
| Backup duration | > 30 min | > 60 min |
| Restore test age | > 30 days | > 60 days |

### Alerting Rules (Prometheus)

```yaml
- alert: BackupTooOld
  expr: time() - backup_timestamp_seconds > 86400
  for: 1h
  labels:
    severity: critical
  annotations:
    summary: "Database backup is older than 24 hours"

- alert: BackupSizeAnomaly
  expr: abs(backup_size_bytes - backup_size_bytes[24h:]) / backup_size_bytes[24h:] > 0.5
  for: 5m
  labels:
    severity: warning
  annotations:
    summary: "Backup size changed by more than 50%"
```

---

## Disaster Recovery Checklist

### Pre-Incident
- [ ] Backup scripts tested monthly
- [ ] Restore procedures documented and tested
- [ ] Off-site backup storage configured
- [ ] RTO/RPO targets defined and communicated
- [ ] On-call runbook accessible

### During Incident
1. [ ] Assess impact and data loss window
2. [ ] Choose recovery strategy (PITR / full restore / replica promotion)
3. [ ] Execute recovery procedure
4. [ ] Verify data integrity
5. [ ] Switch traffic to recovered database
6. [ ] Monitor for issues
7. [ ] Document incident and lessons learned

### Post-Incident
- [ ] Root cause analysis
- [ ] Update procedures if needed
- [ ] Test restored system thoroughly
- [ ] Communicate to stakeholders

---

## Security Considerations

- Encrypt backups at rest (AES-256)
- Encrypt backups in transit (TLS 1.2+)
- Restrict backup access to authorized personnel only
- Audit backup access logs
- Rotate encryption keys annually
- Never store backup credentials in code

---

## File Locations

| File | Purpose |
|------|---------|
| `scripts/backup/backup.sh` | Linux/macOS backup script |
| `scripts/backup/restore.sh` | Linux/macOS restore script |
| `scripts/backup/Backup-Database.ps1` | Windows PowerShell backup |
| `scripts/backup/Restore-Database.ps1` | Windows PowerShell restore |
| `scripts/backup/README.md` | This documentation |

---

## Version History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-12-19 | Security Audit | Initial backup/recovery procedures |