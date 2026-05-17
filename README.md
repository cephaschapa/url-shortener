# URL Shortener

A full-stack URL shortener built as a system design weekend project. It allows users to create short links, use custom aliases, set expiration dates, redirect users quickly, and track click analytics asynchronously.

This project demonstrates core system design concepts such as read-heavy architecture, Redis cache-aside lookups, asynchronous analytics processing, database-backed uniqueness, custom alias validation, and scalable redirect flow design.

---

## Features

- User registration and login
- JWT-based authentication
- Create short URLs from long URLs
- Optional custom aliases
- Optional expiration dates
- Fast redirect endpoint
- Redis cache for short-link lookups
- Async click tracking using BullMQ
- Basic analytics dashboard
- View created links
- Disable or delete links
- PostgreSQL persistence with Prisma
- Dockerized local development

---

## Architecture

```mermaid
flowchart LR
    Browser[Browser] --> Web[Next.js Frontend]
    Web --> API[Express API]

    Browser --> Redirect[GET /:shortKey]
    Redirect --> API

    API --> Redis[(Redis Cache)]
    API --> DB[(PostgreSQL)]
    API --> Queue[BullMQ Analytics Queue]

    Queue --> Worker[Analytics Worker]
    Worker --> DB
```

---

## System Design Overview

The URL shortener is designed as a read-heavy system. Link creation happens less frequently than redirects, so the redirect path is optimized for speed.

### Create URL Flow

```mermaid
sequenceDiagram
    participant User
    participant Web
    participant API
    participant DB

    User->>Web: Submit long URL
    Web->>API: POST /api/urls
    API->>API: Validate URL and alias
    API->>DB: Store shortKey -> longUrl
    API-->>Web: Return short URL
```

### Redirect Flow

```mermaid
sequenceDiagram
    participant Browser
    participant API
    participant Redis
    participant DB
    participant Queue

    Browser->>API: GET /:shortKey
    API->>Redis: Check cached mapping
    alt Cache hit
        Redis-->>API: Return long URL
    else Cache miss
        API->>DB: Find shortKey
        DB-->>API: Return long URL
        API->>Redis: Cache mapping
    end
    API->>Queue: Add click analytics job
    API-->>Browser: 302 Redirect
```

---

## Tech Stack

### Frontend

- Next.js
- TypeScript
- Tailwind CSS
- Axios

### Backend

- Node.js
- Express
- TypeScript
- Prisma ORM
- PostgreSQL
- Redis
- BullMQ
- JWT Authentication
- Zod validation

### Infrastructure

- Docker
- Docker Compose

---

## Project Structure

```txt
url-shortener/
  api/
    prisma/
      schema.prisma
    src/
      jobs/
        queue.ts
        worker.ts
      lib/
        prisma.ts
      middleware/
        auth.middleware.ts
      routes/
        auth.routes.ts
        url.routes.ts
      utils/
        jwt.ts
        short-key.ts
      server.ts
    .env
    package.json

  web/
    src/
      app/
      components/
      lib/
      types/
    .env.local
    package.json

  docker-compose.yml
```

---

## Data Model

### User

```txt
User
----
id
name
email
passwordHash
createdAt
updatedAt
```

### ShortUrl

```txt
ShortUrl
--------
id
shortKey
longUrl
userId
expiresAt
isActive
clickCount
createdAt
updatedAt
```

### ClickEvent

```txt
ClickEvent
----------
id
shortUrlId
shortKey
ipAddress
userAgent
referrer
createdAt
```

---

## API Endpoints

### Auth

```http
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
```

### URLs

```http
POST   /api/urls
GET    /api/urls
GET    /api/urls/:id
PATCH  /api/urls/:id/disable
DELETE /api/urls/:id
GET    /api/urls/:id/analytics
```

### Redirect

```http
GET /:shortKey
```

---

## Example API Usage

### Register

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Mufasa",
    "email": "mufasa@example.com",
    "password": "password123"
  }'
```

### Login

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "mufasa@example.com",
    "password": "password123"
  }'
```

### Create Short URL

```bash
curl -X POST http://localhost:4000/api/urls \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "longUrl": "https://example.com/very/long/url",
    "customAlias": "testlink"
  }'
```

