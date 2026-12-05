from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Department, ActivityLog, User
from ..schemas import DepartmentCreate, DepartmentUpdate, DepartmentOut
from .auth import get_current_user

router = APIRouter(prefix="/api/departments", tags=["Departments"])


def department_out(db: Session, department: Department):
    data = DepartmentOut.model_validate(department)
    data.student_count = db.query(__import__("app.models", fromlist=["Student"]).Student).filter_by(department_id=department.id).count()
    return data


@router.get("", response_model=list[DepartmentOut])
def list_departments(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    departments = db.query(Department).order_by(Department.department_name).all()
    return [department_out(db, item) for item in departments]


@router.get("/{department_id}", response_model=DepartmentOut)
def get_department(department_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    department = db.get(Department, department_id)
    if not department:
        raise HTTPException(404, "Department not found")
    return department_out(db, department)


@router.post("", response_model=DepartmentOut, status_code=201)
def create_department(payload: DepartmentCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    code = payload.department_code.strip().upper()
    if db.query(Department).filter(Department.department_code == code).first():
        raise HTTPException(409, "Department code already exists")
    department = Department(**payload.model_dump(), department_code=code)
    db.add(department)
    db.flush()
    db.add(ActivityLog(user_id=user.id, action="Department created", entity_type="department", entity_id=str(department.id), description=f"Created department {department.department_name}"))
    db.commit()
    db.refresh(department)
    return department_out(db, department)


@router.put("/{department_id}", response_model=DepartmentOut)
def update_department(department_id: int, payload: DepartmentUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    department = db.get(Department, department_id)
    if not department:
        raise HTTPException(404, "Department not found")
    code = payload.department_code.strip().upper()
    existing = db.query(Department).filter(Department.department_code == code, Department.id != department_id).first()
    if existing:
        raise HTTPException(409, "Department code already exists")
    for key, value in payload.model_dump().items():
        setattr(department, key, value if key != "department_code" else code)
    db.add(ActivityLog(user_id=user.id, action="Department updated", entity_type="department", entity_id=str(department.id), description=f"Updated department {department.department_name}"))
    db.commit()
    db.refresh(department)
    return department_out(db, department)


@router.delete("/{department_id}")
def delete_department(department_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    department = db.get(Department, department_id)
    if not department:
        raise HTTPException(404, "Department not found")
    if department.students:
        raise HTTPException(409, "Cannot delete a department that contains students")
    name = department.department_name
    db.delete(department)
    db.add(ActivityLog(user_id=user.id, action="Department deleted", entity_type="department", entity_id=str(department_id), description=f"Deleted department {name}"))
    db.commit()
    return {"message": "Department deleted"}
