-- =============================================================================
-- DEMO BANK - UNIVERSAL DATA MODELER DDL IMPORT SCRIPT
-- Compatible with: ALL versions of Oracle SQL Developer Data Modeler (Old & New)
-- Standard: ANSI-92 / Oracle 9i/10g/11g/12c/19c/21c/23ai Compatible
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. DROP EXISTING CONSTRAINTS & TABLES (Clean Import)
-- -----------------------------------------------------------------------------
DROP TABLE transactions CASCADE CONSTRAINTS;
DROP TABLE cards CASCADE CONSTRAINTS;
DROP TABLE loans CASCADE CONSTRAINTS;
DROP TABLE accounts CASCADE CONSTRAINTS;
DROP TABLE employees CASCADE CONSTRAINTS;
DROP TABLE customers CASCADE CONSTRAINTS;
DROP TABLE branches CASCADE CONSTRAINTS;

-- -----------------------------------------------------------------------------
-- 2. CREATE BASE TABLES
-- -----------------------------------------------------------------------------

CREATE TABLE branches (
    branch_id       NUMBER(10) NOT NULL,
    branch_code     VARCHAR2(20) NOT NULL,
    branch_name     VARCHAR2(100) NOT NULL,
    city            VARCHAR2(50) NOT NULL,
    address         VARCHAR2(255) NOT NULL,
    phone           VARCHAR2(20) NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE customers (
    customer_id     NUMBER(10) NOT NULL,
    first_name      VARCHAR2(50) NOT NULL,
    last_name       VARCHAR2(50) NOT NULL,
    email           VARCHAR2(100) NOT NULL,
    phone           VARCHAR2(20) NOT NULL,
    national_id     VARCHAR2(50) NOT NULL,
    address         VARCHAR2(500) NOT NULL,
    date_of_birth   DATE NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE accounts (
    account_id      NUMBER(10) NOT NULL,
    account_number  VARCHAR2(20) NOT NULL,
    customer_id     NUMBER(10) NOT NULL,
    branch_id       NUMBER(10) NOT NULL,
    account_type    VARCHAR2(20) DEFAULT 'SAVINGS' NOT NULL,
    balance         NUMBER(15,2) DEFAULT 0.00 NOT NULL,
    status          VARCHAR2(20) DEFAULT 'ACTIVE' NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE transactions (
    transaction_id      NUMBER(10) NOT NULL,
    account_id          NUMBER(10) NOT NULL,
    transaction_type    VARCHAR2(20) NOT NULL,
    amount              NUMBER(15,2) NOT NULL,
    balance_after       NUMBER(15,2) NOT NULL,
    description         VARCHAR2(255),
    transaction_date    TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE loans (
    loan_id             NUMBER(10) NOT NULL,
    customer_id         NUMBER(10) NOT NULL,
    branch_id           NUMBER(10) NOT NULL,
    loan_type           VARCHAR2(20) NOT NULL,
    amount              NUMBER(15,2) NOT NULL,
    interest_rate       NUMBER(5,2) NOT NULL,
    duration_months     NUMBER(5) NOT NULL,
    status              VARCHAR2(20) DEFAULT 'PENDING' NOT NULL,
    application_date    TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE cards (
    card_id         NUMBER(10) NOT NULL,
    account_id      NUMBER(10) NOT NULL,
    card_number     VARCHAR2(16) NOT NULL,
    card_type       VARCHAR2(10) DEFAULT 'DEBIT' NOT NULL,
    expiry_date     DATE NOT NULL,
    cvv             VARCHAR2(4) NOT NULL,
    daily_limit     NUMBER(10,2) DEFAULT 50000.00 NOT NULL,
    status          VARCHAR2(10) DEFAULT 'ACTIVE' NOT NULL,
    issued_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE employees (
    employee_id     NUMBER(10) NOT NULL,
    employee_code   VARCHAR2(20) NOT NULL,
    branch_id       NUMBER(10) NOT NULL,
    first_name      VARCHAR2(50) NOT NULL,
    last_name       VARCHAR2(50) NOT NULL,
    email           VARCHAR2(100) NOT NULL,
    password_hash   VARCHAR2(255) NOT NULL,
    role            VARCHAR2(20) NOT NULL,
    salary          NUMBER(10,2) NOT NULL,
    hire_date       DATE NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- -----------------------------------------------------------------------------
-- 3. PRIMARY KEYS
-- -----------------------------------------------------------------------------
ALTER TABLE branches ADD CONSTRAINT pk_branches PRIMARY KEY (branch_id);
ALTER TABLE customers ADD CONSTRAINT pk_customers PRIMARY KEY (customer_id);
ALTER TABLE accounts ADD CONSTRAINT pk_accounts PRIMARY KEY (account_id);
ALTER TABLE transactions ADD CONSTRAINT pk_transactions PRIMARY KEY (transaction_id);
ALTER TABLE loans ADD CONSTRAINT pk_loans PRIMARY KEY (loan_id);
ALTER TABLE cards ADD CONSTRAINT pk_cards PRIMARY KEY (card_id);
ALTER TABLE employees ADD CONSTRAINT pk_employees PRIMARY KEY (employee_id);

-- -----------------------------------------------------------------------------
-- 4. UNIQUE CONSTRAINTS
-- -----------------------------------------------------------------------------
ALTER TABLE branches ADD CONSTRAINT uq_branch_code UNIQUE (branch_code);
ALTER TABLE customers ADD CONSTRAINT uq_customer_email UNIQUE (email);
ALTER TABLE customers ADD CONSTRAINT uq_customer_phone UNIQUE (phone);
ALTER TABLE customers ADD CONSTRAINT uq_customer_nid UNIQUE (national_id);
ALTER TABLE accounts ADD CONSTRAINT uq_account_number UNIQUE (account_number);
ALTER TABLE cards ADD CONSTRAINT uq_card_number UNIQUE (card_number);
ALTER TABLE employees ADD CONSTRAINT uq_employee_code UNIQUE (employee_code);
ALTER TABLE employees ADD CONSTRAINT uq_employee_email UNIQUE (email);

-- -----------------------------------------------------------------------------
-- 5. CHECK CONSTRAINTS
-- -----------------------------------------------------------------------------
ALTER TABLE accounts ADD CONSTRAINT chk_acc_type CHECK (account_type IN ('SAVINGS', 'CHECKING', 'FIXED_DEPOSIT'));
ALTER TABLE accounts ADD CONSTRAINT chk_acc_balance CHECK (balance >= 0);
ALTER TABLE accounts ADD CONSTRAINT chk_acc_status CHECK (status IN ('ACTIVE', 'DORMANT', 'FROZEN', 'CLOSED'));
ALTER TABLE transactions ADD CONSTRAINT chk_txn_type CHECK (transaction_type IN ('DEPOSIT', 'WITHDRAWAL', 'TRANSFER_IN', 'TRANSFER_OUT'));
ALTER TABLE transactions ADD CONSTRAINT chk_txn_amount CHECK (amount > 0);
ALTER TABLE loans ADD CONSTRAINT chk_loan_type CHECK (loan_type IN ('PERSONAL', 'HOME', 'EDUCATION', 'AUTO'));
ALTER TABLE loans ADD CONSTRAINT chk_loan_amount CHECK (amount > 0);
ALTER TABLE loans ADD CONSTRAINT chk_loan_duration CHECK (duration_months > 0);
ALTER TABLE loans ADD CONSTRAINT chk_loan_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'DISBURSED', 'PAID_OFF'));
ALTER TABLE cards ADD CONSTRAINT chk_card_type CHECK (card_type IN ('DEBIT', 'CREDIT'));
ALTER TABLE cards ADD CONSTRAINT chk_card_status CHECK (status IN ('ACTIVE', 'BLOCKED', 'EXPIRED'));
ALTER TABLE employees ADD CONSTRAINT chk_emp_role CHECK (role IN ('MANAGER', 'TELLER', 'LOAN_OFFICER', 'AUDITOR'));

-- -----------------------------------------------------------------------------
-- 6. INDEXES
-- -----------------------------------------------------------------------------
CREATE INDEX idx_customer_name ON customers (last_name, first_name);
CREATE INDEX idx_txn_date ON transactions (transaction_date);
CREATE INDEX idx_txn_account ON transactions (account_id, transaction_date DESC);

-- -----------------------------------------------------------------------------
-- 7. FOREIGN KEYS (Generates Relational Lines in Data Modeler)
-- -----------------------------------------------------------------------------
ALTER TABLE accounts 
    ADD CONSTRAINT fk_accounts_customer FOREIGN KEY (customer_id) 
    REFERENCES customers (customer_id) ON DELETE CASCADE;

ALTER TABLE accounts 
    ADD CONSTRAINT fk_accounts_branch FOREIGN KEY (branch_id) 
    REFERENCES branches (branch_id);

ALTER TABLE transactions 
    ADD CONSTRAINT fk_transactions_account FOREIGN KEY (account_id) 
    REFERENCES accounts (account_id) ON DELETE CASCADE;

ALTER TABLE loans 
    ADD CONSTRAINT fk_loans_customer FOREIGN KEY (customer_id) 
    REFERENCES customers (customer_id) ON DELETE CASCADE;

ALTER TABLE loans 
    ADD CONSTRAINT fk_loans_branch FOREIGN KEY (branch_id) 
    REFERENCES branches (branch_id);

ALTER TABLE cards 
    ADD CONSTRAINT fk_cards_account FOREIGN KEY (account_id) 
    REFERENCES accounts (account_id) ON DELETE CASCADE;

ALTER TABLE employees 
    ADD CONSTRAINT fk_employees_branch FOREIGN KEY (branch_id) 
    REFERENCES branches (branch_id);

-- -----------------------------------------------------------------------------
-- 8. TABLE DOCUMENTATION (Appears in Data Modeler Dictionary)
-- -----------------------------------------------------------------------------
COMMENT ON TABLE branches IS 'Bank branches and operational clearing hubs.';
COMMENT ON TABLE customers IS 'KYC-registered individual bank customers.';
COMMENT ON TABLE accounts IS 'Customer demand deposit, savings, and checking accounts.';
COMMENT ON TABLE transactions IS 'Immutable double-entry transaction journal.';
COMMENT ON TABLE loans IS 'Sanctioned customer credit contracts and mortgages.';
COMMENT ON TABLE cards IS 'Debit and credit payment cards linked to accounts.';
COMMENT ON TABLE employees IS 'Bank staff members and operational roles.';
