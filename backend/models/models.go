package models

import "time"

// Branch
type Branch struct {
	BranchID   int       `json:"branch_id"`
	BranchCode string    `json:"branch_code"`
	BranchName string    `json:"branch_name"`
	City       string    `json:"city"`
	Address    string    `json:"address"`
	Phone      string    `json:"phone"`
	CreatedAt  time.Time `json:"created_at"`
}

// Customer
type Customer struct {
	CustomerID  int       `json:"customer_id"`
	FirstName   string    `json:"first_name"`
	LastName    string    `json:"last_name"`
	Email       string    `json:"email"`
	Phone       string    `json:"phone"`
	NationalID  string    `json:"national_id"`
	Address     string    `json:"address"`
	DateOfBirth string    `json:"date_of_birth"`
	CreatedAt   time.Time `json:"created_at"`
}

// Account
type Account struct {
	AccountID     int       `json:"account_id"`
	AccountNumber string    `json:"account_number"`
	CustomerID    int       `json:"customer_id"`
	BranchID      int       `json:"branch_id"`
	AccountType   string    `json:"account_type"`
	Balance       float64   `json:"balance"`
	Status        string    `json:"status"`
	CreatedAt     time.Time `json:"created_at"`

	CustomerName string `json:"customer_name,omitempty"`
	BranchName   string `json:"branch_name,omitempty"`
}

// Transaction
type Transaction struct {
	TransactionID   int       `json:"transaction_id"`
	AccountID       int       `json:"account_id"`
	AccountNumber   string    `json:"account_number,omitempty"`
	TransactionType string    `json:"transaction_type"`
	Amount          float64   `json:"amount"`
	BalanceAfter    float64   `json:"balance_after"`
	Description     string    `json:"description"`
	TransactionDate time.Time `json:"transaction_date"`
}

// Loan
type Loan struct {
	LoanID          int       `json:"loan_id"`
	CustomerID      int       `json:"customer_id"`
	BranchID        int       `json:"branch_id"`
	LoanType        string    `json:"loan_type"`
	Amount          float64   `json:"amount"`
	InterestRate    float64   `json:"interest_rate"`
	DurationMonths  int       `json:"duration_months"`
	Status          string    `json:"status"`
	ApplicationDate time.Time `json:"application_date"`

	CustomerName string `json:"customer_name,omitempty"`
	BranchName   string `json:"branch_name,omitempty"`
}

// Card
type Card struct {
	CardID        int       `json:"card_id"`
	AccountID     int       `json:"account_id"`
	AccountNumber string    `json:"account_number,omitempty"`
	CardNumber    string    `json:"card_number"`
	CardType      string    `json:"card_type"`
	ExpiryDate    string    `json:"expiry_date"`
	CVV           string    `json:"cvv"`
	DailyLimit    float64   `json:"daily_limit"`
	Status        string    `json:"status"`
	IssuedAt      time.Time `json:"issued_at"`
}

// Employee
type Employee struct {
	EmployeeID   int       `json:"employee_id"`
	EmployeeCode string    `json:"employee_code"`
	BranchID     int       `json:"branch_id"`
	BranchName   string    `json:"branch_name,omitempty"`
	FirstName    string    `json:"first_name"`
	LastName     string    `json:"last_name"`
	Email        string    `json:"email"`
	PasswordHash string    `json:"-"`
	Role         string    `json:"role"`
	Salary       float64   `json:"salary"`
	HireDate     string    `json:"hire_date"`
	CreatedAt    time.Time `json:"created_at"`
}

// CreateBranchRequest
type CreateBranchRequest struct {
	BranchCode string `json:"branch_code"`
	BranchName string `json:"branch_name"`
	City       string `json:"city"`
	Address    string `json:"address"`
	Phone      string `json:"phone"`
}

// CreateCustomerRequest
type CreateCustomerRequest struct {
	FirstName   string `json:"first_name"`
	LastName    string `json:"last_name"`
	Email       string `json:"email"`
	Phone       string `json:"phone"`
	NationalID  string `json:"national_id"`
	Address     string `json:"address"`
	DateOfBirth string `json:"date_of_birth"`
}

// CreateAccountRequest
type CreateAccountRequest struct {
	CustomerID     int     `json:"customer_id"`
	BranchID       int     `json:"branch_id"`
	AccountType    string  `json:"account_type"`
	InitialDeposit float64 `json:"initial_deposit"`
}

// DepositRequest
type DepositRequest struct {
	AccountNumber string  `json:"account_number"`
	Amount        float64 `json:"amount"`
	Description   string  `json:"description"`
}

// WithdrawRequest
type WithdrawRequest struct {
	AccountNumber string  `json:"account_number"`
	Amount        float64 `json:"amount"`
	Description   string  `json:"description"`
}

// TransferRequest
type TransferRequest struct {
	FromAccountNumber string  `json:"from_account_number"`
	ToAccountNumber   string  `json:"to_account_number"`
	Amount            float64 `json:"amount"`
	Description       string  `json:"description"`
}

// LoanApplicationRequest
type LoanApplicationRequest struct {
	CustomerID     int     `json:"customer_id"`
	BranchID       int     `json:"branch_id"`
	LoanType       string  `json:"loan_type"`
	Amount         float64 `json:"amount"`
	InterestRate   float64 `json:"interest_rate"`
	DurationMonths int     `json:"duration_months"`
}

// UpdateLoanStatusRequest
type UpdateLoanStatusRequest struct {
	Status string `json:"status"`
}

// IssueCardRequest
type IssueCardRequest struct {
	AccountNumber string  `json:"account_number"`
	CardType      string  `json:"card_type"`
	DailyLimit    float64 `json:"daily_limit"`
}

// CreateEmployeeRequest
type CreateEmployeeRequest struct {
	BranchID     int     `json:"branch_id"`
	EmployeeCode string  `json:"employee_code"`
	FirstName    string  `json:"first_name"`
	LastName     string  `json:"last_name"`
	Email        string  `json:"email"`
	Password     string  `json:"password"`
	Role         string  `json:"role"`
	Salary       float64 `json:"salary"`
	HireDate     string  `json:"hire_date"`
}

// LoginRequest
type LoginRequest struct {
	EmployeeID string `json:"employee_id"`
	Password   string `json:"password"`
}

// PublicBranch
type PublicBranch struct {
	BranchID   int    `json:"branch_id"`
	BranchCode string `json:"branch_code"`
	BranchName string `json:"branch_name"`
}

// SetupEmployeeRequest
type SetupEmployeeRequest struct {
	BranchID     int     `json:"branch_id"`
	BranchCode   string  `json:"branch_code"`
	BranchName   string  `json:"branch_name"`
	City         string  `json:"city"`
	Address      string  `json:"address"`
	Phone        string  `json:"phone"`
	EmployeeCode string  `json:"employee_code"`
	FirstName    string  `json:"first_name"`
	LastName     string  `json:"last_name"`
	Email        string  `json:"email"`
	Password     string  `json:"password"`
	Role         string  `json:"role"`
	Salary       float64 `json:"salary"`
}

// UpdatePasswordRequest
type UpdatePasswordRequest struct {
	Password string `json:"password"`
}

// DashboardStats
type DashboardStats struct {
	TotalCustomers int     `json:"total_customers"`
	TotalAccounts  int     `json:"total_accounts"`
	TotalDeposits  float64 `json:"total_deposits"`
	TotalLoans     int     `json:"total_loans"`
	TotalBranches  int     `json:"total_branches"`
	TotalEmployees int     `json:"total_employees"`
}
