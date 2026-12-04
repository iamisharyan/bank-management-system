package handlers

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"bankproject/models"

	"github.com/labstack/echo/v4"
	"golang.org/x/crypto/bcrypt"
)

type tokenPayload struct {
	EmployeeID   int    `json:"employee_id"`
	EmployeeCode string `json:"employee_code"`
	Role         string `json:"role"`
	Exp          int64  `json:"exp"`
}

// GenerateSecret
func generateSecret() []byte {
	if envSecret := os.Getenv("AUTH_SECRET"); envSecret != "" {
		return []byte(envSecret)
	}
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return []byte("demobank-fallback-session-secret-key")
	}
	return b
}

// SignToken
func (h *BankHandler) signToken(emp models.Employee) (string, error) {
	payload := tokenPayload{
		EmployeeID:   emp.EmployeeID,
		EmployeeCode: emp.EmployeeCode,
		Role:         emp.Role,
		Exp:          time.Now().Add(12 * time.Hour).Unix(),
	}
	raw, err := json.Marshal(payload)
	if err != nil {
		return "", err
	}
	encoded := base64.RawURLEncoding.EncodeToString(raw)
	mac := hmac.New(sha256.New, h.AuthSecret)
	mac.Write([]byte(encoded))
	sig := base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
	return encoded + "." + sig, nil
}

// VerifyToken
func (h *BankHandler) verifyToken(token string) (*tokenPayload, error) {
	h.RevokeMu.RLock()
	revoked := h.RevokedTokens[token]
	h.RevokeMu.RUnlock()
	if revoked {
		return nil, fmt.Errorf("session revoked")
	}

	parts := strings.Split(token, ".")
	if len(parts) != 2 {
		return nil, fmt.Errorf("invalid token format")
	}

	mac := hmac.New(sha256.New, h.AuthSecret)
	mac.Write([]byte(parts[0]))
	expectedSig := mac.Sum(nil)
	actualSig, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil || !hmac.Equal(expectedSig, actualSig) {
		return nil, fmt.Errorf("invalid token signature")
	}

	raw, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return nil, fmt.Errorf("invalid token encoding")
	}

	var payload tokenPayload
	if err := json.Unmarshal(raw, &payload); err != nil {
		return nil, fmt.Errorf("invalid token payload")
	}

	if time.Now().Unix() > payload.Exp {
		return nil, fmt.Errorf("session expired")
	}

	return &payload, nil
}

// FindEmployee
func (h *BankHandler) findEmployeeByIdentifier(identifier string) (models.Employee, error) {
	var e models.Employee
	trimmed := strings.TrimSpace(identifier)
	upperCode := strings.ToUpper(trimmed)

	numID, numErr := strconv.Atoi(trimmed)
	query := `
		SELECT e.employee_id, e.employee_code, e.branch_id, b.branch_name, e.first_name, e.last_name,
		       e.email, e.password_hash, e.role, e.salary, e.hire_date, e.created_at
		FROM employees e
		JOIN branches b ON e.branch_id = b.branch_id
		WHERE UPPER(e.employee_code) = ?
	`
	args := []interface{}{upperCode}
	if numErr == nil {
		query += " OR e.employee_id = ?"
		args = append(args, numID)
	}
	query += " LIMIT 1"

	err := h.DB.QueryRow(query, args...).Scan(
		&e.EmployeeID, &e.EmployeeCode, &e.BranchID, &e.BranchName, &e.FirstName, &e.LastName,
		&e.Email, &e.PasswordHash, &e.Role, &e.Salary, &e.HireDate, &e.CreatedAt,
	)
	return e, err
}

// AuthStatus
func (h *BankHandler) AuthStatus(c echo.Context) error {
	var empCount int
	var branchCount int
	var pwCount int

	_ = h.DB.QueryRow("SELECT COUNT(*) FROM employees").Scan(&empCount)
	_ = h.DB.QueryRow("SELECT COUNT(*) FROM branches").Scan(&branchCount)
	_ = h.DB.QueryRow("SELECT COUNT(*) FROM employees WHERE password_hash != ''").Scan(&pwCount)

	branches := []models.PublicBranch{}
	rows, err := h.DB.Query("SELECT branch_id, branch_code, branch_name FROM branches ORDER BY branch_id ASC")
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var b models.PublicBranch
			if scanErr := rows.Scan(&b.BranchID, &b.BranchCode, &b.BranchName); scanErr == nil {
				branches = append(branches, b)
			}
		}
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"needs_setup":         empCount == 0,
		"employee_count":      empCount,
		"branch_count":        branchCount,
		"needs_password_init": empCount > 0 && pwCount == 0,
		"branches":            branches,
	})
}

