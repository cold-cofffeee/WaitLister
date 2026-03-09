# LaunchList 🚀

**Viral waitlist builder for startup founders.**

Create beautiful waitlist landing pages with built-in referral tracking. Collect emails, rank users by referrals, and create viral growth — all before writing a single line of product code.

---

## Stack

| Layer    | Technology                    |
| -------- | ----------------------------- |
| Backend  | Node.js, Express.js, TypeScript |
| Database | Turso (libSQL / SQLite)       |
| Frontend | Next.js 14, TypeScript, TailwindCSS |
| Auth     | JWT (bcrypt password hashing) |
| Email    | Resend API                    |

---

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── config.ts              # Environment configuration
│   │   ├── index.ts               # Express app entry point
│   │   ├── validators.ts          # Zod validation schemas
│   │   ├── db/
│   │   │   ├── client.ts          # Turso database client
│   │   │   ├── schema.ts          # SQL table definitions
│   │   │   └── migrate.ts         # Migration script
│   │   ├── middleware/
│   │   │   ├── auth.ts            # JWT auth middleware
│   │   │   └── validate.ts        # Zod validation middleware
│   │   ├── routes/
│   │   │   ├── auth.ts            # Signup & login
│   │   │   ├── projects.ts        # CRUD for projects
│   │   │   └── waitlist.ts        # Waitlist join, leaderboard, CSV export
│   │   └── services/
│   │       └── email.ts           # Resend email service
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx         # Root layout with auth provider
│   │   │   ├── page.tsx           # Landing page
│   │   │   ├── globals.css        # Tailwind CSS
│   │   │   ├── signup/page.tsx    # Signup page
│   │   │   ├── login/page.tsx     # Login page
│   │   │   ├── dashboard/page.tsx # Project dashboard
│   │   │   └── join/[slug]/page.tsx # Public waitlist page
│   │   ├── components/
│   │   │   └── navbar.tsx         # Navigation bar
│   │   └── lib/
│   │       ├── api.ts             # API client functions
│   │       └── auth-context.tsx   # React auth context
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── next.config.js
│
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** >= 18
- **npm** (or pnpm/yarn)
- **Turso CLI** — [Install Turso](https://docs.turso.tech/cli/installation)
- **Resend account** — [Sign up at resend.com](https://resend.com) (free tier works)

---

## Step-by-Step Setup

### 1. Clone the repo

```bash
git clone <your-repo-url> launchlist
cd launchlist
```

### 2. Set up Turso database

```bash
# Install the Turso CLI if you haven't
# macOS/Linux:
curl -sSfL https://get.tur.so/install.sh | bash

# Sign up / log in
turso auth signup   # or: turso auth login

# Create a database
turso db create launchlist

# Get the connection URL
turso db show launchlist --url
# Example output: libsql://launchlist-yourname.turso.io

# Create an auth token
turso db tokens create launchlist
```

### 3. Configure the backend

```bash
cd backend
cp .env.example .env
```

Edit `.env` and fill in:

```env
TURSO_DATABASE_URL=libsql://launchlist-yourname.turso.io
TURSO_AUTH_TOKEN=your-token-from-step-2
JWT_SECRET=a-random-secret-string-at-least-32-chars
RESEND_API_KEY=re_your_resend_api_key
FROM_EMAIL=waitlist@yourdomain.com
FRONTEND_URL=http://localhost:3000
```

### 4. Install backend dependencies & run migrations

```bash
npm install
npm run db:migrate
```

### 5. Start the backend

```bash
npm run dev
```

The API will be running at `http://localhost:4000`.

### 6. Configure the frontend

Open a **new terminal**:

```bash
cd frontend
cp .env.example .env.local
```

The default `.env.local` should already have:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

### 7. Install frontend dependencies & start

```bash
npm install
npm run dev
```

The frontend will be at `http://localhost:3000`.

---

## API Reference

### Auth

| Method | Route          | Description |
| ------ | -------------- | ----------- |
| POST   | `/auth/signup` | Create account |
| POST   | `/auth/login`  | Log in       |

### Projects (auth required)

| Method | Route            | Description          |
| ------ | ---------------- | -------------------- |
| POST   | `/projects`      | Create project       |
| GET    | `/projects`      | List user's projects |
| GET    | `/projects/:slug`| Get project details  |

### Waitlist (public)

| Method | Route                          | Description           |
| ------ | ------------------------------ | --------------------- |
| POST   | `/waitlist/:slug/join`         | Join a waitlist       |
| GET    | `/waitlist/:slug/leaderboard`  | Get top 10 referrers  |
| GET    | `/waitlist/:slug/info`         | Get project info      |

### Admin (auth required)

| Method | Route                   | Description       |
| ------ | ----------------------- | ----------------- |
| GET    | `/admin/export/:slug`   | Export emails CSV  |

---

## Core Features

- **User Auth** — Signup/login with JWT sessions, bcrypt password hashing
- **Project Creation** — Multiple projects per user with custom slugs
- **Public Waitlist Pages** — Beautiful join page at `/join/:slug`
- **Referral System** — Unique referral codes/links, position moves up with more referrals
- **Leaderboard** — Public top-10 by referral count
- **Dashboard** — Stats, leaderboard view, CSV export
- **Email Notifications** — Welcome email with referral link via Resend
- **Security** — Zod input validation, rate limiting, email sanitization, JWT protection

---

## Environment Variables

### Backend (`backend/.env`)

| Variable           | Description                         |
| ------------------ | ----------------------------------- |
| `PORT`             | API server port (default: 4000)     |
| `NODE_ENV`         | `development` or `production`       |
| `TURSO_DATABASE_URL` | Turso libSQL connection URL       |
| `TURSO_AUTH_TOKEN` | Turso auth token                    |
| `JWT_SECRET`       | Secret for signing JWT tokens       |
| `RESEND_API_KEY`   | API key from resend.com             |
| `FROM_EMAIL`       | Sender email for Resend             |
| `FRONTEND_URL`     | Frontend URL for CORS & email links |

### Frontend (`frontend/.env.local`)

| Variable              | Description                     |
| --------------------- | ------------------------------- |
| `NEXT_PUBLIC_API_URL` | Backend API URL (default: `http://localhost:4000`) |

---

## License

MIT
