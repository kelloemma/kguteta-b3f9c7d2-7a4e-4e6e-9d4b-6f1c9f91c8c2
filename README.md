# Secure Task Management System

Nx monorepo with a NestJS API and Angular dashboard that implements JWT auth, RBAC with role inheritance, organization scoping, and audit logging.

## Apps & libs
- `apps/api` (NestJS): JWT login, RBAC guards, org-aware task CRUD, audit logging.
- `apps/dashboard` (Angular + Tailwind): login, task board with drag/drop, filters, audit log viewer.
- `libs/data`: shared DTOs, enums, role/permission helpers.
- `libs/auth`: shared Nest decorators/guards (`@Public`, roles, permissions, JWT).

## Quick start
```bash
npm install

cat > .env <<'EOF'
JWT_SECRET=dev_secret
JWT_EXPIRES_IN=1h
DB_TYPE=sqlite
DB_PATH=db/dev.sqlite
PORT=3333
EOF

npm run serve:api
npm run serve:dashboard
```

Backend: `http://localhost:3333/api`  
Frontend: Angular dev server (see console output).

## Seed accounts (password: `password`)
- `owner@demo.com` (Owner)
- `admin@demo.com` (Admin)
- `viewer@demo.com` (Viewer in child org)

## Architecture snapshot
- **Roles & permissions:** `Owner > Admin > Viewer`; permission expansion in `libs/data/roles.ts`.
- **Org scoping:** parent/child orgs; tasks limited to user org scope; ownership respected for updates/deletes if role lacks broad rights.
- **Auth:** `/auth/login` issues JWT; `JwtAuthGuard` + `RolesPermissionsGuard`; `@Public` to bypass guards for open routes.
- **Audit:** interceptor logs user/org/action/status/duration to `logs/audit.log` and console; `/audit-log` restricted to Owner/Admin.
- **Tasks:** status (todo/in_progress/done), category, sort order for drag/drop; CRUD endpoints enforce role + org rules.

## Key API endpoints
- `POST /auth/login` – get JWT
- `GET /auth/me` – current user (JWT)
- `GET /tasks` – list scoped tasks
- `POST /tasks` – create task
- `PUT /tasks/:id` – update (role/ownership enforced)
- `DELETE /tasks/:id` – delete (role/ownership enforced)
- `GET /audit-log` – audit entries (Owner/Admin)

Send JWT as `Authorization: Bearer <token>` for protected routes.

## Data model
- **Organization:** parent/child (2-level).
- **Role:** Owner/Admin/Viewer with permissions.
- **Permission:** task CRUD, audit read.
- **User:** email, password hash, role, organization.
- **Task:** title, description, status, category, sortOrder, owner, organization, timestamps.

## Frontend notes
- Standalone Angular components; Tailwind styling.
- Auth interceptor attaches JWT; route guard redirects to login.
- Task board supports filter/search, create/edit/delete, drag/drop between lanes.
- Audit log page available to privileged roles.

## Testing
- Jest/Vitest scaffolding is in place; add focused tests for RBAC guards, auth, task endpoints, and key UI flows.

## Future enhancements
- Refresh tokens and secure cookie storage.
- CSRF protection for browser clients.
- Soft deletes/versioning for tasks.
- DB-backed audit log and permission cache.
- CI/CD with migrations for Postgres.

