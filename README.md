# FinanceOS — Finance Dashboard (MERN Stack)

A full-stack finance dashboard built with **MongoDB, Express, React, Node.js** and Tailwind CSS, featuring role-based access control, financial record management, and aggregated analytics.

---

## Assumptions Made

1. **First registered user becomes Admin** automatically — no manual seeding required.
2. **Soft deletes** are used for records (`isDeleted` flag + `deletedAt` timestamp) to preserve audit history.
3. **Analysts** can view all records and analytics but cannot create/edit/delete records.
4. **Viewers** can see the dashboard summary and records list but no detailed analytics.
5. All record filters (type, category, date range, search) are applied **server-side**.
6. Amounts are stored in INR (₹) and formatted with `en-IN` locale.

---

## Project Structure

```
finance-dashboard/
├── backend/
│   ├── config/db.js                  # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js         # Register, login, getMe
│   │   ├── userController.js         # CRUD for users (admin only)
│   │   ├── recordController.js       # CRUD + filtering for records
│   │   └── dashboardController.js    # Aggregation analytics
│   ├── middleware/
│   │   ├── auth.js                   # JWT protect + authorize() RBAC
│   │   └── validate.js               # express-validator rules
│   ├── models/
│   │   ├── User.js                   # User schema
│   │   └── Record.js                 # Financial record schema (soft delete)
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── recordRoutes.js
│   │   └── dashboardRoutes.js
│   ├── utils/seed.js                 # Demo data seeder
│   ├── .env.example
│   └── server.js
│
└── frontend/
    └── src/
        ├── context/AuthContext.jsx   # Global auth state + JWT
        ├── pages/
        │   ├── LoginPage.jsx
        │   ├── DashboardPage.jsx     # Summary + charts
        │   ├── RecordsPage.jsx       # CRUD table + filters
        │   ├── UsersPage.jsx         # User management (admin)
        │   └── ProfilePage.jsx
        ├── components/layout/
        │   └── Layout.jsx            # Sidebar + protected routes
        ├── services/api.js           # Axios instance + all API calls
        └── App.jsx
```

---

## Setup & Installation

### Prerequisites
- Node.js >= 18
- MongoDB (local or Atlas)

### 1. Install dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment

```bash
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
```

### 3. Seed demo data (optional)

```bash
cd backend && npm run seed
```

Demo accounts created:

| Role    | Email              | Password   |
|---------|--------------------|------------|
| Admin   | admin@demo.com     | admin123   |
| Analyst | analyst@demo.com   | analyst123 |
| Viewer  | viewer@demo.com    | viewer123  |

### 4. Run development servers

```bash
# Terminal 1 — Backend on port 5000
cd backend && npm run dev

# Terminal 2 — Frontend on port 3000
cd frontend && npm run dev
```

Open http://localhost:3000

---

## Role-Based Access Control

| Action                         | Viewer | Analyst | Admin |
|--------------------------------|--------|---------|-------|
| View dashboard summary         | YES    | YES     | YES   |
| View records list              | YES    | YES     | YES   |
| View trend charts              | NO     | YES     | YES   |
| View category analytics        | NO     | YES     | YES   |
| Create / Edit / Delete records | NO     | NO      | YES   |
| Manage users                   | NO     | NO      | YES   |

Access is enforced at the **middleware layer** using `authorize(...roles)` — not just on the frontend.

---

## API Reference

### Auth
```
POST   /api/auth/register    Public    Create account
POST   /api/auth/login       Public    Login, returns JWT
GET    /api/auth/me          Private   Get current user
```

### Records
```
GET    /api/records          All       List with filter/search/pagination
GET    /api/records/:id      All       Single record
POST   /api/records          Admin     Create record
PUT    /api/records/:id      Admin     Update record
DELETE /api/records/:id      Admin     Soft-delete record
```

**GET /api/records query params:** `type`, `category`, `startDate`, `endDate`, `search`, `page`, `limit`, `sortBy`, `sortOrder`

### Dashboard
```
GET    /api/dashboard/summary     All              Income, expense, net balance, recent activity
GET    /api/dashboard/trends      Admin, Analyst   Monthly/weekly income vs expense chart data
GET    /api/dashboard/categories  Admin, Analyst   Category totals with percentages
```

### Users (Admin only)
```
GET    /api/users            List users (filter by role/status, paginate)
GET    /api/users/:id        Get single user
PUT    /api/users/:id        Update name, role, status
DELETE /api/users/:id        Delete user
```

---

## Security

- JWT authentication with Bearer token
- Bcrypt password hashing (10 salt rounds)
- Rate limiting: 100 req / 15 min per IP
- Input validation via express-validator on all write endpoints
- Role-based middleware on every protected route
- Inactive account blocked even with valid JWT
- Admins cannot deactivate or delete themselves

---

## Additional Features

- Soft deletes with audit trail (isDeleted + deletedAt)
- Pagination on records and users
- Full-text search on record title and notes
- MongoDB aggregation pipelines for analytics
- Recharts bar and pie charts for visual analytics
- Mobile-responsive sidebar layout

---

## Tech Stack

| Layer      | Technology                         |
|------------|------------------------------------|
| Runtime    | Node.js 18+                        |
| Framework  | Express.js                         |
| Database   | MongoDB + Mongoose ODM             |
| Auth       | jsonwebtoken + bcryptjs            |
| Validation | express-validator                  |
| Frontend   | React 18 + Vite                    |
| Styling    | Tailwind CSS                       |
| State      | @tanstack/react-query              |
| Charts     | Recharts                           |
| HTTP       | Axios                              |

---

## Tradeoffs & Design Decisions

1. **Soft delete over hard delete** — Keeps financial audit trail intact; important for real finance apps.
2. **Single records collection** — Using a `type` field instead of separate income/expense collections keeps the schema flexible and queries simpler.
3. **Long-lived JWTs** — Kept simple for assessment; production would add refresh token rotation.
4. **Server-side filtering** — All filtering, searching, and pagination happens in MongoDB, not in memory — scales well.
5. **First-user admin** — Removes the chicken-and-egg problem of needing an admin to create the first admin.
