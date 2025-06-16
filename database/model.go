package database

import (
	"time"

	"gorm.io/gorm"
)

type Model struct {
	UpdatedAt time.Time
	DeletedAt gorm.DeletedAt `gorm:"index"`
}
