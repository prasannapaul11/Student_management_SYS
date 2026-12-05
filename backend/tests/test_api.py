from fastapi.testclient import TestClient
from app.main import app
from app.database import engine, Base
from app.seed import seed

Base.metadata.create_all(bind=engine)
seed()

client = TestClient(app)


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_login():
    response = client.post("/api/auth/login", json={
        "email": "admin@studentsphere.edu",
        "password": "Admin@123",
    })
    assert response.status_code == 200
    assert "access_token" in response.json()


def test_seeded_student_management():
    login = client.post("/api/auth/login", json={
        "email": "admin@studentsphere.edu",
        "password": "Admin@123",
    })
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    response = client.get("/api/students", headers=headers)
    assert response.status_code == 200
    assert response.json()["total"] >= 20
