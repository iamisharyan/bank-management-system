package database

import (
	"database/sql"
	_ "embed"
	"fmt"
	"log"
	"os"
	"strings"
	"time"

	"bankproject/config"

	_ "github.com/go-sql-driver/mysql"
)

//go:embed schema.sql
var embeddedSchema string

// InitDB
func InitDB(cfg *config.Config) (*sql.DB, error) {
	rootDSN := cfg.GetRootDSN()
	rootDB, err := sql.Open("mysql", rootDSN)
	if err == nil {
		for i := 0; i < 10; i++ {
			if pingErr := rootDB.Ping(); pingErr == nil {
				createDBSQL := fmt.Sprintf("CREATE DATABASE IF NOT EXISTS `%s` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;", cfg.DBName)
				if _, execErr := rootDB.Exec(createDBSQL); execErr != nil {
					log.Printf("Note: skipping CREATE DATABASE (%v)", execErr)
				} else {
					log.Printf("Verified database '%s' exists", cfg.DBName)
				}
				break
			}
			log.Printf("Waiting for MySQL at %s:%s (attempt %d/10)...", cfg.DBHost, cfg.DBPort, i+1)
			time.Sleep(2 * time.Second)
		}
		rootDB.Close()
	}

	targetDSN := cfg.GetDSN()
	db, err := sql.Open("mysql", targetDSN)
	if err != nil {
		return nil, fmt.Errorf("failed to open target database connection: %w", err)
	}

	db.SetMaxOpenConns(25)
	db.SetMaxIdleConns(25)
	db.SetConnMaxLifetime(5 * time.Minute)

	var pingErr error
	for i := 0; i < 10; i++ {
		pingErr = db.Ping()
		if pingErr == nil {
			break
		}
		log.Printf("Waiting for target database '%s' (attempt %d/10)...", cfg.DBName, i+1)
		time.Sleep(2 * time.Second)
	}
	if pingErr != nil {
		return nil, fmt.Errorf("failed to ping target database: %w", pingErr)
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

// StripDatabaseDirectives
func stripDatabaseDirectives(sqlText string) string {
	lines := strings.Split(sqlText, "\n")
	var filtered []string
	skipNextCollate := false
	for _, line := range lines {
		upper := strings.ToUpper(strings.TrimSpace(line))
		if strings.HasPrefix(upper, "CREATE DATABASE") {
			if !strings.Contains(upper, ";") {
				skipNextCollate = true
			}
			continue
		}
		if skipNextCollate {
			if strings.Contains(upper, ";") {
				skipNextCollate = false
			}
			continue
		}
		if strings.HasPrefix(upper, "USE ") {
			continue
		}
		filtered = append(filtered, line)
	}
	return strings.Join(filtered, "\n")
}

// ResetSchema
func ResetSchema(db *sql.DB) error {
	log.Println("Initializing database schema from schema.sql...")

	rawSQL := embeddedSchema
	for _, p := range []string{"database/schema.sql", "backend/database/schema.sql", "../database/schema.sql"} {
		if b, err := os.ReadFile(p); err == nil {
			rawSQL = string(b)
			break
		}
	}

	if rawSQL == "" {
		return fmt.Errorf("unable to locate schema.sql")
	}

	cleanSQL := stripDatabaseDirectives(rawSQL)
	if _, err := db.Exec(cleanSQL); err != nil {
		return fmt.Errorf("failed executing schema.sql: %w", err)
	}

	log.Println("Database schema initialized cleanly with 7 tables!")
	return nil
}
