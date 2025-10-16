package db

import (
	"log"
	"os"

	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
)

var DB *gorm.DB

// Connect mở kết nối SQLite (thuần Go) và bật foreign_keys để đảm bảo ràng buộc.
func Connect() {
	path := os.Getenv("DB_PATH")
	if path == "" {
		path = "finance.db"
	}

	database, err := gorm.Open(sqlite.Open(path), &gorm.Config{})
	if err != nil {
		log.Fatalf("failed to connect database: %v", err)
	}

	// Bật foreign_keys cho SQLite (an toàn khi có quan hệ)
	sqlDB, err := database.DB()
	if err == nil {
		// sqlite thuần go không cần PRAGMA theo session, nhưng gọi vẫn an toàn
		_, _ = sqlDB.Exec("PRAGMA foreign_keys = ON;")
	}

	DB = database
}
