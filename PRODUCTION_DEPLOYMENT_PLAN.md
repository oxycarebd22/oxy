# OXY Production Deployment Plan

## Overview

This document describes the production deployment architecture and procedures for the OXY AdSense Publishing Network.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
                        INTERNET (HTTPS)
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
                    LOAD BALANCER (AWS ALB / Cloudflare)
                    - TLS Termination
                    - WAF (OWASP CRS)
                    - Rate Limiting
                    - Health Checks
└─────────────────────────────────────────────────────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
┌───────────────┐      ┌───────────────┐      ┌───────────────┐
│  API Pod 1    │      │  API Pod 2    │      │  API Pod N    │
│  (FastAPI)    │      │  (FastAPI)    │      │  (FastAPI)    │
│  Port 8000    │      │  Port 8000    │      │  Port 8000    │
└───────────────┘      └───────────────┘      └───────────────┘
        │                       │                       │
        └───────────────────────┼───────────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
┌───────────────┐      ┌───────────────┐      ┌───────────────┐
│  Web Pod 1    │      │  Web Pod 2    │      │  Web Pod N    │
│  (Next.js)    │      │  (Next.js)    │      │  (Next.js)    │
│  Port 3000    │      │  Port 3000    │      │  Port 3000    │
└───────────────┘      └───────────────┘      └───────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
┌─────────────────────────────────────────────────────────────────┐
                    POSTGRESQL PRIMARY (RDS / Cloud SQL)
                    - Multi-AZ Deployment
                    - Automated Backups
                    - Read Replicas
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
                    REDIS CLUSTER (ElastiCache / Memorystore)
                    - Session Storage
                    - Rate Limiting
                    - Caching
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
                    OBJECT STORAGE (S3 / GCS)
                    - Media Files
                    - Static Assets
                    - Backups
└─────────────────────────────────────────────────────────────────┘
```

## Infrastructure Components

### 1. Compute (Kubernetes / ECS / Cloud Run)

| Component | Specification | Replicas |
|-----------|---------------|----------|
| API (FastAPI) | 2 vCPU, 4GB RAM | 3-10 (HPA) |
| Web (Next.js) | 1 vCPU, 2GB RAM | 3-10 (HPA) |
| Worker (Celery) | 1 vCPU, 2GB RAM | 2-5 (HPA) |

**Auto-scaling:**
- CPU > 70% → scale up
- CPU < 30% → scale down
- Min: 3, Max: 20

### 2. Database (PostgreSQL 15+)

| Setting | Value |
|---------|-------|
| Instance | db.r6g.xlarge (4 vCPU, 32GB) |
| Storage | 500GB gp3, auto-scaling |
| Multi-AZ | Yes |
| Backup Retention | 30 days |
| Point-in-Time Recovery | Enabled |
| Read Replicas | 2 (cross-AZ) |
| Parameter Group | Custom (see below) |

**PostgreSQL Configuration:**
```ini
# postgresql.conf
max_connections = 200
shared_buffers = 8GB
effective_cache_size = 24GB
work_mem = 64MB
maintenance_work_mem = 1GB
wal_level = replica
max_wal_senders = 10
wal_keep_size = 1GB
hot_standby = on
log_statement = 'ddl'
log_min_duration_statement = 1000
```

### 3. Redis (ElastiCache / Memorystore)

| Setting | Value |
|---------|-------|
| Node Type | cache.r6g.large |
| Replicas | 2 (multi-AZ) |
| Engine | Redis 7.x |
| Eviction Policy | allkeys-lru |
| TTL | Default 24h for sessions |

### 4. Load Balancer (AWS ALB / Cloudflare)

**ALB Configuration:**
- HTTP → HTTPS redirect
- WAF: AWS Managed Rules + Custom rules
- Health Check: `/health` every 30s
- Idle Timeout: 60s
- Access Logs: S3 bucket

**Cloudflare (Alternative):**
- Full TLS (Strict)
- WAF: OWASP Managed Rules
- Rate Limiting: 100 req/min per IP
- Bot Management: Enabled

### 5. TLS/SSL

| Component | Certificate |
|-----------|-------------|
| Load Balancer | ACM (auto-renew) / Let's Encrypt |
| Internal mTLS | cert-manager / SPIFFE |
| Certificate Transparency | Enforced |

**TLS Configuration:**
- TLS 1.2 minimum
- Cipher suites: ECDHE+AESGCM only
- HSTS: max-age=31536000; includeSubDomains; preload
- OCSP Stapling: Enabled

## Environment Variables (Production)

### Backend (.env.production)
```bash
APP_ENV=production
APP_NAME="AdSense Publishing Network API"
APP_VERSION="1.0.0"

