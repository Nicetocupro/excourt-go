package database

import (
	"time"

	"gorm.io/gorm"
)

type CampusType string

const (
	JiaDing CampusType = "JiaDing"
	SiPing  CampusType = "SiPing"
	Huxi    CampusType = "Huxi"
	HuBei   CampusType = "HuBei"
)

type CourtState string

const (
	NotOwned CourtState = "not_owned"
	Owned    CourtState = "owned"
)

type CourtOfferStatus string

const (
	Pending  CourtOfferStatus = "pending"
	Accepted CourtOfferStatus = "accepted"
	Rejected CourtOfferStatus = "rejected"
)

// 拥有的场地记录
type CourtRecord struct {
	Model
	ID        string    `gorm:"primaryKey;size:50"`
	Campus    string    `gorm:"type:enum('JiaDing','SiPing','Huxi','HuBei');default:'JiaDing'"` // 场地所属校区
	Date      time.Time `gorm:"type:date;not null"`                                             // 场地日期
	Time      int       `gorm:"not null"`
	No        string    `gorm:"size:50;not null"`                                            // 场地号
	State     string    `gorm:"type:enum('not_owned','owned');default:'not_owned';not null"` // 场地状态
	OwnerID   string    `gorm:"size:10;not null"`
	QRCodeURL string    `gorm:"size:255"` // 场地码的URL
}

// 拼场请求
type CourtOffer struct {
	Model
	InitiatorID   string `gorm:"size:10;not null"`
	TargetCourtID string `gorm:"size:50;not null"`
	Status        string `gorm:"type:enum('pending','accepted','rejected');default:'pending'"`
}

// A 拿ExCourtID请求 交换 CourtID
type CourtExchange struct {
	Model
	FromStuID string `gorm:"size:10;not null"`
	ExCourtID string `gorm:"size:50;not null"`
	CourtID   string `gorm:"size:50;not null"`
}

func FetchOwnedCourts(studentID string, pagination Pagination) ([]CourtRecord, int64, error) {
	var total int64
	var courts []CourtRecord

	e := DB.Transaction(func(tx *gorm.DB) error {
		query := tx.Where("owner_id = ? AND state = ?", studentID, "owned")
		// 查询学生拥有的场地总数
		if err := query.Model(&CourtRecord{}).
			Count(&total).Error; err != nil {
			return err
		}
		// 查询学生拥有的场地列表
		if err := query.
			Order("date DESC").
			Offset(pagination.Offset()).
			Limit(pagination.Limit()).
			Find(&courts).Error; err != nil {
			return err
		}
		return nil
	})
	if e != nil {
		return nil, 0, e
	}
	return courts, total, nil
}
