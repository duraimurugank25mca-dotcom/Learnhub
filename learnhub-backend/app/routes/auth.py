import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.dependencies.auth import get_current_token_jti, get_current_user
from app.models.auth import AdminCollege, College, User, UserSession
from app.schemas.auth import (
    CollegeOut,
    FirstLoginPasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    PasswordChangeRequest,
    ProfileUpdateRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserOut,
)
from app.services.audit import log_audit
from app.services.rbac import get_user_permissions, seed_permissions
from app.utils.security import create_access_token, hash_password, verify_password

router = APIRouter(tags=["Authentication"])
settings = get_settings()


def _get_assigned_colleges(db: Session, user: User) -> list[College]:
    if user.role != "ADMIN":
        return []
    return (
        db.query(College)
        .join(AdminCollege, AdminCollege.college_id == College.id)
        .filter(AdminCollege.admin_id == user.id, College.is_active.is_(True))
        .order_by(College.name.asc())
        .all()
    )


def _serialize_user(user: User, db: Session) -> UserOut:
    seed_permissions(db)
    perms = get_user_permissions(db, user)
    assigned_cols = _get_assigned_colleges(db, user)
    return UserOut(
        id=user.id,
        college_id=user.college_id,
        college_name=user.college.name if user.college else None,
        college_code=user.college.code if user.college else None,
        email=user.email,
        college_roll_id=user.college_roll_id,
        full_name=user.full_name,
        role=user.role,
        phone=user.phone,
        department=user.department,
        year_of_study=user.year_of_study,
        avatar_url=user.avatar_url,
        is_active=user.is_active,
        must_change_password=user.must_change_password,
        last_login_at=user.last_login_at,
        permissions=perms,
        assigned_colleges=[CollegeOut.model_validate(c) for c in assigned_cols],
        created_at=user.created_at,
    )


def _perform_login(
    payload: LoginRequest,
    db: Session,
    request: Optional[Request] = None,
) -> TokenResponse:
    identifier = payload.identifier.strip()
    college: Optional[College] = None

    if payload.login_type == "student":
        if payload.college_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="College selection is required for student login",
            )
        college = db.query(College).filter(College.id == payload.college_id).first()
        if not college or not college.is_active:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected college was not found or is currently inactive",
            )
        user = (
            db.query(User)
            .filter(
                or_(
                    User.email.ilike(identifier),
                    User.college_roll_id.ilike(identifier),
                )
            )
            .first()
        )
    else:
        # Super Admin and Admin log in strictly with Email + Password
        if payload.college_id is not None:
            college = db.query(College).filter(College.id == payload.college_id).first()
            if not college or not college.is_active:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Selected college was not found or is currently inactive",
                )
        user = db.query(User).filter(User.email.ilike(identifier)).first()

    if not user or not verify_password(payload.password, user.password_hash):
        log_audit(
            db,
            action="auth.login_failed",
            resource_type="auth",
            actor_email=identifier,
            actor_role=payload.login_type.upper(),
            details={"login_type": payload.login_type},
            request=request,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/college ID or password",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated. Contact the administrator.",
        )

    # Strict role validation per login flow
    expected_role = {
        "superadmin": "SUPER_ADMIN",
        "admin": "ADMIN",
        "student": "STUDENT",
    }[payload.login_type]

    if user.role != expected_role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This account cannot sign in via {payload.login_type} login.",
        )

    # Role-specific college verification
    selected_college: Optional[College] = college
    if user.role == "STUDENT":
        if not college or user.college_id != college.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"You are not registered under {college.code if college else 'this college'}. Please select your assigned college.",
            )
    elif user.role == "ADMIN":
        assigned = _get_assigned_colleges(db, user)
        if not assigned:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No active colleges are assigned to your Admin account. Contact Super Admin.",
            )
        assigned_ids = {c.id for c in assigned}
        if college is not None:
            if college.id not in assigned_ids:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"You are not assigned to {college.code}. Please select an assigned college.",
                )
            selected_college = college
        else:
            selected_college = assigned[0]

    expire_minutes = (
        settings.REMEMBER_ME_EXPIRE_MINUTES
        if payload.remember_me
        else settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
    jti = uuid.uuid4().hex
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=expire_minutes)

    access_token = create_access_token(
        subject=str(user.id),
        role=user.role,
        college_id=user.college_id,
        selected_college_id=selected_college.id if selected_college else None,
        expires_delta=timedelta(minutes=expire_minutes),
        jti=jti,
    )

    session = UserSession(
        user_id=user.id,
        token_jti=jti,
        role=user.role,
        college_id=selected_college.id if selected_college else None,
        is_revoked=False,
        expires_at=expires_at,
        ip_address=request.client.host if request and request.client else None,
        user_agent=(request.headers.get("user-agent") or "")[:300] if request else None,
    )
    user.last_login_at = now
    db.add(session)
    db.commit()
    db.refresh(user)

    log_audit(
        db,
        action="auth.login_success",
        resource_type="user_session",
        resource_id=session.id,
        actor=user,
        college_id=selected_college.id if selected_college else None,
        details={"login_type": payload.login_type},
        request=request,
    )

    return TokenResponse(
        access_token=access_token,
        user=_serialize_user(user, db),
        selected_college=CollegeOut.model_validate(selected_college) if selected_college else None,
    )


