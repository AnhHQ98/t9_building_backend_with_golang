package main

import (
	"log"

	"assignment/server/controllers"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	r := gin.New()
	r.Use(gin.Logger())
	r.Use(gin.Recovery())

	// Cho phép frontend (Vite) truy cập API
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:5173"},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: false, // Dùng Bearer token hoặc test tự do => false
	}))

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"ok": true})
	})

	// ====== Auth (tạm bỏ yêu cầu đăng nhập để test UI) ======
	r.POST("/register", controllers.Register)
	r.POST("/login", controllers.Login)
	r.GET("/me", controllers.Me)
	r.POST("/logout", controllers.Logout)

	// ====== Transactions (mở toàn bộ để test giao diện) ======
	r.GET("/transactions", controllers.ListTransactions)
	r.POST("/transactions", controllers.CreateTransaction)
	r.PUT("/transactions/:id", controllers.UpdateTransaction)      // <- added
	r.DELETE("/transactions/:id", controllers.DeleteTransaction)

	// Alias /api/*
	r.GET("/api/transactions", controllers.ListTransactions)
	r.POST("/api/transactions", controllers.CreateTransaction)
	r.PUT("/api/transactions/:id", controllers.UpdateTransaction)  // <- added
	r.DELETE("/api/transactions/:id", controllers.DeleteTransaction)

	log.Println("✅ Server running at http://localhost:8080")
	if err := r.Run(":8080"); err != nil {
		log.Fatal(err)
	}
}
