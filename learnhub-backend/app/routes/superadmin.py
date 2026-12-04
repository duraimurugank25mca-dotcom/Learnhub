import secrets
import string
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import require_super_admin
from app.models.auth import (
    AdminCollege,
    AdminPermission,
    AuditLog,
    College,
    Permission,
    User,
    UserSession,
)
from app.schemas.admin import (
    AdminAccountCreate,
    AdminAccountOut,
    AdminAccountUpdate,
    AdminAssignCollegesRequest,
    AdminAssignPermissionsRequest,
    AdminCollegeBrief,
    AuditLogOut,
    PermissionOut,
    UserSessionOut,
)
from app.services.audit import log_audit
from app.services.rbac import get_user_permissions, seed_permissions
from app.utils.security import hash_password

router = APIRouter(prefix="/superadmin", tags=["Super Admin Governance"])


def _generate_temp_password(length: int = 10) -> str:
    alphabet = string.ascii_letters + string.digits
    body = "".join(secrets.choice(alphabet) for _ in range(max(6, length - 2)))
    return f"Lh@{body}"


def _serialize_admin(
    admin_user: User, db: Session, temporary_password: Optional[str] = None
) -> AdminAccountOut:
    colleges = (
        db.query(College)
        .join(AdminCollege, AdminCollege.college_id == College.id)
        .filter(AdminCollege.admin_id == admin_user.id)
        .order_by(College.name.asc())
        .all()
    )
    perms = get_user_permissions(db, admin_user)
    return AdminAccountOut(
        id=admin_user.id,
        full_name=admin_user.full_name,
        email=admin_user.email,
        phone=admin_user.phone,
        role=admin_user.role,
        is_active=admin_user.is_active,
        must_change_password=admin_user.must_change_password,
        last_login_at=admin_user.last_login_at,
        created_at=admin_user.created_at,
        assigned_colleges=[AdminCollegeBrief.model_validate(c) for c in colleges],
        permissions=perms,
        temporary_password=temporary_password,
    )


