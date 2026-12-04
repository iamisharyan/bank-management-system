package database

import (
	"database/sql"
	"fmt"
	"log"
	"os"
	"time"

	"bankproject/config"

	_ "github.com/go-sql-driver/mysql"
)

// InitDB
func InitDB(cfg *config.Config) (*sql.DB, error) {
	rootDSN := cfg.GetRootDSN()
	rootDB, err := sql.Open("mysql", rootDSN)
	if err != nil {
		return nil, fmt.Errorf("failed to open root MySQL connection: %w", err)
	}
	defer rootDB.Close()

	if err := rootDB.Ping(); err != nil {
		return nil, fmt.Errorf("failed to ping MySQL server at %s:%s. Please make sure MySQL is running: %w",
			cfg.DBHost, cfg.DBPort, err)
	}

	createDBSQL := fmt.Sprintf("CREATE DATABASE IF NOT EXISTS `%s` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;", cfg.DBName)
	if _, err := rootDB.Exec(createDBSQL); err != nil {
		return nil, fmt.Errorf("failed to create database '%s': %w", cfg.DBName, err)
	}
	log.Printf("Verified database '%s' exists", cfg.DBName)

	targetDSN := cfg.GetDSN()
	db, err := sql.Open("mysql", targetDSN)
	if err != nil {
		return nil, fmt.Errorf("failed to open target database connection: %w", err)
	}

	db.SetMaxOpenConns(25)
	db.SetMaxIdleConns(25)
	db.SetConnMaxLifetime(5 * time.Minute)

	if err := db.Ping(); err != nil {
		return nil, fmt.Errorf("failed to ping target database: %w", err)
	}

	log.Println("Successfully connected to MySQL database pool")

	if err := ensureSchema(db); err != nil {
		log.Printf("Warning during schema setup check: %v", err)
	}

	if err := ensureAuthColumns(db); err != nil {
		log.Printf("Warning during auth column migration: %v", err)
	}

	return db, nil
}

// EnsureSchema
func ensureSchema(db *sql.DB) error {
	var tableName string
	err := db.QueryRow("SHOW TABLES LIKE 'branches'").Scan(&tableName)
	if err == sql.ErrNoRows || tableName == "" {
		return ResetSchema(db)
	}
	log.Println("Database tables are ready.")
	return nil
}

// EnsureAuthColumns
func ensureAuthColumns(db *sql.DB) error {
	var count int
	err := db.QueryRow(`
		SELECT COUNT(*) FROM information_schema.COLUMNS
		WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'employees' AND COLUMN_NAME = 'employee_code'
	`).Scan(&count)
	if err == nil && count == 0 {
		if _, err := db.Exec("ALTER TABLE employees ADD COLUMN employee_code VARCHAR(20) NULL AFTER employee_id"); err != nil {
			return err
		}
		if _, err := db.Exec("UPDATE employees SET employee_code = CONCAT('EMP', LPAD(employee_id, 3, '0')) WHERE employee_code IS NULL OR employee_code = ''"); err != nil {
			return err
		}
		if _, err := db.Exec("ALTER TABLE employees MODIFY COLUMN employee_code VARCHAR(20) NOT NULL, ADD UNIQUE INDEX uq_employee_code (employee_code)"); err != nil {
			return err
		}
	}

	var pwCount int
	err = db.QueryRow(`
		SELECT COUNT(*) FROM information_schema.COLUMNS
		WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'employees' AND COLUMN_NAME = 'password_hash'
	`).Scan(&pwCount)
	if err == nil && pwCount == 0 {
		if _, err := db.Exec("ALTER TABLE employees ADD COLUMN password_hash VARCHAR(255) NOT NULL DEFAULT '' AFTER email"); err != nil {
			return err
		}
	}
	return nil
}

// ResetSchema
func ResetSchema(db *sql.DB) error {
	log.Println("Initializing database schema from schema.sql...")

	schemaPath := "database/schema.sql"
	if _, err := os.Stat(schemaPath); os.IsNotExist(err) {
		if _, err2 := os.Stat("backend/database/schema.sql"); err2 == nil {
			schemaPath = "backend/database/schema.sql"
		} else {
			schemaPath = "../database/schema.sql"
		}
	}

	schemaBytes, err := os.ReadFile(schemaPath)
	if err != nil {
		return fmt.Errorf("unable to read schema.sql: %w", err)
	}

	_, err = db.Exec(string(schemaBytes))
	if err != nil {
		return fmt.Errorf("failed executing schema.sql: %w", err)
	}

	log.Println("Database schema initialized cleanly with 7 tables!")
	return nil
}
