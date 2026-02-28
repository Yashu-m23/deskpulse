# Setup

## 1. Install frontend dependencies
```bash
pnpm -C client install
```

## 2. Create backend environment
```bash
cd server
python3 -m venv .venv
source .venv/bin/activate
```

## 3. Install backend dependencies
```bash
pip install -e ".[dev]"
```

## 4. Configure backend environment
```bash
cp .env.example .env
```
Update values for database, app secret, and CORS origins as needed.

## 5. Run migrations
```bash
alembic upgrade head
```

## 6. Start backend
```bash
uvicorn app.main:app --reload --port 8000
```

## 7. Start frontend
```bash
pnpm -C client dev
```

## 8. Run checks and tests
```bash
pnpm -C client check
cd server && pytest -q
```
