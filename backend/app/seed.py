from datetime import date
from .database import SessionLocal, engine, Base
from .models import User, Department, Student
from .core.security import get_password_hash


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if not db.query(User).filter(User.email == "admin@studentsphere.edu").first():
            db.add(User(email="admin@studentsphere.edu", hashed_password=get_password_hash("Admin@123"),
                        role="administrator"))
        departments = [
            ("CSE", "Computer Science & Engineering", "Developing computing leaders", "Dr. Maya Raman"),
            ("ECE", "Electronics & Communication", "Advancing communication technology", "Prof. Arjun Menon"),
            ("ME", "Mechanical Engineering", "Designing sustainable mechanical systems", "Dr. Kavya Nair"),
            ("BBA", "Business Administration", "Building future business leaders", "Prof. Rahul Verma"),
            ("BIO", "Biological Sciences", "Exploring life and biomedical sciences", "Dr. Neha Kapoor"),
        ]
        dept_objects = {}
        for code, name, description, head in departments:
            dept = db.query(Department).filter(Department.department_code == code).first()
            if not dept:
                dept = Department(department_code=code, department_name=name,
                                  description=description, department_head=head)
                db.add(dept)
                db.flush()
            dept_objects[code] = dept

        names = [
            ("Aarav Sharma", "CSE"), ("Diya Patel", "CSE"), ("Kabir Iyer", "ECE"),
            ("Ananya Singh", "ECE"), ("Vivaan Reddy", "ME"), ("Sara Thomas", "ME"),
            ("Reyansh Das", "BBA"), ("Meera Nair", "BBA"), ("Arjun Kumar", "BIO"),
            ("Ishita Roy", "BIO"), ("Aditya Gupta", "CSE"), ("Saanvi Rao", "CSE"),
            ("Rohan Pillai", "ECE"), ("Nisha Joshi", "ECE"), ("Dhruv Bhat", "ME"),
            ("Aisha Khan", "ME"), ("Kunal Shah", "BBA"), ("Tara Menon", "BBA"),
            ("Yash Chopra", "BIO"), ("Pooja Srinivasan", "BIO"),
            ("Dev Malhotra", "CSE"), ("Lavanya Rao", "CSE"), ("Neil Fernandes", "ECE"),
            ("Riya Agarwal", "BBA"),
        ]
        statuses = ["Active", "Active", "Active", "Graduated", "Inactive", "Suspended"]
        courses = {"CSE": "B.Tech Computer Science", "ECE": "B.Tech Electronics",
                   "ME": "B.Tech Mechanical", "BBA": "Bachelor of Business Administration",
                   "BIO": "B.Sc Biological Sciences"}
        for index, (name, code) in enumerate(names, start=1):
            sid = f"SS{2026 + (index % 3):04d}{index:03d}"
            admission = 2022 + (index % 4)
            year = f"Year {((index - 1) % 4) + 1}"
            semester = ((index - 1) % 8) + 1
            if not db.query(Student).filter(Student.full_name == name).first():
                db.add(Student(
                    student_id=sid, full_name=name,
                    email=f"{name.lower().replace(' ', '.')}@student.edu",
                    phone=f"+91 98{index:08d}", gender="Female" if index % 3 == 0 else "Male",
                    date_of_birth=date(2002 + (index % 4), (index % 12) + 1, (index % 28) + 1),
                    department_id=dept_objects[code].id, course=courses[code],
                    academic_year=year, semester=semester, admission_year=admission,
                    address=f"{index} College Road, Chennai",
                    status=statuses[index % len(statuses)],
                ))
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    seed()
