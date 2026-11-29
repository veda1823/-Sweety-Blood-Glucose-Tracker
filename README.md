# 🍬 Sweety – Blood Glucose Tracker (MERN + PostgreSQL)

A modern, full-stack diabetes management application built with **Node.js + Express**, **PostgreSQL**, and **React** (Vite + Tailwind CSS). Sweety enables diabetes patients to record up to 4 blood glucose readings a day and view daily, month-to-date, and monthly health reports.

---

## 🌟 Key Features

### 1. User Authentication & Isolation
- User registration and login with name, email, and password.
- Passwords securely hashed using **bcrypt** (never stored in plain text).
- **JWT-based authentication** with strict multi-tenancy: users can only view, create, edit, and delete their own readings.
- **1-Click Demo Login** button pre-configured with sample patient data (`demo@sweety.com` / `password123`).

### 2. Blood Glucose Readings Management
- Each reading consists of:
  - **Date** (`YYYY-MM-DD`)
  - **Time Slot**: One of 4 scheduled slots:
    - `Morning (fasting)`
    - `After breakfast`
    - `After lunch`
    - `After dinner`
  - **Glucose Value** in `mg/dl`
- **Strict Validation Rules** (implemented on both frontend and backend):
  | Rule | Trigger Condition | Exact Error Message |
  | :--- | :--- | :--- |
  | **Value is required** | Empty or missing glucose value | `"Please enter a glucose value."` |
  | **Whole number 40–600** | Value < 40, > 600, or decimal | `"Value must be between 40 and 600 mg/dl."` |
  | **One reading per slot per day** | Duplicate slot on same date | `"You already have an <Slot> reading for this date."` *(e.g. "You already have an After lunch reading for this date.")* |
  | **Maximum 4 readings per day** | 5th reading attempted on same date | `"You can add only 4 readings per day."` |
  | **No future dates** | Selected date > today | `"Date cannot be in the future."` |

- **Full CRUD Support**: Add, view, edit, and delete glucose readings with reactive state updates.
- **Daily Slot Checklist**: Visual dashboard tracker showing which of today's 4 slots are logged vs. open.

### 3. Comprehensive Analytics & Reports
Each report shows the **highest**, **lowest**, and **average reading (rounded to 1 decimal place)**, plus total reading count. If there are no readings in the selected range, a friendly empty state is displayed:
- **Daily Report**: Shows statistics for the selected date and lists each reading with its specific time slot.
- **Month-to-Date Report**: Aggregates readings from the 1st of the month to the selected date. Includes an interactive trend line chart.
- **Monthly Report**: Automatically aggregates the whole previous month relative to the selected date (e.g. 1 Sep – 30 Sep 2026 for selected date 15 Oct 2026). Includes an interactive trend line chart.

### 4. Bonus Features Implemented
- 📈 **Interactive Charts**: Responsive line charts using **Recharts** visualizing blood glucose trends over time with target range indicators (70–140 mg/dl).
- 📄 **Pagination**: Server-side pagination on `GET /api/readings?page=1&limit=20` with page navigation controls.
- 🐳 **Docker & Docker Compose**: Complete `docker-compose.yml` orchestrating PostgreSQL, the Express API server, and Nginx-powered React client.
- 🧪 **Comprehensive Test Coverage**:
  - **Backend (Jest + Supertest + `pg-mem`)**: 25 integration tests testing authentication, all validation rules, multi-tenancy isolation, and report calculations without external DB dependencies.
  - **Frontend (Vitest + React Testing Library)**: 6 unit/integration tests testing the Reading form validation rules and submission flows.
- 🌱 **Automated Seed Script**: Generates a demo patient account (`demo@sweety.com` / `password123`) populated with realistic readings across the previous and current months.

---

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js, PostgreSQL (`pg`), JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, CORS, Dotenv.
- **Database**: PostgreSQL 15+ (with unique compound constraints on `(user_id, reading_date, slot)`).
- **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons, Recharts.
- **Testing**: Jest, Supertest, `pg-mem`, Vitest, React Testing Library, jsdom.
- **Containerization**: Docker, Docker Compose, Nginx.

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js** (v18 or higher) & **npm** (v9 or higher)
- **PostgreSQL** running locally (or Docker)

---

### Option A: Running with Docker Compose (Recommended for 1-Click Launch)

To start the database, backend server, and frontend client all together:

```bash
docker-compose up --build
```

- **Frontend Client**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **PostgreSQL Database**: localhost:5432 (`sweety_db`)

---

### Option B: Local Setup (Node.js & Local PostgreSQL)

#### 1. Clone the repository
```bash
git clone https://github.com/veda1823/-Sweety-Blood-Glucose-Tracker.git
cd -Sweety-Blood-Glucose-Tracker
```

#### 2. Install Dependencies
Install root, server, and client dependencies:
```bash
npm install
cd server && npm install
cd ../client && npm install
cd ..
```

