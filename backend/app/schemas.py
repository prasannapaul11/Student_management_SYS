from datetime import date, datetime
from typing import Optional, Literal
from pydantic import BaseModel, EmailStr, Field


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class DepartmentBase(BaseModel):
    department_code: str = Field(min_length=2, max_length=20)
    department_name: str = Field(min_length=2, max_length=100)
    description: str = ""
    department_head: str = ""


class DepartmentCreate(DepartmentBase):
    pass


class DepartmentUpdate(DepartmentBase):
    pass


class DepartmentOut(DepartmentBase):
    id: int
    created_at: datetime
    student_count: int = 0
    model_config = {"from_attributes": True}


class StudentBase(BaseModel):
    student_id: str = Field(min_length=2, max_length=30)
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=20)
    gender: Literal["Male", "Female", "Other"]
    date_of_birth: Optional[date] = None
    department_id: int
    course: str = Field(min_length=2, max_length=120)
    academic_year: str
    semester: int = Field(ge=1, le=12)
    admission_year: int = Field(ge=1950, le=2100)
    address: str = ""
    profile_image: str = ""
    status: Literal["Active", "Graduated", "Inactive", "Suspended"] = "Active"


class StudentCreate(StudentBase):
    pass


class StudentUpdate(StudentBase):
    pass


class StudentOut(StudentBase):
    id: int
    created_at: datetime
    updated_at: datetime
    department: Optional[DepartmentOut] = None
    model_config = {"from_attributes": True}


class PaginatedStudents(BaseModel):
    items: list[StudentOut]
    total: int
    page: int
    page_size: int
    pages: int