Example response:

```json
{
  "url": {
    "id": "uuid",
    "shortKey": "testlink",
    "longUrl": "https://example.com/very/long/url",
    "clickCount": 0,
    "isActive": true
  },
  "shortUrl": "http://localhost:4000/testlink"
}
```

### Redirect

Open in browser:

```txt
http://localhost:4000/testlink
```

Or test with curl:

```bash
curl -I http://localhost:4000/testlink
```

Expected response:

```txt
HTTP/1.1 302 Found
Location: https://example.com/very/long/url
```

---

## Local Setup

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd url-shortener
```

### 2. Start PostgreSQL and Redis

```bash
docker compose up -d
```

### 3. Install backend dependencies

```bash
cd api
npm install
```

### 4. Configure backend environment

Create `api/.env`:

```env
DATABASE_URL="postgresql://url_user:url_password@localhost:5432/url_shortener?schema=public"

PORT=4000
JWT_SECRET="change_me_super_secret"

REDIS_HOST="localhost"
REDIS_PORT=6379

APP_BASE_URL="http://localhost:4000"
FRONTEND_URL="http://localhost:3000"
```

### 5. Run database migrations

```bash
npx prisma migrate dev --name init
```

### 6. Start backend API

```bash
npm run dev
```

### 7. Start analytics worker

Open another terminal:

```bash
cd api
npm run worker
```

### 8. Install frontend dependencies

```bash
cd ../web
npm install
```

### 9. Configure frontend environment

Create `web/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

### 10. Start frontend

```bash
npm run dev
```

Visit:

```txt
http://localhost:3000
```

---

## Docker Services

The local `docker-compose.yml` starts:

- PostgreSQL
- Redis

Example:

```yaml
services:
  postgres:
    image: postgres:16
    container_name: url_shortener_postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: url_user
      POSTGRES_PASSWORD: url_password
      POSTGRES_DB: url_shortener
    ports:
      - "5432:5432"
    volumes:
      - url_shortener_pgdata:/var/lib/postgresql/data

  redis:
    image: redis:7
    container_name: url_shortener_redis
    restart: unless-stopped
    ports:
      - "6379:6379"

volumes:
  url_shortener_pgdata:
```

---

## Key Design Decisions

### 1. Redis cache-aside for redirects

Redirects are the hottest path in the system. The API first checks Redis for the short-key mapping. If the mapping is missing, it queries PostgreSQL and then stores the result in Redis.

This reduces database load and improves redirect latency.

### 2. Async analytics

Click analytics are pushed to a BullMQ queue. The redirect request does not wait for analytics writes to complete.

This keeps redirects fast.

### 3. Unique short keys

Each short URL has a unique `shortKey`.

The system supports:

- generated short keys
- custom aliases
- reserved alias blocking
- database-level uniqueness

The database acts as the final source of truth for preventing duplicate short keys.

### 4. Expiration support

Each short URL can optionally have an `expiresAt` timestamp.

Expired links return:

```txt
410 Gone
```

### 5. Soft disabling

A user can disable a link without deleting it permanently.

Disabled links do not redirect.

---

## Future Improvements

- Rate limiting for auth, link creation, and redirects
- Better analytics charts
- Unique visitor counting
- Geo-location analytics
- Browser/device analytics
- QR code generation
- Link editing
- Team/workspace support
- Admin abuse dashboard
- Malware/phishing URL scanning
- Custom domains
- Public link preview page
- Docker production setup
- AWS deployment with EC2, RDS, Redis, and Nginx

---

## Suggested Rate Limits

```txt
Login:       5 attempts / 10 minutes / IP
Register:   10 accounts / hour / IP
Create URL: 100 links / day / user
Redirect:   1000 requests / minute / IP
```

---

## Portfolio Description

Built a full-stack URL shortener with authentication, custom aliases, expiration support, Redis-backed redirect caching, asynchronous click analytics using BullMQ, PostgreSQL persistence via Prisma, and a Next.js dashboard. Designed using system design principles including read-heavy optimization, cache-aside pattern, async processing, and scalable redirect architecture.

---

## License

MIT
