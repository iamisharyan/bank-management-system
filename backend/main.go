package main

import (
	"fmt"
	"log"
	"net/http"
	"os"

	"bankproject/config"
	"bankproject/database"
	"bankproject/handlers"

	"github.com/labstack/echo/v4"
	"github.com/labstack/echo/v4/middleware"
)

// Main
func main() {
	fmt.Println("==========================================================")
	fmt.Println("   BANK MANAGEMENT SYSTEM - ECHO & MYSQL BACKEND         ")
	fmt.Println("==========================================================")

	cfg := config.LoadConfig()
	fmt.Printf("[CONFIG] MySQL Host: %s:%s | Database: %s | User: %s\n",
		cfg.DBHost, cfg.DBPort, cfg.DBName, cfg.DBUser)

	db, err := database.InitDB(cfg)
	if err != nil {
		fmt.Printf("\n[DATABASE ERROR] %v\n", err)
		fmt.Println("----------------------------------------------------------")
		fmt.Println("TIPS TO FIX DATABASE CONNECTION:")
		fmt.Println("1. Make sure MySQL service is running (XAMPP or Windows Service: MySQL80)")
		fmt.Println("2. Check the `.env` credentials:")
		fmt.Println("     DB_USER=root")
		fmt.Println("     DB_PASSWORD=amish123")
		fmt.Println("----------------------------------------------------------")
		log.Fatalf("Fatal: Database initialization failed: %v", err)
	}
	defer db.Close()

	e := echo.New()
	e.HideBanner = true

	e.Use(middleware.Logger())
	e.Use(middleware.Recover())
	e.Use(middleware.CORSWithConfig(middleware.CORSConfig{
		AllowOrigins: []string{"*"},
		AllowMethods: []string{http.MethodGet, http.MethodPost, http.MethodPut, http.MethodDelete, http.MethodOptions},
		AllowHeaders: []string{echo.HeaderOrigin, echo.HeaderContentType, echo.HeaderAccept, echo.HeaderAuthorization},
	}))

	h := handlers.NewBankHandler(db)
	registerRoutes(e, h)

	serverAddr := ":" + cfg.ServerPort
	fmt.Println("==========================================================")
	fmt.Printf(" Server running at: http://localhost%s\n", serverAddr)
	fmt.Printf(" Web UI Dashboard: http://localhost%s\n", serverAddr)
	fmt.Printf(" Framework: Echo v4 (High-performance Go web framework)\n")
	fmt.Println("==========================================================")

	e.Logger.Fatal(e.Start(serverAddr))
}

// RegisterRoutes
func registerRoutes(e *echo.Echo, h *handlers.BankHandler) {
	// Serve Modern Static Frontend UI
	staticDir := "static"
	if _, err := os.Stat(staticDir); os.IsNotExist(err) {
		if _, err2 := os.Stat("backend/static"); err2 == nil {
			staticDir = "backend/static"
		} else {
			staticDir = "../static"
		}
	}
	e.Static("/", staticDir)

	// Health Check
	e.GET("/api/health", func(c echo.Context) error {
		return c.JSON(200, map[string]string{
			"status":    "UP",
			"framework": "Echo v4",
			"database":  "MySQL Connected",
		})
	})

	// Employee Authentication (Public)
	e.GET("/api/auth/status", h.AuthStatus)
	e.POST("/api/auth/setup", h.SetupAdmin)
	e.POST("/api/auth/register", h.RegisterEmployee)
	e.POST("/api/auth/login", h.Login)
	e.POST("/api/auth/init-password", h.InitPassword)

	// Protected Employee Operations
	api := e.Group("/api", h.RequireAuth)
	api.GET("/auth/me", h.Me)
	api.POST("/auth/logout", h.Logout)

	// Dashboard Stats
	api.GET("/dashboard/stats", h.DashboardStats)

	// Database Clean Reset (Optional Helper)
	api.POST("/database/reset", h.ResetDatabase)

	// Branches
	api.GET("/branches", h.ListBranches)
	api.POST("/branches", h.CreateBranch)

	// Customers
	api.GET("/customers", h.ListCustomers)
	api.POST("/customers", h.CreateCustomer)
	api.GET("/customers/:id", h.GetCustomer)

	// Accounts & Operations
	api.GET("/accounts", h.ListAccounts)
	api.POST("/accounts", h.CreateAccount)
	api.POST("/accounts/deposit", h.Deposit)
	api.POST("/accounts/withdraw", h.Withdraw)
	api.POST("/accounts/transfer", h.Transfer)

	// Transactions
	api.GET("/transactions", h.ListTransactions)

	// Loans
	api.GET("/loans", h.ListLoans)
	api.POST("/loans/apply", h.ApplyLoan)
	api.POST("/loans/:id/status", h.UpdateLoanStatus)

	// Cards
	api.GET("/cards", h.ListCards)
	api.POST("/cards/issue", h.IssueCard)

	// Employees
	api.GET("/employees", h.ListEmployees)
	api.POST("/employees", h.CreateEmployee)
	api.POST("/employees/:id/password", h.UpdatePassword)
}