#### 3. Environment Variables Configuration
Copy the provided `.env.example` files:

```bash
# Server environment file
cp server/.env.example server/.env

# Client environment file
cp client/.env.example client/.env
```

Ensure your PostgreSQL credentials in `server/.env` match your local PostgreSQL server:
```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/sweety_db
JWT_SECRET=sweety_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
```

#### 4. Database Setup & Seeding

Create the database in PostgreSQL if it does not already exist:
```sql
CREATE DATABASE sweety_db;
```

Initialize the database schema:
```bash
npm run db:init
```

Seed realistic demo data (creates demo user `demo@sweety.com` with password `password123` and sample readings across current & previous months):
```bash
npm run db:seed
```

#### 5. Start the Development Servers

You can start both server and client concurrently from the root directory:
```bash
npm run dev
```

Or run them in separate terminals:

**Terminal 1 (Server):**
```bash
cd server
npm run dev
```
Server runs on: **http://localhost:5000**

**Terminal 2 (Client):**
```bash
cd client
npm run dev
```
Client runs on: **http://localhost:3000**

---

## 🧪 Running Tests

Both backend and frontend have automated test suites:

### Run all tests from root:
```bash
npm test
```

### Run Backend Tests (Jest + Supertest + `pg-mem`):
```bash
npm run test:server
```
*(Runs 25 automated tests verifying registration, login, validation rules 1–5, user isolation, pagination, and reports calculations).*

### Run Frontend Tests (Vitest + React Testing Library):
```bash
npm run test:client
```
*(Runs 6 automated tests verifying required form errors, boundary conditions, future date prevention, and submission).*

---

## 🔑 Demo Account Credentials

A pre-seeded demo user is available to test all features immediately:
- **Email**: `demo@sweety.com`
- **Password**: `password123`

You can also click the **"1-Click Demo Login"** button on the sign-in screen to log in automatically.

---

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` – Register a new user (`{ name, email, password }`)
- `POST /api/auth/login` – Login (`{ email, password }`)
- `GET /api/auth/me` – Get authenticated user profile (`Bearer <token>`)

### Readings (Protected)
- `POST /api/readings` – Create reading (`{ date, slot, value }`)
- `GET /api/readings` – List user readings (`?page=1&limit=20&date=YYYY-MM-DD`)
- `GET /api/readings/:id` – Get single reading
- `PUT /api/readings/:id` – Update reading (`{ date, slot, value }`)
- `DELETE /api/readings/:id` – Delete reading

### Reports (Protected)
- `GET /api/reports/daily?date=YYYY-MM-DD` – Daily report with stats & slot breakdowns
- `GET /api/reports/month-to-date?date=YYYY-MM-DD` – 1st of month to selected date
- `GET /api/reports/monthly?date=YYYY-MM-DD` – Whole previous month report

---

## 📝 Notes & Assumptions

### Assumptions Made
1. **Date Timezone Standardization**: Dates are stored in `YYYY-MM-DD` format (ISO 8601 calendar date) to prevent timezone boundary drift between client and server. Future date validation compares against the client/server calendar day.
2. **Grammar in Duplicate Slot Messages**: In accordance with the prompt requirement (`"You already have an After lunch reading for this date."`), time slots beginning with a vowel use the article `"an"` (e.g. `After lunch`, `After breakfast`, `After dinner`) while consonant slots use `"a"` (e.g. `Morning (fasting)`).
3. **Monthly Report Definition**: Per assignment specifications, the monthly report evaluates the **whole previous month** relative to the selected date (e.g. if 15 Oct 2026 is selected, the report evaluates 1 Sep 2026 – 30 Sep 2026).
4. **Target Glucose Reference Zones**: Standard clinical reference targets for non-pregnant adults with diabetes are highlighted on charts and cards:
   - Normal Fasting: 70–99 mg/dl
   - Normal Post-meal: 70–140 mg/dl
   - Elevated: 141–199 mg/dl
   - High: ≥ 200 mg/dl
   - Low: < 70 mg/dl

### What I'd Improve with More Time
1. **Redis Caching**: Cache expensive report queries (`/api/reports/*`) in Redis with automatic cache invalidation triggered whenever a user creates, edits, or deletes a reading.
2. **BullMQ Background Reminder Service**: Schedule a daily background worker (e.g. at 8:00 PM) that queries users who have logged fewer than 4 readings for the day and sends an email or push notification reminder.
3. **Doctor / Clinician Portal**: Implement role-based access control (`ROLE_DOCTOR` vs `ROLE_PATIENT`) where healthcare providers can monitor assigned patients, review glycemic variability, and add clinical notes.
4. **Data Export**: Export daily and monthly summaries as PDF reports or CSV spreadsheets for patients to share during doctor visits.
5. **HbA1c Estimation**: Provide an estimated average glucose (eAG) and estimated HbA1c based on 30-day and 90-day averages.
