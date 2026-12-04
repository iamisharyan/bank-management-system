package handlers

import (
	"crypto/rand"
	"database/sql"
	"fmt"
	"math/big"
	"net/http"
	"strings"
	"sync"
	"time"

	"bankproject/database"
	"bankproject/models"

	"github.com/labstack/echo/v4"
	"golang.org/x/crypto/bcrypt"
)

type BankHandler struct {
	DB            *sql.DB
	AuthSecret    []byte
	RevokeMu      sync.RWMutex
	RevokedTokens map[string]bool
}

// NewBankHandler
func NewBankHandler(db *sql.DB) *BankHandler {
	return &BankHandler{
		DB:            db,
		AuthSecret:    generateSecret(),
		RevokedTokens: make(map[string]bool),
	}
}

// ListBranches
func (h *BankHandler) ListBranches(c echo.Context) error {
	rows, err := h.DB.Query(`
		SELECT branch_id, branch_code, branch_name, city, address, phone, created_at 
		FROM branches ORDER BY branch_id ASC
	`)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to query branches: " + err.Error()})
	}
	defer rows.Close()

	var branches []models.Branch
	for rows.Next() {
		var b models.Branch
		if err := rows.Scan(&b.BranchID, &b.BranchCode, &b.BranchName, &b.City, &b.Address, &b.Phone, &b.CreatedAt); err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to scan branch: " + err.Error()})
		}
		branches = append(branches, b)
	}

	return c.JSON(http.StatusOK, branches)
}

// CreateBranch
func (h *BankHandler) CreateBranch(c echo.Context) error {
	var req models.CreateBranchRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid request payload: " + err.Error()})
	}

	if req.BranchCode == "" || req.BranchName == "" || req.City == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "branch_code, branch_name, and city are required"})
	}

	query := `INSERT INTO branches (branch_code, branch_name, city, address, phone) VALUES (?, ?, ?, ?, ?)`
	res, err := h.DB.Exec(query, req.BranchCode, req.BranchName, req.City, req.Address, req.Phone)
	if err != nil {
		return c.JSON(http.StatusConflict, map[string]string{"error": "Error creating branch: " + err.Error()})
	}

	id, _ := res.LastInsertId()
	return c.JSON(http.StatusCreated, map[string]interface{}{
		"message":   "Branch created successfully",
		"branch_id": id,
	})
}

// ListCustomers
func (h *BankHandler) ListCustomers(c echo.Context) error {
	rows, err := h.DB.Query(`
		SELECT customer_id, first_name, last_name, email, phone, national_id, address, date_of_birth, created_at 
		FROM customers ORDER BY customer_id DESC
	`)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to query customers: " + err.Error()})
	}
	defer rows.Close()

	var customers []models.Customer
	for rows.Next() {
		var cust models.Customer
		if err := rows.Scan(&cust.CustomerID, &cust.FirstName, &cust.LastName, &cust.Email, &cust.Phone, &cust.NationalID, &cust.Address, &cust.DateOfBirth, &cust.CreatedAt); err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to scan customer: " + err.Error()})
		}
		customers = append(customers, cust)
	}

	return c.JSON(http.StatusOK, customers)
}

// CreateCustomer
func (h *BankHandler) CreateCustomer(c echo.Context) error {
	var req models.CreateCustomerRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid request payload: " + err.Error()})
	}

	if req.FirstName == "" || req.LastName == "" || req.Email == "" || req.Phone == "" || req.NationalID == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "first_name, last_name, email, phone, and national_id are required"})
	}

	query := `
		INSERT INTO customers (first_name, last_name, email, phone, national_id, address, date_of_birth) 
		VALUES (?, ?, ?, ?, ?, ?, ?)
	`
	res, err := h.DB.Exec(query, req.FirstName, req.LastName, req.Email, req.Phone, req.NationalID, req.Address, req.DateOfBirth)
	if err != nil {
		return c.JSON(http.StatusConflict, map[string]string{"error": "Error creating customer: " + err.Error()})
	}

	id, _ := res.LastInsertId()
	return c.JSON(http.StatusCreated, map[string]interface{}{
		"message":     "Customer created successfully",
		"customer_id": id,
	})
}

