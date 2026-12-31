# Restaurant Table Reservation and Menu Management System

A working Angular + Spring Boot + MySQL application for one restaurant location:
manage menu categories/items, dining tables and customers, and book reservations
with automatic time-slot conflict and table-capacity checking.

## Project layout

```
backend/    Spring Boot 3.3 (Java 21) — controller → service → Spring Data JPA → MySQL
frontend/   Angular 22 (standalone components, Router, reactive forms, HttpClient) + Bootstrap 5
database/   schema.sql (MySQL DDL with FKs), sample-data.sql, ER-Diagram.md
postman/    restaurant-reservation.postman_collection.json
```

## Prerequisites

- Java 21, Maven 3.9+, Node 18+, MySQL 8 (running on `localhost:3306`)

## 1. Database setup

```bash
mysql -u root -p < database/schema.sql
```

This creates `restaurant_db` with the five InnoDB tables, primary/foreign keys,
unique constraints and CHECK constraints. (The app can also create/update the
tables itself via JPA `ddl-auto=update` and the JDBC URL uses
`createDatabaseIfNotExist=true`.)

## 2. Backend (Spring Boot, port 8080)

Set your MySQL credentials through environment variables (defaults are
`root` / `root` in `backend/src/main/resources/application.properties`):

```powershell
# PowerShell
$env:DB_USERNAME = "root"; $env:DB_PASSWORD = "your-password"
cd backend; mvn spring-boot:run
```

On first run with an empty database, demo data is seeded automatically
(3 categories, 7 menu items, 6 tables, 4 customers, sample reservations).

### Staff login

This is an internal reception-desk app — **customers do not log in**. Staff sign
in with JWT (Spring Security + BCrypt):

| Username | Password   | Role  | Can do |
|----------|------------|-------|--------|
| `admin`  | `admin123` | ADMIN | Everything, incl. menu/table edits and all deletes |
| `staff`  | `staff123` | STAFF | Dashboard, reservations, customers (read-only menu/tables) |

`POST /api/auth/login` returns a Bearer token; `POST /api/auth/register`
(ADMIN only) creates staff accounts; `GET /api/auth/me` returns the current user.
Override the signing secret with `JWT_SECRET` (long Base64 string) in production.
All `/api/**` endpoints require a valid token (401 without, 403 for STAFF writes
to menu/tables or any DELETE).

**No-MySQL fallback for a quick demo** (in-memory H2, data resets on restart):
`mvn spring-boot:run -Dspring-boot.run.profiles=h2`

Tests: `mvn test` — includes overlap-rejection, back-to-back-allowed,
over-capacity and cancel-frees-slot tests.

## 3. Frontend (Angular, port 4200)

```bash
cd frontend
npm install
npm start          # or: node node_modules/@angular/cli/bin/ng.js serve
```

Open http://localhost:4200 — you land on the dashboard.

> Windows note: if your folder path contains `&` (e.g. `L&T_project`), npm's
> `ng` shim can break. Use the direct `node …/ng.js serve` command above.

## 4. Verify with Postman

Import `postman/restaurant-reservation.postman_collection.json`. First run
**Auth → Login (admin)** and copy the returned `token` into the collection
variable `token` (all other requests send it as a Bearer token). It contains
valid requests plus the two rejection cases (overlap → 409, over-capacity → 400).

## REST API summary

| Resource | Endpoints |
|---|---|
| `/api/menu-categories` | GET list/by-id, POST, PUT, DELETE (blocked if items exist) |
| `/api/menu-items` | GET list/by-id, POST, PUT, DELETE |
| `/api/dining-tables` | GET list/by-id, POST, PUT, DELETE (blocked with upcoming reservations) |
| `/api/customers` | GET list/by-id, POST, PUT, DELETE (blocked with upcoming reservations) |
| `/api/reservations` | GET list (`?date=`, `?status=`), by-id, POST, PUT, DELETE |
| `/api/reservations/availability?date=&startTime=&endTime=&guestCount=` | free ACTIVE tables for a slot, smallest fitting first (best fit) |
| `/api/reservations/export?date=` | CSV download of reservations (optional date) |
| `/api/reservations/{id}/check-in` · `/cancel` · `/status` | PUT status actions (SEATED / CANCELLED / any) |
| `/api/dashboard/summary?date=` | counts + `hourly` booked/seated load + opening hours |
| `/api/dashboard/trend?days=7` | per-day counts for the last N days (reports chart) |
| `/api/notifications` · `/{id}/read` · `/read-all` | staff notification centre (booking events) |
| `/api/waitlist` | waitlist CRUD + status (WAITING/SEATED/CANCELLED) |
| `/api/settings` | GET for staff, PUT (ADMIN) opening hours / max duration / name / theme (mode + accent) |
| `/api/auth/login` · `/register` · `/me` | staff login (JWT), ADMIN-only register, current user |

All errors return JSON: `{timestamp, status, error, message, fieldErrors?}`.

## Business rules implemented (service layer)

- A table cannot have overlapping **BOOKED/SEATED** reservations (back-to-back is allowed).
- `guestCount` must not exceed the table's seating capacity.
- End time must be after start time; reservation date cannot be in the past.
- Slots must run within opening hours (11:00–23:00, configurable) and last
  30 minutes to 4 hours.
- OUT_OF_SERVICE tables cannot be booked; cancelling frees the slot immediately.
- Tables/customers with upcoming reservations cannot be deleted (409 with guidance);
  categories with menu items cannot be deleted.
- Reservation codes are generated as `RSV-YYYYMMDD-NNN`.

## Screenshots for submission (Section 7 of the brief)

1. Project structure — this repository layout / IDE project tree.
2. Dashboard — http://localhost:4200 (today's timeline + table occupancy).
3. Create — add a menu item or a reservation and show the saved row.
4. Read/list — searchable list pages + reservation detail row (eye button).
5. Update — edit a record and refresh to show it persisted.
6. Delete/status — cancel a reservation (slot frees up) or delete a menu item.
7. API/backend — Postman collection in `postman/` (GET/POST/PUT/DELETE + 409/400 cases).
8. Database — run `SHOW TABLES;` / queries in MySQL Workbench against `restaurant_db`
   (schema in `database/schema.sql`, ER diagram in `database/ER-Diagram.md`).

## Deploy (free PaaS, single service)

The root `Dockerfile` builds the Angular app, embeds it in the Spring Boot jar,
and serves frontend + API from one process on `${PORT}`.

1. Push this repo to GitHub.
2. On Render/Railway, create a web service from the repo with runtime **Docker**.
3. Set env var `SPRING_PROFILES_ACTIVE=h2` for the free demo (in-memory DB,
   seeded on startup, resets on restart). For persistent MySQL instead, remove
   that var and set `DB_URL` / `DB_USERNAME` / `DB_PASSWORD`.
4. Deploy and open the service URL — free tiers sleep when idle, so the first
   load after a break can take a minute.

## Scope

In scope: menu, tables, customers, reservations, daily list/occupancy, staff
login (ADMIN/STAFF roles), notification centre, waitlist, editable settings
(opening hours applied live), 7-day trend + hourly chart + day-plan timeline,
best-fit table suggestions, CSV export, printable reservation slip, menu
photos (URL), global reservation search in the topbar.
Excluded by design: **customer accounts/portal** (customers are records staff
manage, they never log in), online ordering, payments, delivery, POS billing,
kitchen operations.

## Contributors
- Rohith (@rohithntholocron)
