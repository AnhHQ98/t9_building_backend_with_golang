package models

import "time"

type Transaction struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	UserID      uint      `gorm:"index" json:"user_id"`
	Amount      float64   `json:"amount"`
	Type        string    `gorm:"size:10;check:type IN ('income','expense')" json:"type"` // "income" | "expense"
	Description string    `gorm:"size:255" json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`

	// Tuỳ chọn: ràng buộc quan hệ (ẩn khi JSON để tránh vòng lặp)
	// User User `gorm:"foreignKey:UserID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"-"`
}