// GetCustomer
func (h *BankHandler) GetCustomer(c echo.Context) error {
	custID := c.Param("id")

	var cust models.Customer
	err := h.DB.QueryRow(`
		SELECT customer_id, first_name, last_name, email, phone, national_id, address, date_of_birth, created_at 
		FROM customers WHERE customer_id = ?
	`, custID).Scan(&cust.CustomerID, &cust.FirstName, &cust.LastName, &cust.Email, &cust.Phone, &cust.NationalID, &cust.Address, &cust.DateOfBirth, &cust.CreatedAt)

	if err == sql.ErrNoRows {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "Customer not found"})
	} else if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Database error: " + err.Error()})
	}

	accRows, err := h.DB.Query(`
		SELECT a.account_id, a.account_number, a.branch_id, a.account_type, a.balance, a.status, a.created_at, b.branch_name
		FROM accounts a
		JOIN branches b ON a.branch_id = b.branch_id
		WHERE a.customer_id = ?
	`, custID)
	var accounts []models.Account
	if err == nil {
		defer accRows.Close()
		for accRows.Next() {
			var acc models.Account
			acc.CustomerID = cust.CustomerID
			_ = accRows.Scan(&acc.AccountID, &acc.AccountNumber, &acc.BranchID, &acc.AccountType, &acc.Balance, &acc.Status, &acc.CreatedAt, &acc.BranchName)
			accounts = append(accounts, acc)
		}
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"customer": cust,
		"accounts": accounts,
	})
}

// ListAccounts
func (h *BankHandler) ListAccounts(c echo.Context) error {
	rows, err := h.DB.Query(`
		SELECT a.account_id, a.account_number, a.customer_id, a.branch_id, a.account_type, a.balance, a.status, a.created_at,
		       CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
		       b.branch_name
		FROM accounts a
		JOIN customers c ON a.customer_id = c.customer_id
		JOIN branches b ON a.branch_id = b.branch_id
		ORDER BY a.account_id DESC
	`)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to query accounts: " + err.Error()})
	}
	defer rows.Close()

	var accounts []models.Account
	for rows.Next() {
		var a models.Account
		if err := rows.Scan(&a.AccountID, &a.AccountNumber, &a.CustomerID, &a.BranchID, &a.AccountType, &a.Balance, &a.Status, &a.CreatedAt, &a.CustomerName, &a.BranchName); err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to scan account: " + err.Error()})
		}
		accounts = append(accounts, a)
	}

	return c.JSON(http.StatusOK, accounts)
}

// CreateAccount
func (h *BankHandler) CreateAccount(c echo.Context) error {
	var req models.CreateAccountRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid payload: " + err.Error()})
	}

	if req.CustomerID <= 0 || req.BranchID <= 0 {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Valid customer_id and branch_id are required"})
	}

	if req.AccountType == "" {
		req.AccountType = "SAVINGS"
	}
	if req.InitialDeposit < 0 {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Initial deposit cannot be negative"})
	}

	n, _ := rand.Int(rand.Reader, big.NewInt(9000000))
	accNum := fmt.Sprintf("ACC%07d", n.Int64()+1000000)

	tx, err := h.DB.Begin()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to start transaction: " + err.Error()})
	}
	defer tx.Rollback()

	res, err := tx.Exec(`
		INSERT INTO accounts (account_number, customer_id, branch_id, account_type, balance, status) 
		VALUES (?, ?, ?, ?, ?, 'ACTIVE')
	`, accNum, req.CustomerID, req.BranchID, req.AccountType, req.InitialDeposit)
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Failed to create account: " + err.Error()})
	}

	accountID, _ := res.LastInsertId()

	if req.InitialDeposit > 0 {
		_, err = tx.Exec(`
			INSERT INTO transactions (account_id, transaction_type, amount, balance_after, description) 
			VALUES (?, 'DEPOSIT', ?, ?, 'Initial deposit on account opening')
		`, accountID, req.InitialDeposit, req.InitialDeposit)
		if err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to log opening transaction: " + err.Error()})
		}
	}

	if err := tx.Commit(); err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to commit transaction: " + err.Error()})
	}

	return c.JSON(http.StatusCreated, map[string]interface{}{
		"message":        "Account created successfully",
		"account_id":     accountID,
		"account_number": accNum,
		"balance":        req.InitialDeposit,
	})
}

