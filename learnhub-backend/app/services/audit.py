from typing import Any, Optional

from fastapi import Request
from sqlalchemy.orm import Session

from app.models.auth import AuditLog, User


def log_audit(
    db: Session,
    *,
    action: str,
    resource_type: str,
    resource_id: Optional[Any] = None,
    actor: Optional[User] = None,
    actor_email: Optional[str] = None,
    actor_role: Optional[str] = None,
    college_id: Optional[int] = None,
    details: Optional[dict[str, Any]] = None,
    request: Optional[Request] = None,
) -> None:
    ip_address = None
    if request is not None and request.client is not None:
        ip_address = request.client.host

    entry = AuditLog(
        actor_id=actor.id if actor else None,
        actor_email=actor.email if actor else actor_email,
        actor_role=actor.role if actor else actor_role,
        action=action,
        resource_type=resource_type,
        resource_id=str(resource_id) if resource_id is not None else None,
        college_id=college_id,
        details=details,
        ip_address=ip_address,
    )
    db.add(entry)
    db.commit()
