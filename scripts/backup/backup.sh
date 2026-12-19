#!/usr/bin/env bash
# PostgreSQL Backup Script for OXY AdSense Publishing Network
# Usage: ./backup.sh [full|incremental] [retention_days]

set -euo pipefail

# Configuration
DB_CONTAINER="${DB_CONTAINER:-adsense-db}"
DB_USER="${POSTGRES_USER:-postgres}"
DB_NAME="${POSTGRES_DB:-adsense_publishing}"
BACKUP_DIR="${BACKUP_DIR:-/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
BACKUP_TYPE="${1:-full}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_${BACKUP_TYPE}_${TIMESTAMP}.sql.gz"
LATEST_LINK="${BACKUP_DIR}/${DB_NAME}_${BACKUP_TYPE}_latest.sql.gz"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log() {
    echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')]${NC} $*"
}

warn() {
    echo -e "${YELLOW}[$(date '+%Y-%m-%d %H:%M:%S')] WARNING:${NC} $*"
}

error() {
    echo -e "${RED}[$(date '+%Y-%m-%d %H:%M:%S')] ERROR:${NC} $*" >&2
}

# Check if container is running
if ! docker ps --format '{{.Names}}' | grep -q "^${DB_CONTAINER}$"; then
    error "Database container '${DB_CONTAINER}' is not running"
    exit 1
fi

# Create backup directory
mkdir -p "${BACKUP_DIR}"

log "Starting ${BACKUP_TYPE} backup of ${DB_NAME}..."

# Perform backup
if docker exec -t "${DB_CONTAINER}" pg_dump -U "${DB_USER}" -d "${DB_NAME}" \
    --no-owner --no-privileges --format=custom --compress=9 \
    | gzip > "${BACKUP_FILE}"; then
    log "Backup completed: ${BACKUP_FILE}"
else
    error "Backup failed"
    rm -f "${BACKUP_FILE}"
    exit 1
fi

# Verify backup integrity
if gzip -t "${BACKUP_FILE}" 2>/dev/null; then
    log "Backup integrity verified"
else
    error "Backup integrity check failed"
    rm -f "${BACKUP_FILE}"
    exit 1
fi

# Create/update latest symlink
ln -sf "$(basename "${BACKUP_FILE}")" "${LATEST_LINK}"
log "Latest backup link updated"

# Cleanup old backups
log "Cleaning up backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -name "${DB_NAME}_${BACKUP_TYPE}_*.sql.gz" -mtime +${RETENTION_DAYS} -delete
log "Cleanup completed"

# Output backup info
BACKUP_SIZE=$(du -h "${BACKUP_FILE}" | cut -f1)
log "Backup size: ${BACKUP_SIZE}"
log "Backup location: ${BACKUP_FILE}"

# If incremental, also create a base reference for next incremental
if [[ "${BACKUP_TYPE}" == "incremental" ]]; then
    BASE_FILE="${BACKUP_DIR}/${DB_NAME}_base_latest.sql.gz"
    if [[ ! -f "${BASE_FILE}" ]]; then
        ln -sf "$(basename "${BACKUP_FILE}")" "${BASE_FILE}"
        log "Base backup reference created for incremental backups"
    fi
fi