// Deposit
func (h *BankHandler) Deposit(c echo.Context) error {
	var req models.DepositRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid request body"})
	}

	if req.AccountNumber == "" || req.Amount <= 0 {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Valid account_number and amount > 0 are required"})
	}

	tx, err := h.DB.Begin()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Transaction error: " + err.Error()})
	}
	defer tx.Rollback()

	var accID int
	var currentBalance float64
	var status string
	err = tx.QueryRow(`
		SELECT account_id, balance, status FROM accounts WHERE account_number = ? FOR UPDATE
	`, req.AccountNumber).Scan(&accID, &currentBalance, &status)

	if err == sql.ErrNoRows {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "Account not found"})
	} else if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Query error: " + err.Error()})
	}

	if status != "ACTIVE" {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Account is not active (status: " + status + ")"})
	}

	newBalance := currentBalance + req.Amount

	_, err = tx.Exec("UPDATE accounts SET balance = ? WHERE account_id = ?", newBalance, accID)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to update balance: " + err.Error()})
	}

	desc := req.Description
	if desc == "" {
		desc = "Cash / Online Deposit"
	}

	_, err = tx.Exec(`
		INSERT INTO transactions (account_id, transaction_type, amount, balance_after, description) 
		VALUES (?, 'DEPOSIT', ?, ?, ?)
	`, accID, req.Amount, newBalance, desc)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to record transaction: " + err.Error()})
	}

	if err := tx.Commit(); err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Commit failed: " + err.Error()})
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"message":        "Deposit successful",
		"account_number": req.AccountNumber,
		"amount_added":   req.Amount,
		"new_balance":    newBalance,
	})
}

// Withdraw
func (h *BankHandler) Withdraw(c echo.Context) error {
	var req models.WithdrawRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid request body"})
	}

	if req.AccountNumber == "" || req.Amount <= 0 {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Valid account_number and amount > 0 are required"})
	}

	tx, err := h.DB.Begin()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Transaction error: " + err.Error()})
	}
	defer tx.Rollback()

	var accID int
	var currentBalance float64
	var status string
	err = tx.QueryRow(`
		SELECT account_id, balance, status FROM accounts WHERE account_number = ? FOR UPDATE
	`, req.AccountNumber).Scan(&accID, &currentBalance, &status)

	if err == sql.ErrNoRows {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "Account not found"})
	} else if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Query error: " + err.Error()})
	}

	if status != "ACTIVE" {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Account is not active"})
	}

	if currentBalance < req.Amount {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": fmt.Sprintf("Insufficient funds. Available balance: $%.2f", currentBalance)})
	}

	newBalance := currentBalance - req.Amount

	_, err = tx.Exec("UPDATE accounts SET balance = ? WHERE account_id = ?", newBalance, accID)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to update balance: " + err.Error()})
	}

	desc := req.Description
	if desc == "" {
		desc = "Cash / ATM Withdrawal"
	}

	_, err = tx.Exec(`
		INSERT INTO transactions (account_id, transaction_type, amount, balance_after, description) 
		VALUES (?, 'WITHDRAWAL', ?, ?, ?)
	`, accID, req.Amount, newBalance, desc)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to record transaction: " + err.Error()})
	}

	if err := tx.Commit(); err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Commit failed: " + err.Error()})
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"message":          "Withdrawal successful",
		"account_number":   req.AccountNumber,
		"amount_withdrawn": req.Amount,
		"new_balance":      newBalance,
	})
}