# Database (from Secrets Manager)
DATABASE_URL=postgresql+psycopg://{{user}}:{{password}}@{{host}}:5432/adsense_publishing

# Security (from Secrets Manager)
APP_SECRET_KEY={{32+ char random}}
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7

# CORS
CORS_ORIGINS=["https://app.oxy.example.com", "https://admin.oxy.example.com"]

# Redis
REDIS_URL=redis://{{redis-host}}:6379/0

# Media
MEDIA_ROOT=/data/media
MEDIA_CDN_URL=https://cdn.oxy.example.com

# Rate Limiting
RATE_LIMIT_DEFAULT="100/minute"
RATE_LIMIT_LOGIN="5/minute"
RATE_LIMIT_REGISTER="3/minute"

# Security Headers
SECURE_HEADERS_ENABLED=true
HSTS_MAX_AGE=31536000
```

### Frontend (.env.production)
```bash
NEXT_PUBLIC_API_URL=https://api.oxy.example.com/api/v1
NEXT_PUBLIC_SITE_URL=https://app.oxy.example.com
NEXT_PUBLIC_SITE_KEY=main-site

# Security
NEXT_PUBLIC_COOKIE_SAMESITE=strict
```

## Secrets Management

### AWS Secrets Manager / GCP Secret Manager

| Secret | Rotation | Access |
|--------|----------|--------|
| `oxy/prod/database` | 90 days | API pods only |
| `oxy/prod/jwt-secret` | 90 days | API pods only |
| `oxy/prod/redis-password` | 90 days | API/Web pods |
| `oxy/prod/s3-credentials` | 90 days | API pods only |

**Rotation Procedure:**
1. Generate new secret
2. Update in Secrets Manager
3. Rolling restart of affected pods
4. Verify health checks pass
5. Revoke old secret

## CI/CD Pipeline

### Branch Strategy
```
main (protected) ← develop ← feature/*
                  ↓
              staging (auto-deploy)
                  ↓
              production (manual approval)
```

### Pipeline Stages
1. **Lint & Type Check** (parallel backend/frontend)
2. **Unit Tests** (parallel backend/frontend)
3. **Security Scans** (SAST, dependency audit)
3. **E2E Tests** (frontend)
4. **Docker Build & Push** (multi-arch)
5. **Deploy Staging** (auto on develop)
6. **Deploy Production** (manual on main)

### Required Checks Before Merge
- [ ] All tests pass (>80% coverage)
- [ ] No critical/high vulnerabilities
- [ ] Type checking passes
- [ ] Linting passes
- [ ] Security scan clean

## Deployment Procedures

### Staging Deployment (Automatic)
```bash
# Triggered on push to develop
kubectl set image deployment/oxy-api api=ghcr.io/oxy/oxy-backend:develop-<sha>
kubectl set image deployment/oxy-web web=ghcr.io/oxy/oxy-frontend:develop-<sha>
kubectl rollout status deployment/oxy-api
kubectl rollout status deployment/oxy-web
```

### Production Deployment (Manual)
```bash
# 1. Tag release
git tag -a v1.0.0 -m "Release v1.0.0"
git push origin v1.0.0

# 2. Build images
docker buildx build --platform linux/amd64,linux/arm64 \
  -t ghcr.io/oxy/oxy-backend:v1.0.0 \
  -t ghcr.io/oxy/oxy-frontend:v1.0.0 \
  --push .

# 3. Deploy with blue-green
kubectl apply -f k8s/production/blue-green.yaml
# Switch traffic after health checks

# 4. Verify
curl -f https://api.oxy.example.com/health
curl -f https://app.oxy.example.com/

# 5. Monitor
# Check error rates, latency, CPU/memory
```

### Rollback Procedure
```bash
# Quick rollback (last known good)
kubectl rollout undo deployment/oxy-api
kubectl rollout undo deployment/oxy-web

# Or specific revision
kubectl rollout undo deployment/oxy-api --to-revision=5

# Verify
kubectl rollout status deployment/oxy-api
```

## Monitoring & Alerting

### Key Metrics

| Metric | Warning | Critical | Action |
|--------|---------|----------|--------|
| API Error Rate | > 1% | > 5% | Page on-call |
| API Latency (p95) | > 500ms | > 2s | Investigate |
| DB CPU | > 70% | > 90% | Scale read replicas |
| DB Connections | > 150 | > 180 | Check connection leaks |
| Redis Memory | > 70% | > 85% | Increase node size |
| Disk Usage | > 70% | > 85% | Cleanup/Expand |
| Cert Expiry | < 30 days | < 7 days | Renew immediately |

### Alerting Channels
- **Critical**: PagerDuty → On-call rotation
- **Warning**: Slack #alerts
- **Info**: Email daily digest

### Dashboards
- **Grafana**: Infrastructure, Application, Business
- **Sentry**: Error tracking
- **CloudWatch/Cloud Monitoring**: Logs, Metrics

## Logging

### Structured Logging Format
```json
{
  "timestamp": "2026-12-19T10:00:00.000Z",
  "level": "INFO",
  "service": "oxy-api",
  "trace_id": "abc123",
  "span_id": "def456",
  "user_id": 123,
  "site_id": 1,
  "message": "Article published",
  "context": {
    "article_id": 456,
    "action": "publish"
  }
}
```

### Log Retention
| Log Type | Retention | Storage |
|----------|-----------|---------|
| Application | 30 days | CloudWatch/Cloud Logging |
| Audit | 1 year | S3/GCS (encrypted) |
| Security | 2 years | S3/GCS (encrypted) |
| Access | 90 days | S3/GCS |

## Backup & Disaster Recovery

### Backup Schedule
| Type | Frequency | Retention | Target |
|------|-----------|-----------|--------|
| Full DB | Daily 02:00 UTC | 30 days | S3/GCS |
| Incremental | Every 6 hours | 7 days | S3/GCS |
| WAL Archiving | Continuous | 30 days | S3/GCS |
| Config/Secrets | On change | 90 days | Git/Secret Manager |
| Media Files | Daily | 1 year | S3/GCS (versioned) |

### RPO/RTO Targets
| Environment | RPO | RTO |
|-------------|-----|-----|
| Production | 15 min | 1 hour |
| Staging | 1 hour | 4 hours |

### DR Test Schedule
- **Monthly**: Restore test to isolated environment
- **Quarterly**: Full failover drill
- **Annually**: Complete region failover

## Security Hardening Checklist

### Network
- [ ] VPC with private subnets only
- [ ] No public IPs on pods
- [ ] Security groups: least privilege
- [ ] Network policies: deny by default
- [ ] VPC Flow Logs enabled

### Application
- [ ] Non-root containers
- [ ] Read-only root filesystem
- [ ] Drop all capabilities
- [ ] Security contexts defined
- [ ] Pod Security Standards: restricted

### Data
- [ ] Encryption at rest (AES-256)
- [ ] Encryption in transit (TLS 1.2+)
- [ ] Field-level encryption for PII
- [ ] Key rotation automated
- [ ] Backup encryption verified

### Access
- [ ] IAM roles for service accounts (IRSA)
- [ ] No long-lived credentials
- [ ] Just-in-time access for prod
- [ ] Audit logging enabled
- [ ] MFA for all human access

## Cost Optimization

### Right-sizing
- Review CPU/memory weekly
- Use Vertical Pod Autoscaler
- Spot instances for workers

### Storage
- Lifecycle policies for S3/GCS
- Compress backups
- Delete unused volumes

### Database
- Read replicas for reporting
- Connection pooling (PgBouncer)
- Query optimization

## Compliance

### Data Protection
- GDPR: Data subject rights API
- CCPA: Opt-out mechanism
- Data Processing Agreement (DPA) with subprocessors

### Auditing
- SOC 2 Type II readiness
- Annual penetration testing
- Vulnerability scanning (weekly)

## Runbooks

### Common Incidents

| Incident | Runbook |
|----------|---------|
| High error rate | `runbooks/high-error-rate.md` |
| DB connection exhaustion | `runbooks/db-connections.md` |
| Redis OOM | `runbooks/redis-oom.md` |
| Cert expiry | `runbooks/cert-renewal.md` |
| Deployment stuck | `runbooks/deployment-stuck.md` |

### On-Call Escalation
1. Primary on-call (15 min response)
2. Secondary on-call (30 min)
3. Team lead (1 hour)
4. Engineering manager (2 hours)

## Version History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-12-19 | Security Audit | Initial production deployment plan |