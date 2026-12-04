# Demo Bank — Core Banking & Employee Operating Terminal

[![Demo Bank CI](https://github.com/iamisharyan/bank-management-system/actions/workflows/ci.yml/badge.svg)](https://github.com/iamisharyan/bank-management-system/actions/workflows/ci.yml)

A full-stack **Bank Management System & Employee Operating Terminal** built with **Golang (Echo v4)**, **MySQL 8.0 (InnoDB)**, and a monochromatic **React 18 + Tailwind CSS** interface featuring an expandable **Dynamic Island** and authenticated staff access.

---

## Live Deployment

| Service | Platform | Live URL |
|---|---|---|
| **Web Terminal (Frontend)** | **Vercel** | https://frontend-ochre-gamma-44.vercel.app |
| **Core Banking API (Backend)** | **Railway** | https://bank-backend-production-e6e4483b.up.railway.app |
| **API Health Check** | **Vercel &rarr; Railway Proxy** | https://frontend-ochre-gamma-44.vercel.app/api/health |
| **Database** | **Railway MySQL 8** | Managed InnoDB (`bank_management_db`) |

---

## Screenshots

### Executive Employee Dashboard
![Employee Terminal Dashboard](docs/screenshots/dashboard.png)

### Teller Counter (Deposits, Withdrawals & Atomic Wire Transfers)
![Teller Counter Desk](docs/screenshots/teller.png)

### Floating Dynamic Island Operator Drawer
![Expanded Dynamic Island](docs/screenshots/dynamic-island.png)

---

## Key Features

* **Employee Authentication (`Employee ID` + `Password`)**: `bcrypt`-hashed staff credentials, HMAC-SHA256 Bearer session tokens, `RequireAuth` Echo middleware, and automatic first-admin terminal initialization when `employees` is empty.
* **Executive Dashboard & Dynamic Island**: Compact `[DEMO BANK]` Dynamic Island pill that expands into an operator control drawer with live metrics, sync, and sign-out controls.
* **Teller Operations**: Cash deposit, cash withdrawal, and ACID-transactional inter-account wire transfers (`SELECT ... FOR UPDATE` row locking + `balance >= 0.00` DB invariant).
* **7 Operational Workstations**: Dashboard, Teller Counter, Account Desk, Customer KYC, Immutable Audit Ledger, Loan Underwriting, Card Issuance, and Branch & Staff Management.

---

## Project Structure

```text
bank-management-system/
├── .github/
│   └── workflows/
│       └── ci.yml                              # GitHub Actions CI (Go vet/build + Vite production build)
├── backend/                                    # Golang (Echo v4) REST API & embedded schema
│   ├── config/                                 # Env & MySQL DSN config (PORT & MYSQL* aware)
│   ├── database/
│   │   ├── db.go                               # MySQL pool, auto-migration & embedded schema loader
│   │   └── schema.sql                          # MySQL 8.0 schema (7 normalized tables)
│   ├── handlers/
│   │   ├── auth.go                             # Employee login, setup, bcrypt & HMAC middleware
│   │   └── handlers.go                         # Core banking endpoints & ACID transactions
│   ├── models/                                 # Go structs & request payloads
│   ├── static/                                 # Compiled React bundle served by Echo
│   ├── .env.example                            # Environment template
│   ├── go.mod / go.sum                         # Go dependencies
│   └── main.go                                 # Echo v4 router & CORS setup
├── frontend/                                   # React 18 + Tailwind CSS + Vite source
│   ├── src/
│   │   ├── api.js                              # API URL resolver (Vercel proxy & VITE_API_URL)
│   │   ├── components/
│   │   │   ├── DashboardOverview.jsx           # Executive KPI & quick-desk overview
│   │   │   └── LoginView.jsx                   # Employee ID/password login & initial setup
│   │   └── App.jsx                             # Terminal shell, Dynamic Island & 7 desks
│   ├── vercel.json                             # Vercel Vite build & /api/* proxy rewrites to Railway
│   └── vite.config.js                          # Builds to dist (Vercel) or ../backend/static (local)
├── docs/
│   └── screenshots/                            # Live webpage screenshots
├── bankmodel.mwb                               # MySQL Workbench Physical EER Model (7 tables)
├── DemoBank.ddl                                # Standalone MySQL 8.0 DDL script
├── DemoBank_universal_data_modeler.sql         # Universal SQL DDL for Oracle SQL Developer Data Modeler
├── Demo_Bank_Project_Report.docx               # B.Tech Project Report (Quantum University format)
├── bank.cmd                                    # Windows quick-launch script
└── README.md
```

---

## Database Schema (7 Tables)

| # | Table | Purpose |
|---|---|---|
| 1 | `branches` | Physical bank branch locations, routing codes, and contact info |
| 2 | `customers` | Customer demographic profiles and unique KYC identifiers |
| 3 | `accounts` | Savings, checking, and fixed deposit accounts (`CHECK (balance >= 0.00)`) |
| 4 | `transactions` | Append-only audit ledger (`DEPOSIT`, `WITHDRAWAL`, `TRANSFER_IN`, `TRANSFER_OUT`) |
| 5 | `loans` | Customer loan applications, interest rates, terms, and approval status |
| 6 | `cards` | Debit and credit cards linked to accounts with daily spending limits |
| 7 | `employees` | Staff directory with `employee_code`, `password_hash`, and role (`MANAGER`, `TELLER`, `LOAN_OFFICER`, `AUDITOR`) |

---

## Data Modeler (Physical & Logical Models)

1. **MySQL Workbench Physical Model**: Open [`bankmodel.mwb`](bankmodel.mwb) via `File -> Open Model`.
2. **MySQL DDL**: Execute [`DemoBank.ddl`](DemoBank.ddl) in MySQL 8.0 / MySQL Workbench / DBeaver.
3. **Oracle SQL Developer Data Modeler**:
   * `File -> Import -> DDL File...` &rarr; select [`DemoBank_universal_data_modeler.sql`](DemoBank_universal_data_modeler.sql) (Oracle 11g / ANSI) to generate the **Relational / Physical Model**.
   * Click **Engineer to Logical Model** on the toolbar to generate the **Logical Model**, then `File -> Save As...` to save your `.dmd`.

---

## Running Locally

### Backend (Go + MySQL)
```powershell
cd backend
copy .env.example .env   # Configure DB_USER, DB_PASSWORD, DB_HOST, DB_PORT, DB_NAME
go run main.go
```
Or run `bank` / `bank.cmd` on Windows to start the backend and launch Brave at `http://localhost:8080`.

### Frontend (Vite Dev Server)
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` (`/api` requests proxy automatically to `http://localhost:8080`).