@router.get("/permissions", response_model=list[PermissionOut])
def list_permissions(
    _: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    seed_permissions(db)
    return db.query(Permission).order_by(Permission.module.asc(), Permission.id.asc()).all()


@router.get("/admins", response_model=list[AdminAccountOut])
def list_admins(
    search: Optional[str] = Query(None),
    college_id: Optional[int] = Query(None),
    is_active: Optional[bool] = Query(None),
    _: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    seed_permissions(db)
    query = db.query(User).filter(User.role == "ADMIN")
    if college_id is not None:
        query = query.join(AdminCollege, AdminCollege.admin_id == User.id).filter(
            AdminCollege.college_id == college_id
        )
    if is_active is not None:
        query = query.filter(User.is_active == is_active)
    if search and search.strip():
        p = f"%{search.strip()}%"
        query = query.filter(or_(User.full_name.ilike(p), User.email.ilike(p), User.phone.ilike(p)))
    admins = query.order_by(User.created_at.desc()).all()
    return [_serialize_admin(a, db) for a in admins]


@router.post("/admins", response_model=AdminAccountOut, status_code=status.HTTP_201_CREATED)
def create_admin_account(
    payload: AdminAccountCreate,
    request: Request,
    super_admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    seed_permissions(db)
    email = payload.email.strip().lower()
    if db.query(User).filter(User.email.ilike(email)).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")

    temp_pw = payload.password.strip() if payload.password and payload.password.strip() else _generate_temp_password()
    admin_user = User(
        college_id=None,
        email=email,
        college_roll_id=f"ADM-{secrets.token_hex(3).upper()}",
        full_name=payload.full_name.strip(),
        password_hash=hash_password(temp_pw),
        role="ADMIN",
        phone=payload.phone.strip() if payload.phone else None,
        is_active=payload.is_active,
        must_change_password=True,
    )
    db.add(admin_user)
    db.flush()

    if payload.college_ids:
        valid_colleges = db.query(College.id).filter(College.id.in_(payload.college_ids)).all()
        for (cid,) in valid_colleges:
            db.add(AdminCollege(admin_id=admin_user.id, college_id=cid, assigned_by=super_admin.id))

    if payload.permission_codes:
        perms = db.query(Permission).filter(Permission.code.in_(payload.permission_codes)).all()
        for perm in perms:
            db.add(
                AdminPermission(
                    admin_id=admin_user.id,
                    permission_id=perm.id,
                    granted_by=super_admin.id,
                )
            )

    db.commit()
    db.refresh(admin_user)
    log_audit(
        db,
        action="admin.create",
        resource_type="user",
        resource_id=admin_user.id,
        actor=super_admin,
        details={"email": email, "college_ids": payload.college_ids, "permissions": payload.permission_codes},
        request=request,
    )
    return _serialize_admin(admin_user, db, temporary_password=temp_pw)


@router.put("/admins/{admin_id}", response_model=AdminAccountOut)
def update_admin_account(
    admin_id: int,
    payload: AdminAccountUpdate,
    request: Request,
    super_admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    admin_user = db.query(User).filter(User.id == admin_id, User.role == "ADMIN").first()
    if not admin_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admin account not found")

    if payload.email is not None:
        new_email = payload.email.strip().lower()
        if db.query(User).filter(User.email.ilike(new_email), User.id != admin_id).first():
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already in use")
        admin_user.email = new_email
    if payload.full_name is not None:
        admin_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        admin_user.phone = payload.phone.strip() or None
    if payload.is_active is not None:
        admin_user.is_active = payload.is_active
        if not payload.is_active:
            now = datetime.now(timezone.utc)
            db.query(UserSession).filter(
                UserSession.user_id == admin_id, UserSession.is_revoked.is_(False)
            ).update({"is_revoked": True, "revoked_at": now})

    db.commit()
    db.refresh(admin_user)
    log_audit(
        db,
        action="admin.update",
        resource_type="user",
        resource_id=admin_user.id,
        actor=super_admin,
        details=payload.model_dump(exclude_unset=True),
        request=request,
    )
    return _serialize_admin(admin_user, db)


@router.put("/admins/{admin_id}/colleges", response_model=AdminAccountOut)
def assign_admin_colleges(
    admin_id: int,
    payload: AdminAssignCollegesRequest,
    request: Request,
    super_admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    admin_user = db.query(User).filter(User.id == admin_id, User.role == "ADMIN").first()
    if not admin_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admin account not found")

    db.query(AdminCollege).filter(AdminCollege.admin_id == admin_id).delete()
    if payload.college_ids:
        valid_ids = {r[0] for r in db.query(College.id).filter(College.id.in_(payload.college_ids)).all()}
        for cid in valid_ids:
            db.add(AdminCollege(admin_id=admin_id, college_id=cid, assigned_by=super_admin.id))
    db.commit()

    log_audit(
        db,
        action="admin.assign_colleges",
        resource_type="user",
        resource_id=admin_id,
        actor=super_admin,
        details={"college_ids": payload.college_ids},
        request=request,
    )
    return _serialize_admin(admin_user, db)


@router.put("/admins/{admin_id}/permissions", response_model=AdminAccountOut)
def assign_admin_permissions(
    admin_id: int,
    payload: AdminAssignPermissionsRequest,
    request: Request,
    super_admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    seed_permissions(db)
    admin_user = db.query(User).filter(User.id == admin_id, User.role == "ADMIN").first()
    if not admin_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admin account not found")

    db.query(AdminPermission).filter(AdminPermission.admin_id == admin_id).delete()
    if payload.permission_codes:
        perms = db.query(Permission).filter(Permission.code.in_(payload.permission_codes)).all()
        for perm in perms:
            db.add(
                AdminPermission(
                    admin_id=admin_id,
                    permission_id=perm.id,
                    granted_by=super_admin.id,
                )
            )
    db.commit()

    log_audit(
        db,
        action="admin.assign_permissions",
        resource_type="user",
        resource_id=admin_id,
        actor=super_admin,
        details={"permissions": payload.permission_codes},
        request=request,
    )
    return _serialize_admin(admin_user, db)


@router.post("/admins/{admin_id}/reset-password")
def reset_admin_password(
    admin_id: int,
    request: Request,
    super_admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    admin_user = db.query(User).filter(User.id == admin_id, User.role == "ADMIN").first()
    if not admin_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admin account not found")

    temp_pw = _generate_temp_password()
    admin_user.password_hash = hash_password(temp_pw)
    admin_user.must_change_password = True
    now = datetime.now(timezone.utc)
    db.query(UserSession).filter(
        UserSession.user_id == admin_id, UserSession.is_revoked.is_(False)
    ).update({"is_revoked": True, "revoked_at": now})
    db.commit()

    log_audit(
        db,
        action="admin.reset_password",
        resource_type="user",
        resource_id=admin_id,
        actor=super_admin,
        request=request,
    )
    return {"admin_id": admin_id, "temporary_password": temp_pw}


@router.get("/audit-logs", response_model=list[AuditLogOut])
def list_audit_logs(
    actor_role: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    _: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    q = db.query(AuditLog)
    if actor_role:
        q = q.filter(AuditLog.actor_role == actor_role)
    if action:
        q = q.filter(AuditLog.action.ilike(f"%{action.strip()}%"))
    return q.order_by(AuditLog.created_at.desc()).limit(limit).all()


@router.get("/sessions", response_model=list[UserSessionOut])
def list_sessions(
    user_id: Optional[int] = Query(None),
    _: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    q = db.query(UserSession)
    if user_id is not None:
        q = q.filter(UserSession.user_id == user_id)
    return q.order_by(UserSession.created_at.desc()).limit(100).all()


@router.post("/sessions/{session_id}/revoke")
def revoke_session(
    session_id: int,
    request: Request,
    super_admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    session = db.query(UserSession).filter(UserSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    session.is_revoked = True
    session.revoked_at = datetime.now(timezone.utc)
    db.commit()
    log_audit(
        db,
        action="session.revoke",
        resource_type="user_session",
        resource_id=session_id,
        actor=super_admin,
        request=request,
    )
    return {"message": "Session revoked"}
