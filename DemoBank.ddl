-- =====================================================================
-- DEMO BANK - DATA DEFINITION LANGUAGE (DDL)
-- Target RDBMS : MySQL 8.0+ (InnoDB)
-- Database     : bank_management_db
-- Tables (7)   : branches, customers, accounts, transactions,
--                loans, cards, employees
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `bank_management_db`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE `bank_management_db`;

-- Drop tables in reverse dependency order
DROP TABLE IF EXISTS `transactions`;
DROP TABLE IF EXISTS `cards`;
DROP TABLE IF EXISTS `loans`;
DROP TABLE IF EXISTS `accounts`;
DROP TABLE IF EXISTS `employees`;
DROP TABLE IF EXISTS `customers`;
DROP TABLE IF EXISTS `branches`;

-- 1. Physical Bank Branches
CREATE TABLE `branches` (
    `branch_id`   INT AUTO_INCREMENT PRIMARY KEY,
    `branch_code` VARCHAR(20)  NOT NULL UNIQUE,
    `branch_name` VARCHAR(100) NOT NULL,
    `city`        VARCHAR(50)  NOT NULL,
    `address`     VARCHAR(255) NOT NULL,
    `phone`       VARCHAR(20)  NOT NULL,
    `created_at`  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Customer Profiles & KYC Records
CREATE TABLE `customers` (
    `customer_id`   INT AUTO_INCREMENT PRIMARY KEY,
    `first_name`    VARCHAR(50)  NOT NULL,
    `last_name`     VARCHAR(50)  NOT NULL,
    `email`         VARCHAR(100) NOT NULL UNIQUE,
    `phone`         VARCHAR(20)  NOT NULL UNIQUE,
    `national_id`   VARCHAR(50)  NOT NULL UNIQUE,
    `address`       TEXT         NOT NULL,
    `date_of_birth` DATE         NOT NULL,
    `created_at`    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_customer_name` (`last_name`, `first_name`)
) ENGINE=InnoDB;

-- 3. Customer Deposit Accounts
CREATE TABLE `accounts` (
    `account_id`     INT AUTO_INCREMENT PRIMARY KEY,
    `account_number` VARCHAR(20)    NOT NULL UNIQUE,
    `customer_id`    INT            NOT NULL,
    `branch_id`      INT            NOT NULL,
    `account_type`   ENUM('SAVINGS', 'CHECKING', 'FIXED_DEPOSIT') NOT NULL DEFAULT 'SAVINGS',
    `balance`        DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    `status`         ENUM('ACTIVE', 'DORMANT', 'FROZEN', 'CLOSED') NOT NULL DEFAULT 'ACTIVE',
    `created_at`     TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_accounts_customer`
        FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_accounts_branch`
        FOREIGN KEY (`branch_id`) REFERENCES `branches` (`branch_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `chk_account_balance`
        CHECK (`balance` >= 0.00)
) ENGINE=InnoDB;

-- 4. Immutable Transaction Audit Ledger
CREATE TABLE `transactions` (
    `transaction_id`   INT AUTO_INCREMENT PRIMARY KEY,
    `account_id`       INT            NOT NULL,
    `transaction_type` ENUM('DEPOSIT', 'WITHDRAWAL', 'TRANSFER_IN', 'TRANSFER_OUT') NOT NULL,
    `amount`           DECIMAL(15, 2) NOT NULL,
    `balance_after`    DECIMAL(15, 2) NOT NULL,
    `description`      VARCHAR(255)   NULL,
    `transaction_date` TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_transactions_account`
        FOREIGN KEY (`account_id`) REFERENCES `accounts` (`account_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `chk_transaction_amount`
        CHECK (`amount` > 0.00),
    INDEX `idx_txn_date` (`transaction_date`),
    INDEX `idx_txn_account` (`account_id`, `transaction_date` DESC)
) ENGINE=InnoDB;

-- 5. Customer Loan Contracts
CREATE TABLE `loans` (
    `loan_id`          INT AUTO_INCREMENT PRIMARY KEY,
    `customer_id`      INT            NOT NULL,
    `branch_id`        INT            NOT NULL,
    `loan_type`        ENUM('PERSONAL', 'HOME', 'EDUCATION', 'AUTO') NOT NULL,
    `amount`           DECIMAL(15, 2) NOT NULL,
    `interest_rate`    DECIMAL(5, 2)  NOT NULL,
    `duration_months`  INT            NOT NULL,
    `status`           ENUM('PENDING', 'APPROVED', 'REJECTED', 'DISBURSED', 'PAID_OFF') NOT NULL DEFAULT 'PENDING',
    `application_date` TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_loans_customer`
        FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_loans_branch`
        FOREIGN KEY (`branch_id`) REFERENCES `branches` (`branch_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `chk_loan_amount`
        CHECK (`amount` > 0.00),
    CONSTRAINT `chk_loan_duration`
        CHECK (`duration_months` > 0)
) ENGINE=InnoDB;

-- 6. Debit & Credit Cards
CREATE TABLE `cards` (
    `card_id`     INT AUTO_INCREMENT PRIMARY KEY,
    `account_id`  INT            NOT NULL,
    `card_number` VARCHAR(16)    NOT NULL UNIQUE,
    `card_type`   ENUM('DEBIT', 'CREDIT') NOT NULL DEFAULT 'DEBIT',
    `expiry_date` DATE           NOT NULL,
    `cvv`         VARCHAR(4)     NOT NULL,
    `daily_limit` DECIMAL(10, 2) NOT NULL DEFAULT 50000.00,
    `status`      ENUM('ACTIVE', 'BLOCKED', 'EXPIRED') NOT NULL DEFAULT 'ACTIVE',
    `issued_at`   TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_cards_account`
        FOREIGN KEY (`account_id`) REFERENCES `accounts` (`account_id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 7. Bank Staff & Authentication Credentials
CREATE TABLE `employees` (
    `employee_id`   INT AUTO_INCREMENT PRIMARY KEY,
    `employee_code` VARCHAR(20)    NOT NULL UNIQUE,
    `branch_id`     INT            NOT NULL,
    `first_name`    VARCHAR(50)    NOT NULL,
    `last_name`     VARCHAR(50)    NOT NULL,
    `email`         VARCHAR(100)   NOT NULL UNIQUE,
    `password_hash` VARCHAR(255)   NOT NULL,
    `role`          ENUM('MANAGER', 'TELLER', 'LOAN_OFFICER', 'AUDITOR') NOT NULL,
    `salary`        DECIMAL(10, 2) NOT NULL,
    `hire_date`     DATE           NOT NULL,
    `created_at`    TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_employees_branch`
        FOREIGN KEY (`branch_id`) REFERENCES `branches` (`branch_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;
