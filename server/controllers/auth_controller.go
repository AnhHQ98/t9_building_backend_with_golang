// server/controllers/auth_controller.go
package controllers

import (
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
)

/* ===========================
   Model & storage (user.json)
   =========================== */

type User struct {
	ID         int    `json:"id"`
	Name       string `json:"name"`
	Email      string `json:"email"`
	Password   string `json:"password"`   // bcrypt hash ($2a$...)
	Provider   string `json:"provider"`   // "local" | "google"...
	ProviderID string `json:"providerId"` // nếu social login
}

var usersFile = resolveUsersFile()

func resolveUsersFile() string {
	// Ưu tiên biến môi trường (có thể trỏ đường dẫn tuyệt đối)
	if v := os.Getenv("USERS_FILE"); v != "" {
		abs, _ := filepath.Abs(v)
		log.Printf("[AUTH] USERS_FILE=%s", abs)
		return abs
	}
	// Mặc định: server/db/user.json (ổn định dù run ở thư mục nào)
	wd, _ := os.Getwd()
	abs := filepath.Join(wd, "server", "db", "user.json")
	log.Printf("[AUTH] USERS_FILE default=%s", abs)
	return abs
}

func loadUsers() ([]User, error) {
	b, err := os.ReadFile(usersFile)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return []User{}, nil
		}
		return nil, err
	}
	var u []User
	if len(b) == 0 {
		return []User{}, nil
	}
	if err := json.Unmarshal(b, &u); err != nil {
		return nil, err
	}
	return u, nil
}

func saveUsers(u []User) error {
	_ = os.MkdirAll(filepath.Dir(usersFile), 0755)
	b, _ := json.MarshalIndent(u, "", "  ")
	return os.WriteFile(usersFile, b, 0644)
}

func nextID(u []User) int {
	max := 0
	for _, x := range u {
		if x.ID > max {
			max = x.ID
		}
	}
	return max + 1
}

/* =========
   JWT utils
   ========= */

func jwtSecret() []byte {
	sec := os.Getenv("JWT_SECRET")
	if sec == "" {
		sec = "dev-secret-change-me"
	}
	return []byte(sec)
}

func makeJWT(uid int) (string, error) {
	claims := jwt.MapClaims{
		"uid": uid,
		"exp": time.Now().Add(7 * 24 * time.Hour).Unix(),
		"iat": time.Now().Unix(),
	}
	tok := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return tok.SignedString(jwtSecret())
}

func parseJWT(tokenStr string) (int, error) {
	tok, err := jwt.Parse(tokenStr, func(t *jwt.Token) (interface{}, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method")
		}
		return jwtSecret(), nil
	})
	if err != nil || !tok.Valid {
		return 0, fmt.Errorf("invalid token: %w", err)
	}
	claims, ok := tok.Claims.(jwt.MapClaims)
	if !ok {
		return 0, fmt.Errorf("bad claims")
	}
	f, ok := claims["uid"].(float64)
	if !ok {
		return 0, fmt.Errorf("missing uid")
	}
	return int(f), nil
}

/* =============
   Auth handlers
   ============= */

type registerReq struct {
	Name     string `json:"name"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

// POST /register
func Register(c *gin.Context) {
	var b registerReq
	if err := c.ShouldBindJSON(&b); err != nil {
		c.JSON(400, gin.H{"error": "bad payload"})
		return
	}
	email := strings.ToLower(strings.TrimSpace(b.Email))
	if email == "" || b.Password == "" {
		c.JSON(400, gin.H{"error": "email/password required"})
		return
	}

	users, err := loadUsers()
	if err != nil {
		c.JSON(500, gin.H{"error": "cannot read users"})
		return
	}
	for _, u := range users {
		if strings.EqualFold(u.Email, email) {
			c.JSON(400, gin.H{"error": "email already used"})
			return
		}
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(b.Password), 10)
	if err != nil {
		c.JSON(500, gin.H{"error": "hash error"})
		return
	}

	u := User{
		ID:       nextID(users),
		Name:     b.Name,
		Email:    email,
		Password: string(hash),
		Provider: "local",
	}
	users = append(users, u)
	if err := saveUsers(users); err != nil {
		c.JSON(500, gin.H{"error": "save user failed"})
		return
	}

	token, _ := makeJWT(u.ID)
	c.JSON(200, gin.H{"token": token})
}

type loginReq struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// POST /login
func Login(c *gin.Context) {
	var b loginReq
	if err := c.ShouldBindJSON(&b); err != nil {
		c.JSON(400, gin.H{"error": "bad payload"})
		return
	}
	email := strings.ToLower(strings.TrimSpace(b.Email))
	users, err := loadUsers()
	if err != nil {
		c.JSON(500, gin.H{"error": "cannot read users"})
		return
	}

	var found *User
	for i := range users {
		if strings.EqualFold(users[i].Email, email) {
			found = &users[i]
			break
		}
	}
	if found == nil {
		c.JSON(401, gin.H{"error": "invalid credentials"})
		return
	}

	// ⚠️ Đúng chiều: hash trong DB vs mật khẩu người dùng nhập
	if err := bcrypt.CompareHashAndPassword([]byte(found.Password), []byte(b.Password)); err != nil {
		log.Printf("[LOGIN] bcrypt compare failed: %v", err)
		c.JSON(401, gin.H{"error": "invalid credentials"})
		return
	}

	token, _ := makeJWT(found.ID)
	c.JSON(200, gin.H{"token": token})
}

// GET /me  (đọc Bearer token trực tiếp)
func Me(c *gin.Context) {
	h := c.GetHeader("Authorization")
	if !strings.HasPrefix(h, "Bearer ") {
		c.JSON(401, gin.H{"error": "no token"})
		return
	}
	uid, err := parseJWT(strings.TrimPrefix(h, "Bearer "))
	if err != nil {
		c.JSON(401, gin.H{"error": "invalid token"})
		return
	}

	users, err := loadUsers()
	if err != nil {
		c.JSON(500, gin.H{"error": "cannot read users"})
		return
	}
	for _, u := range users {
		if u.ID == uid {
			c.JSON(200, gin.H{
				"id":    u.ID,
				"email": u.Email,
				"name":  u.Name,
			})
			return
		}
	}
	c.JSON(401, gin.H{"error": "unauthorized"})
}

// POST /logout (stateless JWT: server chỉ trả OK)
func Logout(c *gin.Context) {
	c.JSON(200, gin.H{"ok": true})
}
