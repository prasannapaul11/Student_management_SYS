from collections import Counter
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Student, Department, ActivityLog, User
from .auth import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/summary")
def summary(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    students = db.query(Student).all()
    status_counts = Counter(student.status for student in students)
    return {
        "total_students": len(students),
        "active_students": status_counts.get("Active", 0),
        "graduated_students": status_counts.get("Graduated", 0),
        "total_departments": db.query(Department).count(),
        "inactive_students": status_counts.get("Inactive", 0),
        "suspended_students": status_counts.get("Suspended", 0),
    }


@router.get("/department-statistics")
def department_statistics(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    departments = db.query(Department).all()
    return [{"name": dept.department_name, "students": len(dept.students)} for dept in departments]


@router.get("/year-statistics")
def year_statistics(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    counts = Counter(student.academic_year for student in db.query(Student).all())
    return [{"year": year, "students": count} for year, count in sorted(counts.items())]


@router.get("/recent-activity")
def recent_activity(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    logs = db.query(ActivityLog).order_by(ActivityLog.timestamp.desc()).limit(10).all()
    return [{"id": log.id, "action": log.action, "entity_type": log.entity_type,
             "entity_id": log.entity_id, "description": log.description,
             "timestamp": log.timestamp.isoformat()} for log in logs]
