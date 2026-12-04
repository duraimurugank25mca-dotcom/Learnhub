from sqlalchemy.orm import Session

from app.models.auth import AdminCollege, AdminPermission, Permission, User

PERMISSION_CATALOG: list[tuple[str, str, str, str]] = [
    ("dashboard.view", "View Dashboard", "dashboard", "Access administrative dashboard metrics"),
    ("colleges.view", "View Colleges", "colleges", "View college directory and stats"),
    ("colleges.create", "Create Colleges", "colleges", "Add new colleges to the platform"),
    ("colleges.update", "Update Colleges", "colleges", "Edit or deactivate colleges"),
    ("admins.view", "View Admins", "admins", "View Admin accounts"),
    ("admins.create", "Create Admins", "admins", "Create new Admin accounts"),
    ("admins.update", "Update Admins", "admins", "Edit, activate/deactivate, or reset Admin accounts"),
    ("admins.assign_colleges", "Assign Admin Colleges", "admins", "Assign colleges to Admin accounts"),
    ("admins.assign_permissions", "Assign Admin Permissions", "admins", "Grant or revoke Admin permissions"),
    ("students.view", "View Students", "students", "View student profiles and lists"),
    ("students.create", "Create Students", "students", "Register new student accounts"),
    ("students.update", "Update Students", "students", "Edit or deactivate student accounts"),
    ("courses.create", "Create Courses", "courses", "Create new courses and categories"),
    ("courses.update", "Update Courses", "courses", "Edit, publish, or delete courses and categories"),
    ("lessons.create", "Manage Sections & Lessons", "lessons", "Create, edit, and reorder sections and lessons"),
    ("tests.create", "Manage Tests & Questions", "tests", "Create, edit, publish tests and questions"),
    ("reports.view", "View Reports & Results", "reports", "View test results and engagement analytics"),
    ("audit_logs.view", "View Audit Logs", "audit_logs", "View platform security audit logs"),
]

ALL_PERMISSION_CODES = [code for code, _, _, _ in PERMISSION_CATALOG]


def seed_permissions(db: Session) -> list[Permission]:
    existing = {p.code: p for p in db.query(Permission).all()}
    created = False
    for code, name, module, desc in PERMISSION_CATALOG:
        if code not in existing:
            perm = Permission(code=code, name=name, module=module, description=desc)
            db.add(perm)
            existing[code] = perm
            created = True
    if created:
        db.commit()
    return list(existing.values())


def get_user_permissions(db: Session, user: User) -> list[str]:
    if user.role == "SUPER_ADMIN":
        return list(ALL_PERMISSION_CODES)
    if user.role != "ADMIN":
        return []
    rows = (
        db.query(Permission.code)
        .join(AdminPermission, AdminPermission.permission_id == Permission.id)
        .filter(AdminPermission.admin_id == user.id)
        .all()
    )
    return sorted({row[0] for row in rows})


def get_admin_college_ids(db: Session, user: User) -> list[int]:
    if user.role != "ADMIN":
        return []
    rows = (
        db.query(AdminCollege.college_id)
        .filter(AdminCollege.admin_id == user.id)
        .all()
    )
    return sorted({row[0] for row in rows})