// Transfer
func (h *BankHandler) Transfer(c echo.Context) error {
	var req models.TransferRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid request body"})
	}

	if req.FromAccountNumber == "" || req.ToAccountNumber == "" || req.Amount <= 0 {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "from_account_number, to_account_number, and amount > 0 required"})
	}

	if req.FromAccountNumber == req.ToAccountNumber {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Sender and receiver accounts cannot be the same"})
	}

	tx, err := h.DB.Begin()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Transaction error: " + err.Error()})
	}
	defer tx.Rollback()

	var fromAccID int
	var fromBalance float64
	var fromStatus string
	err = tx.QueryRow(`
		SELECT account_id, balance, status FROM accounts WHERE account_number = ? FOR UPDATE
	`, req.FromAccountNumber).Scan(&fromAccID, &fromBalance, &fromStatus)

	if err == sql.ErrNoRows {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "Sender account not found"})
	} else if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Database error: " + err.Error()})
	}

	if fromStatus != "ACTIVE" {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Sender account is not active"})
	}

	if fromBalance < req.Amount {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": fmt.Sprintf("Insufficient funds. Sender balance: $%.2f", fromBalance)})
	}

	var toAccID int
	var toBalance float64
	var toStatus string
	err = tx.QueryRow(`
		SELECT account_id, balance, status FROM accounts WHERE account_number = ? FOR UPDATE
	`, req.ToAccountNumber).Scan(&toAccID, &toBalance, &toStatus)

	if err == sql.ErrNoRows {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "Receiver account not found"})
	} else if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Database error: " + err.Error()})
	}

	if toStatus != "ACTIVE" {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Receiver account is not active"})
	}

	newFromBalance := fromBalance - req.Amount
	newToBalance := toBalance + req.Amount

	_, err = tx.Exec("UPDATE accounts SET balance = ? WHERE account_id = ?", newFromBalance, fromAccID)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to deduct from sender: " + err.Error()})
	}

	_, err = tx.Exec("UPDATE accounts SET balance = ? WHERE account_id = ?", newToBalance, toAccID)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to credit receiver: " + err.Error()})
	}

	note := req.Description
	if note == "" {
		note = "Fund Transfer"
	}

	_, err = tx.Exec(`
		INSERT INTO transactions (account_id, transaction_type, amount, balance_after, description) 
		VALUES (?, 'TRANSFER_OUT', ?, ?, ?)
	`, fromAccID, req.Amount, newFromBalance, fmt.Sprintf("%s to %s", note, req.ToAccountNumber))
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to log sender transaction: " + err.Error()})
	}

	_, err = tx.Exec(`
		INSERT INTO transactions (account_id, transaction_type, amount, balance_after, description) 
		VALUES (?, 'TRANSFER_IN', ?, ?, ?)
	`, toAccID, req.Amount, newToBalance, fmt.Sprintf("%s from %s", note, req.FromAccountNumber))
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to log receiver transaction: " + err.Error()})
	}

	if err := tx.Commit(); err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Commit failed: " + err.Error()})
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"message":             "Transfer completed successfully",
		"from_account":        req.FromAccountNumber,
		"to_account":          req.ToAccountNumber,
		"amount_transferred":  req.Amount,
		"sender_new_balance":  newFromBalance,
	})
}

// ListTransactions
func (h *BankHandler) ListTransactions(c echo.Context) error {
	accNum := c.QueryParam("account_number")

	var rows *sql.Rows
	var err error

	if accNum != "" {
		rows, err = h.DB.Query(`
			SELECT t.transaction_id, t.account_id, a.account_number, t.transaction_type, t.amount, t.balance_after, t.description, t.transaction_date 
			FROM transactions t
			JOIN accounts a ON t.account_id = a.account_id
			WHERE a.account_number = ?
			ORDER BY t.transaction_id DESC
		`, accNum)
	} else {
		rows, err = h.DB.Query(`
			SELECT t.transaction_id, t.account_id, a.account_number, t.transaction_type, t.amount, t.balance_after, t.description, t.transaction_date 
			FROM transactions t
			JOIN accounts a ON t.account_id = a.account_id
			ORDER BY t.transaction_id DESC LIMIT 50
		`)
	}

	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to fetch transactions: " + err.Error()})
	}
	defer rows.Close()

	var txns []models.Transaction
	for rows.Next() {
		var t models.Transaction
		var desc sql.NullString
		if err := rows.Scan(&t.TransactionID, &t.AccountID, &t.AccountNumber, &t.TransactionType, &t.Amount, &t.BalanceAfter, &desc, &t.TransactionDate); err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Scan error: " + err.Error()})
		}
		if desc.Valid {
			t.Description = desc.String
		}
		txns = append(txns, t)
	}

	return c.JSON(http.StatusOK, txns)
}

// ListLoans
func (h *BankHandler) ListLoans(c echo.Context) error {
	rows, err := h.DB.Query(`
		SELECT l.loan_id, l.customer_id, l.branch_id, l.loan_type, l.amount, l.interest_rate, l.duration_months, l.status, l.application_date,
		       CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
		       b.branch_name
		FROM loans l
		JOIN customers c ON l.customer_id = c.customer_id
		JOIN branches b ON l.branch_id = b.branch_id
		ORDER BY l.loan_id DESC
	`)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to query loans: " + err.Error()})
	}
	defer rows.Close()

	var loans []models.Loan
	for rows.Next() {
		var l models.Loan
		if err := rows.Scan(&l.LoanID, &l.CustomerID, &l.BranchID, &l.LoanType, &l.Amount, &l.InterestRate, &l.DurationMonths, &l.Status, &l.ApplicationDate, &l.CustomerName, &l.BranchName); err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Scan error: " + err.Error()})
		}
		loans = append(loans, l)
	}

	return c.JSON(http.StatusOK, loans)
}

