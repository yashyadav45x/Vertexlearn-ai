# VertexLearn AI

VertexLearn AI is a course-learning web application with a Spring Boot REST API and a lightweight React 18 CDN frontend. Students can register, browse free courses, enroll, open lessons, and track progress. Each course can include one topic-related YouTube video in its details page. Administrators can manage courses, course videos, categories, student access, enrollments, platform statistics, and contact submissions.

The AI Tutor uses Google Gemini through the secure Spring Boot backend. It uses low thinking for responsive chat, caps default answers at 1,200 tokens, and keeps the latest eight conversation messages for context. It retries transient Gemini server and network failures up to three times; invalid credentials and exhausted quota are reported without retrying.

## Technology

- Java 25 and Spring Boot 3.5
- Spring Security with BCrypt passwords, JWT bearer access tokens, and CSRF protection for browser requests
- Spring Data JPA / Hibernate
- MySQL with Flyway-managed schema migrations
- Maven
- React 18 UMD CDN and plain JavaScript (no npm build step)

## Prerequisites

- JDK 25
- Maven 3.9+
- MySQL 8+
- Python 3 (to serve the static frontend)

## Database setup

Create the database once; do not drop it between application starts:

```sql
CREATE DATABASE vertexlearn CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Flyway applies versioned migrations from `backend/src/main/resources/db/migration`. Hibernate validates the migrated schema and does not create or reset tables. The migrations seed the initial catalog, make courses free, and add course video links without deleting course records or lesson content. On the next backend startup, V5 adds nullable video fields and V6 fills one YouTube link and verified duration for each of the 21 seeded courses; existing non-empty video values are preserved.

Configure these environment variables in the same terminal that starts the backend:

- `DB_URL` (optional; defaults to `jdbc:mysql://localhost:3306/vertexlearn`)
- `DB_USERNAME`
- `DB_PASSWORD`
- `APP_JWT_SECRET` (required; at least 32 UTF-8 bytes; keep stable and out of source control)
- `APP_JWT_ACCESS_TOKEN_TTL_SECONDS` (optional; defaults to 900; allowed range 60–86400)
- `APP_ADMIN_EMAIL` and `APP_ADMIN_PASSWORD` (set both to bootstrap the first admin; password must be at least 12 characters and no more than 72 UTF-8 bytes)
- `APP_CORS_ALLOWED_ORIGINS` (optional; defaults to the local frontend origins on port 5500)
- `GEMINI_API_KEY` (required for live AI Tutor answers)
- `GEMINI_MODEL` (optional; defaults to the stable `gemini-3.8-flash`)

For local development in PowerShell, set the secret once and keep it private:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:APP_JWT_SECRET = [Convert]::ToBase64String($bytes)
```

This example creates a process-scoped key. Use a securely stored, stable value for deployment and whenever access tokens must remain valid across restarts. Never put real credentials or JWT secrets in frontend files or commit them to source control.

## Run the backend

Set the environment variables above, then run:

```powershell
cd backend
mvn spring-boot:run
```

The API listens on `http://localhost:8080`. Startup requires a reachable MySQL database and valid credentials; Flyway runs before Hibernate validates the schema.

## Run the frontend

In a second terminal:

```powershell
cd frontend
py -3 -m http.server 5500 --bind 127.0.0.1
```

Open `http://127.0.0.1:5500/`. The page uses React 18 from the unpkg CDN and calls the API at port 8080 by default. To use a different API origin, define `window.VERTEXLEARN_API_URL` before loading `src/app.js` and allow the frontend origin in `APP_CORS_ALLOWED_ORIGINS`.

### Recommended local startup

After creating the `vertexlearn` database, run this once from the project root:

```powershell
# Enter your own Gemini API key at the hidden prompt; never commit or share it.
$secureKey = Read-Host "Gemini API key" -AsSecureString
$keyPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
try {
    $env:GEMINI_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($keyPointer)
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($keyPointer)
}

powershell -NoProfile -ExecutionPolicy Bypass -File .\run-local.ps1
```

Each reviewer should use their own Gemini API key. The launcher checks whether the API and frontend are already responding before starting them, so running it again does not start a second backend on port 8080. If the backend is not running, it prompts for the MySQL credentials, generates a process-scoped JWT secret, and opens separate PowerShell windows for the backend and frontend. Gemini is optional for startup; set `GEMINI_API_KEY` in the launching terminal before running the script when you are ready to use the AI Tutor.

Course videos are YouTube videos. If the embedded player is unsupported in VS Code's preview, use **Open full video on YouTube** and open that link in Chrome or Edge; the VS Code preview may not include the video codecs YouTube needs.

## API overview

Public:

- `GET /api/courses` and `GET /api/courses/{courseId}`
- `GET /api/categories`
- `POST /api/auth/register`, `POST /api/auth/login`
- `GET /api/auth/me`, `PUT /api/auth/me`, `POST /api/auth/logout`
- `POST /api/contact`

Student (authenticated):

- `GET /api/enrollments`, `POST /api/enrollments`
- `GET /api/enrollments/{id}/curriculum`
- `GET /api/enrollments/{id}/progress`
- `POST /api/enrollments/{id}/lessons/{lessonId}/complete`
- `POST /api/tutor/chat`

Admin (authenticated with the `ADMIN` role):

- Course CRUD and publication: `/api/admin/courses`
- Category CRUD: `/api/admin/categories`
- Student directory and access management: `/api/admin/students`
- Enrollment overview: `GET /api/admin/enrollments`
- Live platform counts: `GET /api/admin/statistics`
- Contact submissions: `GET /api/admin/contact-submissions`

Login returns a short-lived JWT in `accessToken`; the frontend sends it as a bearer token. Browser requests also use the existing CSRF flow. Admin APIs are role-restricted, and student enrollment data is scoped to the signed-in student.

## Testing

Run backend tests with JDK 25 and Maven:

```powershell
cd backend
mvn test
```

The integration tests use an isolated H2 database in MySQL compatibility mode and do not write to the configured MySQL database. The live application uses MySQL.

### Student test flow

1. Register from the website with a unique email and a password of at least 8 characters.
2. Log in and browse the catalog.
3. Open a course and enroll (enrollment is free).
4. Open **My Courses**, view the lesson curriculum, and mark lessons complete.
5. Check the dashboard and **Learning progress** for updated lesson counts and percentages.
6. Update the display name under **Student profile**.

### Admin test flow

1. Set `APP_ADMIN_EMAIL` and `APP_ADMIN_PASSWORD` before starting the backend. The bootstrap process creates an admin if that email is not already present; it does not promote a student account.
2. Use **Admin login**.
3. Create a category if needed, then create a course with at least one module and lesson. Courses must be free.
4. Publish the course and verify it appears in the student catalog.
5. Add an optional YouTube course video URL and its duration (at least 5 minutes); only one video is shown per course, not per lesson.
6. Check **Students**, **Enrollments**, **Platform overview**, and **Contact submissions** for database-backed records.

No payment gateway is connected.
