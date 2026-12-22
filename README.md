# Expense Tracker

[![CI](https://github.com/NikaBaidoshvilii/ExpenseTracker/actions/workflows/ci.yml/badge.svg)](https://github.com/NikaBaidoshvilii/ExpenseTracker/actions/workflows/ci.yml)

A small full-stack app for tracking personal expenses and monthly budgets: a REST API built with ASP.NET Core and EF Core (PostgreSQL), and a React + TypeScript frontend built with Vite.

**Live demo:** [expensetracker-oet7.onrender.com](https://expensetracker-oet7.onrender.com/)
*(Hosted on a free tier, so the first load can take up to a minute to wake up. Data is stored in a PostgreSQL database on Neon.)*

Click **Try the demo** on the login page to look around with sample data, no registration needed. The demo account can't change its password or account settings, so it stays available for everyone.

![Expense Tracker](docs/screenshot.png)

## Features
- Register, log in and log out; each user only sees their own data
- One-click demo account with sample expenses and budgets, created automatically on startup
- Create, read, update and delete expenses
- Filter by month, year and category
- Spending summary per category, shown as a bar chart
- Monthly budgets per category: progress bars that change colour as you get close to or go over the limit, and a total for the month
- Optional total budget for the whole month, with a warning if the category budgets add up to more
- Suggestions for categories you spend on but have no budget for
- Input validation with clear error messages, shown on the page
- Responsive layout that works on a phone

## Run it
You need the .NET SDK (10.x), Node.js (26 or newer) and Docker Desktop.

1. Start the local PostgreSQL database (in the root folder): `docker compose up -d`
   The app creates the tables and the demo account (`demo@expensetracker.dev` / `Demo123!`) itself on startup.
2. Build the frontend (in the `frontend` folder):
   ```
   npm ci
   npm run build
   ```
   This puts the built React app in `wwwroot`, where ASP.NET serves it.
3. `dotnet run` (in the root folder)
4. Open the address shown in the terminal (for example `http://localhost:5254/`)

Use `ExpenseTracker.http` to try the API endpoints directly.

### Frontend development
For live reload while working on the React app, run both:
- `dotnet run` in the root folder (the API)
- `npm run dev` in the `frontend` folder, then open `http://localhost:5173/`

Vite forwards `/expenses`, `/budgets` and `/auth` requests to the API, so no extra setup is needed.

## Project structure
- `Endpoints/`, `Models/`, `Data/`, `Migrations/`: the ASP.NET Core API and database (`Data/DemoSeeder.cs` creates the demo account)
- `frontend/src/App.tsx`: shows the login screen or the dashboard
- `frontend/src/hooks/`: state and API calls (`useAuth`, `useExpenses`, `useBudgets`, `useDebouncedValue`)
- `frontend/src/components/`: the UI; `Dashboard` puts the forms, filters, list, chart and budgets together
- `frontend/src/api.ts`: small helpers for requests and error messages
- `frontend/src/types.ts`: shared TypeScript types matching the API
- `ExpenseTracker.Tests/`: integration tests

## Tests
Automated API tests use xUnit and `WebApplicationFactory`. Each test run starts the real app against its own temporary PostgreSQL database (deleted afterwards), so your own data is never touched. The local database container must be running (`docker compose up -d`).

```
dotnet test ExpenseTracker.Tests
```

They cover expenses (create, update, delete, filters, sort order, summary), category budgets and the total budget, validation errors (400), and duplicate budgets (409). They also check that logged-out users get 401, that users can't see each other's expenses or change each other's budgets (404), that the demo account can't change its password (403), and that the login cookie is `Secure` in production.

GitHub Actions (`.github/workflows/ci.yml`) runs these tests on every push and pull request to `main`, using a PostgreSQL service container. A second job checks the frontend: Prettier formatting, ESLint and the production build.

## Endpoints
| Method | Path | Description |
|---|---|---|
| GET | /ping | Health check, returns "pong" |
| GET | /expenses | List expenses (optional month, year, category) |
| GET | /expenses/{id} | Get one expense |
| POST | /expenses | Create an expense |
| PUT | /expenses/{id} | Update an expense |
| DELETE | /expenses/{id} | Delete an expense |
| GET | /expenses/summary | Totals per category (optional month, year) |
| GET | /budgets | List budgets |
| GET | /budgets/status | Spent, remaining and percent used per budget (optional month, year; default is the current month) |
| GET | /budgets/total | Total budget and spending for a month (optional month, year; default is the current month) |
| PUT | /budgets/total | Set or change the total budget |
| DELETE | /budgets/total | Remove the total budget |
| POST | /budgets | Create a budget (one per category) |
| PUT | /budgets/{id} | Update a budget |
| DELETE | /budgets/{id} | Delete a budget |
| POST | /auth/register | Create an account |
| POST | /auth/login?useCookies=true | Log in (sets a cookie) |
| POST | /auth/logout | Log out |
| GET | /auth/manage/info | The logged-in user's email |

All `/expenses` and `/budgets` endpoints require login.

## Design decisions
- **Cookie login instead of tokens (JWT).** The frontend and the API run on the same address, so a cookie is simpler, and an `HttpOnly` cookie can't be read by JavaScript.
- **404 instead of 403 for other users' data.** Every query filters by the logged-in user. A 403 would reveal that the item exists.
- **Spent amounts are calculated, never stored.** They always come from the expenses, so they can't get out of sync.
- **One budget per category is checked twice.** The API check gives a clear error message, and a unique index in the database is the safety net.
- **Tests use a real PostgreSQL database.** It's the same database as in production, so queries and constraints behave the same way.
- **State lives in custom hooks, without a state library.** The app is small enough that React's own tools are enough.
- **Known limitation:** a budget applies to every month, so changing it also changes how past months look.

## Tech
- C#, ASP.NET Core minimal APIs, EF Core with PostgreSQL, ASP.NET Core Identity (cookie login)
- Docker Compose for the local database; Neon for the production database
- React 19 and TypeScript, built with Vite
- xUnit and `WebApplicationFactory` for integration tests
- Docker multi-stage build: a Node stage builds the React app, a .NET stage publishes the API, and a small runtime image serves both. Deployed on Render, which rebuilds after each push to `main` once CI has passed.
