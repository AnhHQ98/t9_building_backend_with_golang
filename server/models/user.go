package models

import "gorm.io/gorm"

type User struct {
	gorm.Model
	// ID có sẵn trong gorm.Model (uint)
	Name       string `gorm:"size:120"`
	Email      string `gorm:"size:190;uniqueIndex"`
	Password   string `gorm:"size:255"`
	Provider   string `gorm:"size:50"`  // "local" | "google" | ...
	ProviderID string `gorm:"size:120"` // id của provider (google user id)
}