// ApplyLoan
func (h *BankHandler) ApplyLoan(c echo.Context) error {
	var req models.LoanApplicationRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid payload"})
	}

	if req.CustomerID <= 0 || req.BranchID <= 0 || req.Amount <= 0 || req.DurationMonths <= 0 {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "All loan application fields are required with valid values"})
	}

	if req.InterestRate <= 0 {
		req.InterestRate = 7.50
	}

	res, err := h.DB.Exec(`
		INSERT INTO loans (customer_id, branch_id, loan_type, amount, interest_rate, duration_months, status) 
		VALUES (?, ?, ?, ?, ?, ?, 'PENDING')
	`, req.CustomerID, req.BranchID, req.LoanType, req.Amount, req.InterestRate, req.DurationMonths)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to apply loan: " + err.Error()})
	}

	loanID, _ := res.LastInsertId()
	return c.JSON(http.StatusCreated, map[string]interface{}{
		"message": "Loan application submitted successfully",
		"loan_id": loanID,
		"status":  "PENDING",
	})
}

// UpdateLoanStatus
func (h *BankHandler) UpdateLoanStatus(c echo.Context) error {
	loanID := c.Param("id")

	var req models.UpdateLoanStatusRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid body"})
	}

	res, err := h.DB.Exec("UPDATE loans SET status = ? WHERE loan_id = ?", req.Status, loanID)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to update loan status: " + err.Error()})
	}
	rowsAffected, _ := res.RowsAffected()
	if rowsAffected == 0 {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "Loan record not found"})
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"message": "Loan status updated to " + req.Status,
	})
}

// ListCards
func (h *BankHandler) ListCards(c echo.Context) error {
	rows, err := h.DB.Query(`
		SELECT c.card_id, c.account_id, a.account_number, c.card_number, c.card_type, c.expiry_date, c.cvv, c.daily_limit, c.status, c.issued_at
		FROM cards c
		JOIN accounts a ON c.account_id = a.account_id
		ORDER BY c.card_id DESC
	`)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to query cards: " + err.Error()})
	}
	defer rows.Close()

	var cards []models.Card
	for rows.Next() {
		var cd models.Card
		if err := rows.Scan(&cd.CardID, &cd.AccountID, &cd.AccountNumber, &cd.CardNumber, &cd.CardType, &cd.ExpiryDate, &cd.CVV, &cd.DailyLimit, &cd.Status, &cd.IssuedAt); err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Scan error: " + err.Error()})
		}
		cards = append(cards, cd)
	}

	return c.JSON(http.StatusOK, cards)
}

// IssueCard
func (h *BankHandler) IssueCard(c echo.Context) error {
	var req models.IssueCardRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid payload"})
	}

	var accID int
	err := h.DB.QueryRow("SELECT account_id FROM accounts WHERE account_number = ?", req.AccountNumber).Scan(&accID)
	if err == sql.ErrNoRows {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "Account number not found"})
	} else if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Database error: " + err.Error()})
	}

	if req.CardType == "" {
		req.CardType = "DEBIT"
	}
	if req.DailyLimit <= 0 {
		req.DailyLimit = 50000.00
	}

	prefix := "4532"
	if req.CardType == "CREDIT" {
		prefix = "5412"
	}
	n1, _ := rand.Int(rand.Reader, big.NewInt(900000))
	n2, _ := rand.Int(rand.Reader, big.NewInt(900000))
	cardNum := fmt.Sprintf("%s%06d%06d", prefix, n1.Int64()+100000, n2.Int64()+100000)

	cvvInt, _ := rand.Int(rand.Reader, big.NewInt(900))
	cvv := fmt.Sprintf("%03d", cvvInt.Int64()+100)

	expiry := time.Now().AddDate(4, 0, 0).Format("2006-01-02")

	res, err := h.DB.Exec(`
		INSERT INTO cards (account_id, card_number, card_type, expiry_date, cvv, daily_limit, status) 
		VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')
	`, accID, cardNum, req.CardType, expiry, cvv, req.DailyLimit)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to issue card: " + err.Error()})
	}

	cardID, _ := res.LastInsertId()
	return c.JSON(http.StatusCreated, map[string]interface{}{
		"message":     "Card issued successfully",
		"card_id":     cardID,
		"card_number": cardNum,
		"card_type":   req.CardType,
		"expiry_date": expiry,
		"cvv":         cvv,
	})
}

