package config

import (
	"fmt"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	DBUser     string
	DBPassword string
	DBHost     string
	DBPort     string
	DBName     string
	ServerPort string
}

// LoadConfig
func LoadConfig() *Config {
	if err := godotenv.Load(".env"); err != nil {
		if err2 := godotenv.Load("backend/.env"); err2 != nil {
			_ = godotenv.Load("../.env")
		}
	}

	return &Config{
		DBUser:     getEnv("DB_USER", "root"),
		DBPassword: getEnv("DB_PASSWORD", ""),
		DBHost:     getEnv("DB_HOST", "127.0.0.1"),
		DBPort:     getEnv("DB_PORT", "3306"),
		DBName:     getEnv("DB_NAME", "bank_management_db"),
		ServerPort: getEnv("SERVER_PORT", "8080"),
	}
}

// GetDSN
func (c *Config) GetDSN() string {
	if c.DBPassword == "" {
		return fmt.Sprintf("%s@tcp(%s:%s)/%s?parseTime=true&multiStatements=true",
			c.DBUser, c.DBHost, c.DBPort, c.DBName)
	}
	return fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?parseTime=true&multiStatements=true",
		c.DBUser, c.DBPassword, c.DBHost, c.DBPort, c.DBName)
}

// GetRootDSN
func (c *Config) GetRootDSN() string {
	if c.DBPassword == "" {
		return fmt.Sprintf("%s@tcp(%s:%s)/?parseTime=true&multiStatements=true",
			c.DBUser, c.DBHost, c.DBPort)
	}
	return fmt.Sprintf("%s:%s@tcp(%s:%s)/?parseTime=true&multiStatements=true",
		c.DBUser, c.DBPassword, c.DBHost, c.DBPort)
}

// GetEnv
func getEnv(key, defaultVal string) string {
	val := os.Getenv(key)
	if val == "" {
		return defaultVal
	}
	return val
}
