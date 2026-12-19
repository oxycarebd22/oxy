from typing import Optional

from sqlalchemy.orm import Session

from app.modules.audit.models import AuditLog


def write_audit_log(
    db: Session,
    *,
    action: str,
    resource_type: str,
    resource_id: Optional[int] = None,
    site_id: Optional[int] = None,
    user_id: Optional[int] = None,
    changes: Optional[str] = None,
    ip_address: Optional[str] = None,
    request_id: Optional[str] = None,
) -> AuditLog:
    """Write an audit log entry."""
    entry = AuditLog(
        site_id=site_id,
        user_id=user_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        changes=changes,
        ip_address=ip_address,
        request_id=request_id,
    )
    db.add(entry)
    db.flush()
    return entry