// ListEmployees
func (h *BankHandler) ListEmployees(c echo.Context) error {
	rows, err := h.DB.Query(`
		SELECT e.employee_id, e.employee_code, e.branch_id, b.branch_name, e.first_name, e.last_name, e.email, e.role, e.salary, e.hire_date, e.created_at
		FROM employees e
		JOIN branches b ON e.branch_id = b.branch_id
		ORDER BY e.employee_id ASC
	`)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to query employees: " + err.Error()})
	}
	defer rows.Close()

	var employees []models.Employee
	for rows.Next() {
		var e models.Employee
		if err := rows.Scan(&e.EmployeeID, &e.EmployeeCode, &e.BranchID, &e.BranchName, &e.FirstName, &e.LastName, &e.Email, &e.Role, &e.Salary, &e.HireDate, &e.CreatedAt); err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Scan error: " + err.Error()})
		}
		employees = append(employees, e)
	}

	return c.JSON(http.StatusOK, employees)
}

// CreateEmployee
func (h *BankHandler) CreateEmployee(c echo.Context) error {
	var req models.CreateEmployeeRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid payload"})
	}

	if req.BranchID <= 0 || req.FirstName == "" || req.LastName == "" || req.Email == "" || req.Role == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "branch_id, first_name, last_name, email, and role are required"})
	}
	if len(req.Password) < 4 {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Password must be at least 4 characters"})
	}

	empCode := strings.ToUpper(strings.TrimSpace(req.EmployeeCode))
	if empCode == "" {
		var nextID int
		_ = h.DB.QueryRow("SELECT COALESCE(MAX(employee_id), 0) + 1 FROM employees").Scan(&nextID)
		empCode = fmt.Sprintf("EMP%03d", nextID)
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to secure password"})
	}

	if req.HireDate == "" {
		req.HireDate = time.Now().Format("2006-01-02")
	}

	res, err := h.DB.Exec(`
		INSERT INTO employees (employee_code, branch_id, first_name, last_name, email, password_hash, role, salary, hire_date) 
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, empCode, req.BranchID, req.FirstName, req.LastName, req.Email, string(hash), req.Role, req.Salary, req.HireDate)
	if err != nil {
		return c.JSON(http.StatusConflict, map[string]string{"error": "Failed to add employee: " + err.Error()})
	}

	id, _ := res.LastInsertId()
	return c.JSON(http.StatusCreated, map[string]interface{}{
		"message":       "Employee added successfully",
		"employee_id":   id,
		"employee_code": empCode,
	})
}

// DashboardStats
func (h *BankHandler) DashboardStats(c echo.Context) error {
	var stats models.DashboardStats

	_ = h.DB.QueryRow("SELECT COUNT(*) FROM customers").Scan(&stats.TotalCustomers)
	_ = h.DB.QueryRow("SELECT COUNT(*) FROM accounts").Scan(&stats.TotalAccounts)
	_ = h.DB.QueryRow("SELECT COALESCE(SUM(balance), 0) FROM accounts").Scan(&stats.TotalDeposits)
	_ = h.DB.QueryRow("SELECT COUNT(*) FROM loans").Scan(&stats.TotalLoans)
	_ = h.DB.QueryRow("SELECT COUNT(*) FROM branches").Scan(&stats.TotalBranches)
	_ = h.DB.QueryRow("SELECT COUNT(*) FROM employees").Scan(&stats.TotalEmployees)

	return c.JSON(http.StatusOK, stats)
}

// ResetDatabase
func (h *BankHandler) ResetDatabase(c echo.Context) error {
	if err := database.ResetSchema(h.DB); err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to reset database: " + err.Error()})
	}
	return c.JSON(http.StatusOK, map[string]string{"message": "Database tables have been reset cleanly with zero records!"})
}
