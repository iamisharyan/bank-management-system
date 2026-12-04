# Demo Bank — Employee Operating Terminal

A clean **Bank Management System** with a Golang Echo backend, React + Tailwind employee terminal UI, MySQL 8.0 schema, and Data Modeler artifacts.

---

## Project Structure

```text
bankproject/
├── backend/                             # Golang (Echo v4) REST server & static host
│   ├── config/                          # Environment & MySQL DSN configuration
│   ├── database/
│   │   ├── db.go                        # MySQL connection pool & schema bootstrap
│   │   └── schema.sql                   # Production MySQL 8.0 SQL schema (7 tables)
│   ├── handlers/                        # REST API endpoints & atomic transactions
│   ├── models/                          # Go structs matching the 7-table schema
│   ├── static/                          # Production-compiled React frontend
│   ├── .env / .env.example              # MySQL & server configuration
│   ├── bankproject.exe                  # Compiled Go binary
│   ├── go.mod / go.sum                  # Go dependencies
│   └── main.go                          # Echo v4 server entrypoint
├── frontend/                            # React 18 + Tailwind CSS + Vite source
│   ├── src/                             # Employee Operating Terminal UI
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── bankmodel.mwb                        # MySQL Workbench Physical Data Model (7 tables)
├── DemoBank_universal_data_modeler.sql  # Universal SQL DDL for Oracle Data Modeler (Physical & Logical)
├── bank.cmd                             # Quick-launch script (starts server & opens Brave)
└── README.md                            # Project documentation
```

---

## Database Schema (7 Tables)

| # | Table | Purpose |
|---|---|---|
| 1 | `branches` | Physical bank branch locations, codes, and contact info |
| 2 | `customers` | Customer demographic profiles and KYC identifiers |
| 3 | `accounts` | Savings, checking, and fixed deposit accounts (`balance >= 0.00`) |
| 4 | `transactions` | Append-only audit ledger for deposits, withdrawals, and transfers |
| 5 | `loans` | Customer loan applications, terms, interest rates, and status |
| 6 | `cards` | Debit and credit cards linked to accounts |
| 7 | `employees` | Staff personnel and terminal roles (`MANAGER`, `TELLER`, `LOAN_OFFICER`, `AUDITOR`) |

---

## Data Modeler (Physical & Logical Models)

1. **MySQL Workbench Physical Model**: Open `bankmodel.mwb` directly in MySQL Workbench (`File -> Open Model`).
2. **Oracle SQL Developer Data Modeler (Physical & Logical Models)**:
   - Open Oracle SQL Developer Data Modeler and click `File -> Import -> DDL File...`.
   - Select `DemoBank_universal_data_modeler.sql` (target **Oracle Database 11g** or **ANSI**) to generate the **Relational / Physical Model** and diagram.
   - Click **Engineer to Logical Model** on the Relational Model toolbar to generate the **Logical Model** entities and relationships.
   - Save via `File -> Save As...` to create your version-matched `.dmd` project.

---

## Running the Application

Run from anywhere using the global terminal alias:
```powershell
bank
```
Or run `bank.cmd` in the project root, or manually start the backend:
```powershell
cd backend
.\bankproject.exe
```
Then open `http://localhost:8080` in your browser.
