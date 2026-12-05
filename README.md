# StudentSphere

StudentSphere is a production-style student administration and academic records platform built with React, Vite, Tailwind CSS, FastAPI, SQLAlchemy, and SQLite.

## Features

- JWT-secured administrator login
- Dashboard with live database-backed metrics and charts
- Complete student create, view, edit, and delete workflows
- Department management with relational student counts
- Search, department/status filters, sorting, and pagination
- CSV import and filtered CSV export
- Activity history for administrative actions
- Responsive desktop, tablet, and mobile interface

## Demo login

- Email: `admin@studentsphere.edu`
- Password: `Admin@123`

## Architecture

The React frontend communicates with FastAPI REST endpoints through Axios. FastAPI validates requests with Pydantic and manages SQLite through SQLAlchemy models. CORS is configured for the Vite development server.

```text
frontend/
  src/
    App.jsx
    App.css
    api.js
    main.jsx

backend/
  app/
    core/
    database.py
    models.py
    schemas.py
    seed.py
    routers/
      auth.py
      departments.py
      students.py
      dashboard.py
    main.py
  tests/
```

## Backend setup

```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

The API runs at `http://localhost:8000`, with Swagger documentation at `http://localhost:8000/docs`.

## Frontend setup

```powershell
cd frontend
npm install
npm run dev
```

The application runs at `http://localhost:5173`.

## Database and seed data

SQLite creates `backend/studentsphere.db` automatically. Startup seed logic creates the demo administrator, five departments, and more than 20 realistic student records without duplicating existing records.

To seed explicitly:

```powershell
cd backend
python -m app.seed
```

## Main API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/login` | Authenticate administrator |
| GET | `/api/auth/me` | Current administrator |
| GET/POST | `/api/students` | Paginated student list/create |
| GET/PUT/DELETE | `/api/students/{student_id}` | Student detail/update/delete |
| GET | `/api/students/export/csv` | Filtered CSV export |
| POST | `/api/students/import/csv` | CSV import summary |
| GET/POST | `/api/departments` | Department list/create |
| GET/PUT/DELETE | `/api/departments/{department_id}` | Department operations |
| GET | `/api/dashboard/summary` | Live summary metrics |
| GET | `/api/dashboard/department-statistics` | Department analytics |
| GET | `/api/dashboard/year-statistics` | Year analytics |
| GET | `/api/dashboard/recent-activity` | Recent administrative actions |

## Testing

```powershell
cd backend
python -m pytest -q
```