// CreateSelfEmployee
func (h *BankHandler) createSelfEmployee(c echo.Context, req models.SetupEmployeeRequest, defaultRole string) error {
	if strings.TrimSpace(req.FirstName) == "" || strings.TrimSpace(req.LastName) == "" || strings.TrimSpace(req.Email) == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "First name, last name, and email are required"})
	}
	if len(req.Password) < 4 {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Password must be at least 4 characters"})
	}

	role := strings.ToUpper(strings.TrimSpace(req.Role))
	switch role {
	case "MANAGER", "TELLER", "LOAN_OFFICER", "AUDITOR":
	case "":
		role = defaultRole
	default:
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Role must be MANAGER, TELLER, LOAN_OFFICER, or AUDITOR"})
	}

	tx, err := h.DB.Begin()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Database transaction error"})
	}
	defer tx.Rollback()

	var branchID int
	if req.BranchID > 0 {
		err = tx.QueryRow("SELECT branch_id FROM branches WHERE branch_id = ?", req.BranchID).Scan(&branchID)
		if err == sql.ErrNoRows {
			return c.JSON(http.StatusBadRequest, map[string]string{"error": "Selected branch not found"})
		} else if err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to verify branch"})
		}
	} else {
		err = tx.QueryRow("SELECT branch_id FROM branches ORDER BY branch_id ASC LIMIT 1").Scan(&branchID)
		if err == sql.ErrNoRows {
			bCode := strings.ToUpper(strings.TrimSpace(req.BranchCode))
			if bCode == "" {
				bCode = "BR001"
			}
			bName := strings.TrimSpace(req.BranchName)
			if bName == "" {
				bName = "Main HQ Branch"
			}
			bCity := strings.TrimSpace(req.City)
			if bCity == "" {
				bCity = "New York"
			}
			bAddr := strings.TrimSpace(req.Address)
			if bAddr == "" {
				bAddr = "100 Financial Plaza"
			}
			bPhone := strings.TrimSpace(req.Phone)
			if bPhone == "" {
				bPhone = "555-0100"
			}

			res, execErr := tx.Exec(`
				INSERT INTO branches (branch_code, branch_name, city, address, phone)
				VALUES (?, ?, ?, ?, ?)
			`, bCode, bName, bCity, bAddr, bPhone)
			if execErr != nil {
				return c.JSON(http.StatusConflict, map[string]string{"error": "Failed to create initial branch: " + execErr.Error()})
			}
			id64, _ := res.LastInsertId()
			branchID = int(id64)
		} else if err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to inspect branches"})
		}
	}

	empCode := strings.ToUpper(strings.TrimSpace(req.EmployeeCode))
	if empCode == "" {
		var nextID int
		_ = tx.QueryRow("SELECT COALESCE(MAX(employee_id), 0) + 1 FROM employees").Scan(&nextID)
		empCode = fmt.Sprintf("EMP%03d", nextID)
	}
	salary := req.Salary
	if salary <= 0 {
		salary = 65000
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to secure password"})
	}

	res, err := tx.Exec(`
		INSERT INTO employees (employee_code, branch_id, first_name, last_name, email, password_hash, role, salary, hire_date)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, empCode, branchID, strings.TrimSpace(req.FirstName), strings.TrimSpace(req.LastName),
		strings.TrimSpace(req.Email), string(hash), role, salary, time.Now().Format("2006-01-02"))
	if err != nil {
		return c.JSON(http.StatusConflict, map[string]string{"error": "Employee ID or email already exists"})
	}

	if err := tx.Commit(); err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to save employee record"})
	}

	empID, _ := res.LastInsertId()
	emp, err := h.findEmployeeByIdentifier(strconv.FormatInt(empID, 10))
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Employee registered but failed to load profile"})
	}

	token, err := h.signToken(emp)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to generate session token"})
	}

	return c.JSON(http.StatusCreated, map[string]interface{}{
		"message":  "Employee registered",
		"token":    token,
		"employee": emp,
	})
}

// SetupAdmin
func (h *BankHandler) SetupAdmin(c echo.Context) error {
	var empCount int
	_ = h.DB.QueryRow("SELECT COUNT(*) FROM employees").Scan(&empCount)
	if empCount > 0 {
		return c.JSON(http.StatusForbidden, map[string]string{"error": "Initial employee already exists. Please sign in or register."})
	}

	var req models.SetupEmployeeRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid setup payload"})
	}
	return h.createSelfEmployee(c, req, "MANAGER")
}

// RegisterEmployee
func (h *BankHandler) RegisterEmployee(c echo.Context) error {
	var empCount int
	_ = h.DB.QueryRow("SELECT COUNT(*) FROM employees").Scan(&empCount)

	var req models.SetupEmployeeRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid registration payload"})
	}

	defaultRole := "TELLER"
	if empCount == 0 {
		defaultRole = "MANAGER"
	}
	return h.createSelfEmployee(c, req, defaultRole)
}

// Login
func (h *BankHandler) Login(c echo.Context) error {
	var req models.LoginRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid login payload"})
	}

	if strings.TrimSpace(req.EmployeeID) == "" || req.Password == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Employee ID and password are required"})
	}

	emp, err := h.findEmployeeByIdentifier(req.EmployeeID)
	if err == sql.ErrNoRows {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": "Invalid Employee ID or password"})
	} else if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Authentication lookup failed"})
	}

	if emp.PasswordHash == "" {
		return c.JSON(http.StatusForbidden, map[string]string{
			"error": "No password is set for this Employee ID yet. Set an initial password first.",
			"code":  "PASSWORD_NOT_SET",
		})
	}

	if err := bcrypt.CompareHashAndPassword([]byte(emp.PasswordHash), []byte(req.Password)); err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": "Invalid Employee ID or password"})
	}

	token, err := h.signToken(emp)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to issue session token"})
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"message":  "Signed in successfully",
		"token":    token,
		"employee": emp,
	})
}

// InitPassword
func (h *BankHandler) InitPassword(c echo.Context) error {
	var req models.LoginRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Invalid payload"})
	}

	if strings.TrimSpace(req.EmployeeID) == "" || len(req.Password) < 4 {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Valid Employee ID and password (min 4 chars) are required"})
	}

	emp, err := h.findEmployeeByIdentifier(req.EmployeeID)
	if err == sql.ErrNoRows {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "Employee ID not found"})
	} else if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Database lookup error"})
	}

	if emp.PasswordHash != "" {
		return c.JSON(http.StatusForbidden, map[string]string{"error": "Password is already configured. Please sign in normally."})
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to secure password"})
	}

	if _, err := h.DB.Exec("UPDATE employees SET password_hash = ? WHERE employee_id = ?", string(hash), emp.EmployeeID); err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to update password"})
	}

	emp.PasswordHash = string(hash)
	token, err := h.signToken(emp)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to issue session token"})
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"message":  "Password initialized",
		"token":    token,
		"employee": emp,
	})
}

// UpdatePassword
func (h *BankHandler) UpdatePassword(c echo.Context) error {
	targetID := c.Param("id")
	var req models.UpdatePasswordRequest
	if err := c.Bind(&req); err != nil || len(req.Password) < 4 {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "Password must be at least 4 characters"})
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to secure password"})
	}

	res, err := h.DB.Exec("UPDATE employees SET password_hash = ? WHERE employee_id = ?", string(hash), targetID)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "Failed to update password"})
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "Employee not found"})
	}

	return c.JSON(http.StatusOK, map[string]string{"message": "Employee password updated"})
}

// Me
func (h *BankHandler) Me(c echo.Context) error {
	empID, ok := c.Get("employee_id").(int)
	if !ok {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": "Unauthorized"})
	}

	emp, err := h.findEmployeeByIdentifier(strconv.Itoa(empID))
	if err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": "Employee session no longer valid"})
	}

	return c.JSON(http.StatusOK, emp)
}

// Logout
func (h *BankHandler) Logout(c echo.Context) error {
	authHeader := c.Request().Header.Get("Authorization")
	if strings.HasPrefix(authHeader, "Bearer ") {
		token := strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
		h.RevokeMu.Lock()
		h.RevokedTokens[token] = true
		h.RevokeMu.Unlock()
	}
	return c.JSON(http.StatusOK, map[string]string{"message": "Signed out"})
}

// RequireAuth
func (h *BankHandler) RequireAuth(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c echo.Context) error {
		authHeader := c.Request().Header.Get("Authorization")
		if !strings.HasPrefix(authHeader, "Bearer ") {
			return c.JSON(http.StatusUnauthorized, map[string]string{"error": "Authentication required. Please sign in."})
		}

		token := strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
		payload, err := h.verifyToken(token)
		if err != nil {
			return c.JSON(http.StatusUnauthorized, map[string]string{"error": "Session expired or invalid. Please sign in again."})
		}

		var exists int
		if err := h.DB.QueryRow("SELECT COUNT(*) FROM employees WHERE employee_id = ?", payload.EmployeeID).Scan(&exists); err != nil || exists == 0 {
			return c.JSON(http.StatusUnauthorized, map[string]string{"error": "Employee account not found"})
		}

		c.Set("employee_id", payload.EmployeeID)
		c.Set("employee_code", payload.EmployeeCode)
		c.Set("employee_role", payload.Role)
		return next(c)
	}
}
