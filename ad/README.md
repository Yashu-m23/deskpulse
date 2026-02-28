# DeskPulse Mock AD Service

Minimal mock Active Directory service for DeskPulse development.

## Features
- SQLite-backed mock directory (`ad/local.db`)
- Seeds 100 users on startup
- Lookup by employee ID

## Run

```bash
cd ad
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8001
```

## Endpoint

`GET /mock-ad/users/{employee_id}`

Returns:
- `employee_id`
- `first_name`
- `last_name`
- `email`
- `department`
- `manager_employee_id`
- `is_active`
