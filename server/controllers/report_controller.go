package controllers

import (
	"assignment/server/db"
	"assignment/server/middleware"
	"assignment/server/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

func GetReport(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var incomeSum, expenseSum float64
	db.DB.Model(&models.Transaction{}).
		Where("user_id = ? AND type = ?", userID, "income").
		Select("COALESCE(SUM(amount),0)").Scan(&incomeSum)
	db.DB.Model(&models.Transaction{}).
		Where("user_id = ? AND type = ?", userID, "expense").
		Select("COALESCE(SUM(amount),0)").Scan(&expenseSum)

	c.JSON(http.StatusOK, gin.H{
		"income":  incomeSum,
		"expense": expenseSum,
	})
}
