# The production image: Railway builds it from this file on its own.
# Node and Python versions are the ones CI runs (.github/workflows/ci.yml).

# The frontend, built into backend/static (frontend/vite.config.ts)
FROM node:22-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM python:3.11-slim
ENV PYTHONUNBUFFERED=1
WORKDIR /app/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ ./
COPY --from=frontend /app/backend/static ./static
# Railway sets PORT. One worker: sign-ins in flight and running Syncs live in
# this process's memory.
CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
