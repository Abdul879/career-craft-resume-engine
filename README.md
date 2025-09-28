# Health Diet Online Search and Recommendation System

A PHP + MySQL backend with an AngularJS + Bootstrap front-end to provide personalized diet guidance, secure user–dietitian messaging, and a tips knowledge base.

## Quick Start (Docker)

1. Ensure Docker and Docker Compose are installed.
2. From the project root:

```bash
docker compose up -d --build
```

- App: http://localhost:8080
- phpMyAdmin: http://localhost:8081 (host: `db`, user: `dietuser`, pass: `dietpass`)

Default seeded dietitian: `dietitian@example.com` / `Dietitian@123`.

## Local Run (No Docker)

Requirements: PHP 8.2+, MySQL 8, Apache/Nginx

1. Create MySQL database and user, then import schema:

```bash
mysql -u root -p -e "CREATE DATABASE dietapp CHARACTER SET utf8mb4;"
mysql -u root -p -e "CREATE USER 'dietuser'@'%' IDENTIFIED BY 'dietpass'; GRANT ALL PRIVILEGES ON dietapp.* TO 'dietuser'@'%'; FLUSH PRIVILEGES;"
mysql -u dietuser -p dietapp < db/init.sql
```

2. Configure environment variables for the web server process:

- `DB_HOST` (e.g., `127.0.0.1`)
- `DB_DATABASE` (e.g., `dietapp`)
- `DB_USER` (e.g., `dietuser`)
- `DB_PASSWORD` (e.g., `dietpass`)
- `APP_SECRET` (change to a strong secret)
- `TOKEN_TTL_HOURS` (e.g., `24`)

3. Point your web server DocumentRoot to `public/` and enable URL rewriting to `public/index.php`.

For development you can run PHP's built-in server:

```bash
php -S 0.0.0.0:8080 -t public
```

Then open http://localhost:8080

## API Overview

Base URL: `/api`

- POST `/auth/register` { email, password, full_name }
- POST `/auth/login` { email, password } → { token, user }
- POST `/auth/logout` (Bearer token)
- GET `/profile` (Bearer token)
- PUT `/profile` { full_name?, age?, gender?, medical_conditions?, preferences? }
- GET `/queries` (Bearer token)
- POST `/queries` { title, details } (Bearer token)
- GET `/queries/{id}` (Bearer token) → includes recommendations
- GET `/dietitian/queries` (dietitian/admin) list all user queries
- POST `/queries/{id}/recommendations` { content } (dietitian/admin)
- GET `/tips` (public)
- POST `/tips` { title, content } (dietitian/admin)
- GET `/dietitians` (public)
- GET `/messages?peer_id={id}` (Bearer token) conversation with a user
- POST `/messages` { to_user_id, content } (Bearer token)

Auth: Send `Authorization: Bearer <token>` header for protected endpoints.

## Frontend

- AngularJS SPA with routes: home, login, register, profile, queries, tips
- Bootstrap 5 for UI

## System Architecture (Data Flow)

```
[User/Android] ⇄ [AngularJS SPA / HTTP] ⇄ [PHP API (Apache)] ⇄ [MySQL]
                                   ⇅
                             [Dietitian Portal]
```

## Project Structure

- `public/` – SPA entry and API front controller
- `backend/` – PHP services and router
- `db/` – SQL schema and seeds
- `Dockerfile`, `docker-compose.yml` – containerized setup

## Security Notes

- Change `APP_SECRET` and database credentials in production.
- Serve over HTTPS; configure proper CORS for your domains.
- Consider rate limiting and password policies.

## Next Steps

- Add Android client (Retrofit) hitting the same APIs
- Add file uploads for meal photos
- Add rules-based or ML recommendation engine
- Add pagination and search
