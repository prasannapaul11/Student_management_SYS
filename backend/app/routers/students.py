import csv
import io
from math import ceil
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy import or_
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Student, Department, ActivityLog, User
from ..schemas import StudentCreate, StudentUpdate, StudentOut, PaginatedStudents
from .auth import get_current_user

router = APIRouter(prefix="/api/students", tags=["Students"])


def apply_filters(query, search=None, department=None, academic_year=None, semester=None,
                  admission_year=None, status=None, gender=None, sort="name"):
    if search:
        pattern = f"%{search}%"
        query = query.filter(or_(Student.full_name.ilike(pattern), Student.student_id.ilike(pattern),
                                 Student.email.ilike(pattern), Student.phone.ilike(pattern)))
    if department:
        query = query.filter(Student.department_id == department)
    if academic_year:
        query = query.filter(Student.academic_year == academic_year)
    if semester:
        query = query.filter(Student.semester == semester)
    if admission_year:
        query = query.filter(Student.admission_year == admission_year)
    if status:
        query = query.filter(Student.status == status)
    if gender:
        query = query.filter(Student.gender == gender)
    if sort == "student_id":
        query = query.order_by(Student.student_id)
    elif sort == "admission":
        query = query.order_by(Student.admission_year.desc(), Student.full_name)
    else:
        query = query.order_by(Student.full_name)
    return query


@router.get("", response_model=PaginatedStudents)
def list_students(
    page: int = Query(1, ge=1), page_size: int = Query(10, ge=1, le=100),
    search: str = None, department: int = None, academic_year: str = None,
    semester: int = None, admission_year: int = None, status: str = None,
    gender: str = None, sort: str = "name",
    db: Session = Depends(get_db), _: User = Depends(get_current_user),
):
    query = apply_filters(db.query(Student), search, department, academic_year, semester,
                          admission_year, status, gender, sort)
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return {"items": items, "total": total, "page": page, "page_size": page_size,
            "pages": ceil(total / page_size) if total else 0}


@router.get("/export/csv")
def export_csv(
    search: str = None, department: int = None, academic_year: str = None,
    semester: int = None, admission_year: int = None, status: str = None,
    gender: str = None, sort: str = "name",
    db: Session = Depends(get_db), _: User = Depends(get_current_user),
):
    query = apply_filters(db.query(Student), search, department, academic_year, semester,
                          admission_year, status, gender, sort)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["student_id", "full_name", "email", "phone", "gender", "date_of_birth",
                     "department", "course", "academic_year", "semester", "admission_year",
                     "address", "status"])
    for student in query.all():
        writer.writerow([student.student_id, student.full_name, student.email, student.phone,
                         student.gender, student.date_of_birth or "", student.department.department_name,
                         student.course, student.academic_year, student.semester, student.admission_year,
                         student.address, student.status])
    output.seek(0)
    return StreamingResponse(iter([output.getvalue()]), media_type="text/csv",
                             headers={"Content-Disposition": "attachment; filename=students.csv"})


@router.get("/{student_id}", response_model=StudentOut)
def get_student(student_id: str, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    student = db.query(Student).filter(Student.student_id == student_id).first()
    if not student:
        raise HTTPException(404, "Student not found")
    return student


@router.post("", response_model=StudentOut, status_code=201)
def create_student(payload: StudentCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if db.query(Student).filter(Student.student_id == payload.student_id).first():
        raise HTTPException(409, "Student ID already exists")
    if db.query(Student).filter(Student.email == payload.email.lower()).first():
        raise HTTPException(409, "Email already exists")
    if not db.get(Department, payload.department_id):
        raise HTTPException(400, "Invalid department")
    student = Student(**payload.model_dump(), email=payload.email.lower())
    db.add(student)
    db.flush()
    db.add(ActivityLog(user_id=user.id, action="Student created", entity_type="student",
                       entity_id=student.student_id, description=f"Created student {student.full_name}"))
    db.commit()
    db.refresh(student)
    return student


@router.put("/{student_id}", response_model=StudentOut)
def update_student(student_id: str, payload: StudentUpdate, db: Session = Depends(get_db),
                   user: User = Depends(get_current_user)):
    student = db.query(Student).filter(Student.student_id == student_id).first()
    if not student:
        raise HTTPException(404, "Student not found")
    if db.query(Student).filter(Student.email == payload.email.lower(), Student.id != student.id).first():
        raise HTTPException(409, "Email already exists")
    if db.query(Student).filter(Student.student_id == payload.student_id, Student.id != student.id).first():
        raise HTTPException(409, "Student ID already exists")
    if not db.get(Department, payload.department_id):
        raise HTTPException(400, "Invalid department")
    old_status = student.status
    for key, value in payload.model_dump().items():
        setattr(student, key, value.lower() if key == "email" else value)
    action = "Student status changed" if old_status != payload.status else "Student updated"
    description = f"Changed status for {student.full_name} from {old_status} to {payload.status}" if old_status != payload.status else f"Updated student {student.full_name}"
    db.add(ActivityLog(user_id=user.id, action=action, entity_type="student",
                       entity_id=student.student_id, description=description))
    db.commit()
    db.refresh(student)
    return student


@router.delete("/{student_id}")
def delete_student(student_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    student = db.query(Student).filter(Student.student_id == student_id).first()
    if not student:
        raise HTTPException(404, "Student not found")
    name = student.full_name
    db.delete(student)
    db.add(ActivityLog(user_id=user.id, action="Student deleted", entity_type="student",
                       entity_id=student_id, description=f"Deleted student {name}"))
    db.commit()
    return {"message": "Student deleted"}


@router.post("/import/csv")
async def import_csv(file: UploadFile = File(...), db: Session = Depends(get_db),
                     user: User = Depends(get_current_user)):
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(400, "Only CSV files are supported")
    content = (await file.read()).decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(content))
    required = {"student_id", "full_name", "email", "phone", "gender", "department", "course",
                "academic_year", "semester", "admission_year", "status"}
    if not reader.fieldnames or not required.issubset(set(reader.fieldnames)):
        raise HTTPException(400, f"Missing required columns: {', '.join(sorted(required - set(reader.fieldnames or [])))}")
    success = 0
    failed = []
    for index, row in enumerate(reader, start=2):
        try:
            department = db.query(Department).filter(
                or_(Department.department_code == row["department"].strip().upper(),
                    Department.department_name == row["department"].strip())).first()
            if not department:
                raise ValueError("Department not found")
            if db.query(Student).filter(or_(Student.student_id == row["student_id"].strip(),
                                            Student.email == row["email"].strip().lower())).first():
                raise ValueError("Duplicate student ID or email")
            payload = StudentCreate(
                student_id=row["student_id"].strip(), full_name=row["full_name"].strip(),
                email=row["email"].strip(), phone=row["phone"].strip(),
                gender=row["gender"].strip().title(), date_of_birth=row.get("date_of_birth") or None,
                department_id=department.id, course=row["course"].strip(),
                academic_year=row["academic_year"].strip(), semester=int(row["semester"]),
                admission_year=int(row["admission_year"]), address=row.get("address", ""),
                status=row["status"].strip().title(),
            )
            student = Student(**payload.model_dump(), email=payload.email.lower())
            db.add(student)
            db.flush()
            success += 1
        except Exception as exc:
            failed.append({"row": index, "error": str(exc)})
    if success:
        db.add(ActivityLog(user_id=user.id, action="Student import", entity_type="student",
                           entity_id=None, description=f"Imported {success} student records"))
    db.commit()
    return {"successful": success, "failed": len(failed), "errors": failed}
