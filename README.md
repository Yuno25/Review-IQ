# ReviewIQ 🤖

AI-powered Code Review & PR Assistant built with Next.js 16, the ReviewIQ AI engine, PostgreSQL, and Redis.

---

## ⚡ Quick Start

Use Node.js 22 for Windows and Docker Desktop. Run these commands in PowerShell from the folder containing `package.json`. Check that `node.exe -p "process.platform"` prints `win32`.

For an existing setup, start Docker Desktop, run `docker compose up -d`, then run `npm.cmd run dev`. The steps below are for a fresh installation.

### 1. Install dependencies
```powershell
npm.cmd ci
```

### 2. Set up environment variables
```powershell
npm.cmd run env:init
```
This creates a local `.env` with fresh secrets and preserves an existing file. Add the three external credentials below. Use the same Node environment for installation and all npm commands.

### 3. Start infrastructure (Docker)
```powershell
docker compose up -d
```
This starts PostgreSQL on port `5432` and Redis on port `6379`.

### 4. Set up the database
```powershell
# Generate Prisma client
npm.cmd run db:generate

# Apply versioned migrations to a NEW empty database
npm.cmd run db:deploy
```

Existing databases set up with db:push need a migration baseline before switching to db:deploy. Do not reset a populated database.

### 5. Run the development server
```powershell
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📋 All NPM Commands

| Command | Description |
|---|---|
| `npm run dev` | Start dev server on http://localhost:3000 |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run db:generate` | Regenerate Prisma client after schema changes |
| `npm run db:push` | Push schema to DB (no migration file) |
| `npm run db:migrate` | Create and run a migration |
| `npm run db:studio` | Open Prisma Studio (visual DB browser) |
| `npm run db:seed` | Deletes all app data and inserts examples. Only use on a disposable database. |

---

## 🔑 Environment Variables

Use [.env.example](.env.example) for the local defaults. Keep secrets in the ignored `.env` file.

- Create or reuse a [GitHub OAuth app](https://github.com/settings/developers) and set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Use the callback URL given below.
- Create a [Groq key](https://console.groq.com/keys) and set `GROQ_API_KEY` for both review flows.
- Keep `JWT_SECRET` private. Changing it invalidates existing sessions.
- If using GitHub webhooks, configure the same `GITHUB_WEBHOOK_SECRET` in GitHub. Signed webhooks import pull requests for manual review. Leave REVIEW_WORKER_ENABLED unset until a worker is deployed.

## 🐳 Docker Compose Setup

Use the included Docker Compose file. Preserve the named volumes when stopping services with docker compose down.

## 🏗️ Project Structure

```
ReviewIQ/
├── app/
│   ├── (dashboard)/          # Protected dashboard routes
│   │   ├── layout.tsx        # Sidebar + auth guard
│   │   ├── dashboard/        # Main dashboard page
│   │   └── reviews/          # Reviews list + detail
│   ├── api/
│   │   ├── auth/             # GitHub OAuth + logout
│   │   └── review/           # Streaming AI review trigger
│   ├── login/                # Auth page
│   ├── globals.css           # Design tokens + base styles
│   └── layout.tsx            # Root layout + fonts
├── components/
│   ├── layout/Sidebar.tsx    # Main navigation
│   └── dashboard/            # Charts, PR queue, issue breakdown
├── lib/
│   ├── auth.ts               # JWT + GitHub OAuth helpers
│   ├── ai-engine.ts          # AI engine for pull requests
│   ├── db.ts                 # Prisma singleton
│   └── redis.ts              # Redis + rate limiting + queue
├── proxy.ts             # Route protection
├── prisma/
│   └── schema.prisma         # Full DB schema
├── tailwind.config.js        # Design system tokens
└── next.config.js
```

---

## 🚀 Deployment

See [Private Vercel preview](DEPLOYMENT.md) for cloud setup, secrets and database migration steps.

---

## 🎯 GitHub OAuth Setup

1. Go to [github.com/settings/developers](https://github.com/settings/developers)
2. Click **New OAuth App**
3. Set:
   - **Homepage URL**: `http://localhost:3000`
   - **Callback URL**: `http://localhost:3000/api/auth/callback/github`
4. Copy **Client ID** and **Client Secret** into your `.env`

For production, create a separate OAuth app with your production domain.
