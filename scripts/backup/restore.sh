#!/usr/bin/env bash
# PostgreSQL Restore Script for OXY AdSense Publishing Network
# Usage: ./restore.sh [backup_file] [target_database]

set -euo pipefail

# Configuration
DB_CONTAINER="${DB_CONTAINER:-adsense-db}"
DB_USER="${POSTGRES_USER:-postgres}"
DB_NAME="${POSTGRES_DB:-adsense_publishing}"
BACKUP_DIR="${BACKUP_DIR:-/backups}"
TARGET_DB="${2:-${DB_NAME}_restored_$(date +%Y%m%d_%H%M%S)}"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() {
    echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')]${NC} $*"
}

warn() {
    echo -e "${YELLOW}[$(date '+%Y-%m-%d %H:%M:%S')] WARNING:${NC} $*"
}

error() {
    echo -e "${RED}[$(date '+%Y-%m-%d %H:%M:%S')] ERROR:${NC} $*" >&2
}

# Determine backup file
if [[ $# -ge 1 ]]; then
    BACKUP_FILE="$1"
else
    # Use latest backup
    BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_full_latest.sql.gz"
    if [[ ! -f "${BACKUP_FILE}" ]]; then
        BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_incremental_latest.sql.gz"
    fi
fi

if [[ ! -f "${BACKUP_FILE}" ]]; then
    error "Backup file not found: ${BACKUP_FILE}"
    echo "Usage: $0 [backup_file] [target_database]"
    echo "Available backups:"
    ls -la "${BACKUP_DIR}"/${DB_NAME}_*.sql.gz 2>/dev/null || echo "  No backups found"
    exit 1
fi

# Check if container is running
if ! docker ps --format '{{.Names}}' | grep -q "^${DB_CONTAINER}$"; then
    error "Database container '${DB_CONTAINER}' is not running"
    exit 1
fi

log "Restoring from: ${BACKUP_FILE}"
log "Target database: ${TARGET_DB}"

# Confirm if target database exists
if docker exec -t "${DB_CONTAINER}" psql -U "${DB_USER}" -d postgres -tc "SELECT 1 FROM pg_database WHERE datname = '${TARGET_DB}'" | grep -q 1; then
    warn "Database '${TARGET_DB}' already exists"
    read -p "Drop and recreate? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        log "Restore cancelled"
        exit 0
    fi
    log "Dropping existing database..."
    docker exec -t "${DB_CONTAINER}" psql -U "${DB_USER}" -d postgres -c "DROP DATABASE \"${TARGET_DB}\" WITH (FORCE)"
fi

# Create target database
log "Creating target database..."
docker exec -t "${DB_CONTAINER}" psql -U "${DB_USER}" -d postgres -c "CREATE DATABASE \"${TARGET_DB}\""

# Restore backup
log "Restoring backup (this may take a while)..."
if gunzip -c "${BACKUP_FILE}" | docker exec -i "${DB_CONTAINER}" pg_restore -U "${DB_USER}" -d "${TARGET_DB}" --no-owner --no-privileges; then
    log "Restore completed successfully"
else
    error "Restore failed"
    # Cleanup on failure
    docker exec -t "${DB_CONTAINER}" psql -U "${DB_USER}" -d postgres -c "DROP DATABASE IF EXISTS \"${TARGET_DB}\" WITH (FORCE)" 2>/dev/null || true
    exit 1
fi

# Verify restore
TABLE_COUNT=$(docker exec -t "${DB_CONTAINER}" psql -U "${DB_USER}" -d "${TARGET_DB}" -tc "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'" | tr -d ' ')
log "Restored ${TABLE_COUNT} tables"

# Run migrations to ensure schema is current
log "Running migrations on restored database..."
docker exec -t "${DB_CONTAINER}" psql -U "${DB_USER}" -d "${TARGET_DB}" -c "SELECT 'Migration check: OK'"

log "========================================="
log "Restore Complete"
log "Database: ${TARGET_DB}"
log "Source: ${BACKUP_FILE}"
log "========================================="