@router.get("/colleges", response_model=list[CollegeOut])
def list_active_colleges(db: Session = Depends(get_db)):
    """Public endpoint returning all active institutions for the College Selection screen."""
    return (
        db.query(College)
        .filter(College.is_active.is_(True))
        .order_by(College.id.asc())
        .all()
    )


@router.post("/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    return _perform_login(payload, db, request)


@router.post("/auth/superadmin/login", response_model=TokenResponse)
def superadmin_login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    payload.login_type = "superadmin"
    return _perform_login(payload, db, request)


@router.post("/auth/admin/login", response_model=TokenResponse)
def admin_login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    payload.login_type = "admin"
    return _perform_login(payload, db, request)


@router.post("/auth/student/login", response_model=TokenResponse)
def student_login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    payload.login_type = "student"
    return _perform_login(payload, db, request)


@router.post("/auth/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    identifier = payload.identifier.strip()
    expected_role = {
        "superadmin": "SUPER_ADMIN",
        "admin": "ADMIN",
        "student": "STUDENT",
    }[payload.login_type]
    user = (
        db.query(User)
        .filter(
            or_(
                User.email.ilike(identifier),
                User.college_roll_id.ilike(identifier),
            ),
            User.role == expected_role,
        )
        .first()
    )

    response_data = {
        "message": "If an account matches those details, a password reset token has been generated."
    }

    if user and (user.role in ("SUPER_ADMIN", "ADMIN") or user.college_id == payload.college_id):
        token = secrets.token_urlsafe(24)
        user.reset_token = token
        user.reset_token_expires_at = datetime.now(timezone.utc) + timedelta(minutes=30)
        db.commit()
        if settings.ENVIRONMENT == "development":
            response_data["dev_reset_token"] = token

    return response_data


@router.post("/auth/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.reset_token == payload.token).first()
    exp = user.reset_token_expires_at if user else None
    if exp and exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if not user or not exp or exp < datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token",
        )

    user.password_hash = hash_password(payload.new_password)
    user.must_change_password = False
    user.reset_token = None
    user.reset_token_expires_at = None
    db.commit()
    return {"message": "Password has been reset successfully. You can now log in."}


@router.get("/auth/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _serialize_user(current_user, db)


@router.put("/auth/me", response_model=UserOut)
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone.strip() or None
    if payload.department is not None:
        current_user.department = payload.department.strip() or None
    if payload.year_of_study is not None:
        current_user.year_of_study = payload.year_of_study.strip() or None

    db.commit()
    db.refresh(current_user)
    return _serialize_user(current_user, db)


@router.post("/auth/change-password")
def change_password(
    payload: PasswordChangeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )
    current_user.password_hash = hash_password(payload.new_password)
    current_user.must_change_password = False
    db.commit()
    log_audit(
        db,
        action="auth.change_password",
        resource_type="user",
        resource_id=current_user.id,
        actor=current_user,
    )
    return {"message": "Password updated successfully"}


@router.post("/auth/first-login-password", response_model=UserOut)
def complete_first_login_password(
    payload: FirstLoginPasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.password_hash = hash_password(payload.new_password)
    current_user.must_change_password = False
    db.commit()
    db.refresh(current_user)
    return _serialize_user(current_user, db)


@router.post("/auth/logout")
def logout(
    request: Request,
    jti: Optional[str] = Depends(get_current_token_jti),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if jti:
        session = db.query(UserSession).filter(UserSession.token_jti == jti).first()
        if session and not session.is_revoked:
            session.is_revoked = True
            session.revoked_at = datetime.now(timezone.utc)
            db.commit()
    log_audit(
        db,
        action="auth.logout",
        resource_type="user",
        resource_id=current_user.id,
        actor=current_user,
        request=request,
    )
    return {"message": "Logged out successfully"}
