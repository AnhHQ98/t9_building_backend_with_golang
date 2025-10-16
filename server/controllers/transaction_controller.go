package controllers

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

// Fake struct cho giao dịch để test UI
type FakeTransaction struct {
	ID        int     `json:"id"`
	Title     string  `json:"title"`
	Amount    float64 `json:"amount"`
	CreatedAt string  `json:"created_at"`
}

// POST /transactions
func CreateTransaction(c *gin.Context) {
	var tx FakeTransaction
	if err := c.ShouldBindJSON(&tx); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid input"})
		return
	}
	// Fake: tự gán ID
	tx.ID = 999
	c.JSON(http.StatusOK, gin.H{
		"message": "created (fake)",
		"data":    tx,
	})
}

// GET /transactions
func ListTransactions(c *gin.Context) {
	dummy := []FakeTransaction{
		{ID: 1, Title: "Mua cà phê", Amount: -45000, CreatedAt: "2025-10-16"},
		{ID: 2, Title: "Nhận lương", Amount: 12000000, CreatedAt: "2025-10-10"},
		{ID: 3, Title: "Thanh toán tiền điện", Amount: -750000, CreatedAt: "2025-10-05"},
	}
	c.JSON(http.StatusOK, dummy)
}

// PUT /transactions/:id
func UpdateTransaction(c *gin.Context) {
	// Fake: chỉ echo lại dữ liệu vừa gửi
	idStr := c.Param("id")
	id, _ := strconv.Atoi(idStr)

	var body FakeTransaction
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid input"})
		return
	}
	body.ID = id

	c.JSON(http.StatusOK, gin.H{
		"message": "updated (fake)",
		"data":    body,
	})
}

// DELETE /transactions/:id
func DeleteTransaction(c *gin.Context) {
	id := c.Param("id")
	c.JSON(http.StatusOK, gin.H{
		"message": "deleted (fake)",
		"id":      id,
	})
}
