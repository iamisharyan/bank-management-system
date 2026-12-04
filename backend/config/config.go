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
		DBUser:     getEnvMulti([]string{"DB_USER", "MYSQLUSER"}, "root"),
		DBPassword: getEnvMulti([]string{"DB_PASSWORD", "MYSQLPASSWORD", "MYSQL_ROOT_PASSWORD"}, ""),
		DBHost:     getEnvMulti([]string{"DB_HOST", "MYSQLHOST"}, "127.0.0.1"),
		DBPort:     getEnvMulti([]string{"DB_PORT", "MYSQLPORT"}, "3306"),
		DBName:     getEnvMulti([]string{"DB_NAME", "MYSQLDATABASE", "MYSQL_DATABASE"}, "bank_management_db"),
		ServerPort: getEnvMulti([]string{"PORT", "SERVER_PORT"}, "8080"),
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

// GetEnvMulti
func getEnvMulti(keys []string, defaultVal string) string {
	for _, key := range keys {
		if val := os.Getenv(key); val != "" {
			return val
		}
	}
	return defaultVal
}
