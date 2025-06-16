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

type Court struct {
	Model
	ID        string    `gorm:"primaryKey;size:50"`                                             // 场地ID（校区-年-月-日-时间段-场地号拼接而成）
	Campus    string    `gorm:"type:enum('JiaDing','SiPing','Huxi','HuBei');default:'JiaDing'"` // 场地所属校区
	Date      time.Time `gorm:"type:date;not null"`                                             // 场地日期
	Time      int       `gorm:"not null"`                                                       // 场地时间段（0-12）
	No        string    `gorm:"size:50;not null"`                                               // 场地号
	State     string    `gorm:"type:enum('not_owned','owned');default:'not_owned';not null"`    // 场地状态
	OwnerID   string    `gorm:"not null"`
	QRCodeURL string    `gorm:"size:255"` // 场地码的URL
}

func FetchOwnedCourts(studentID string, pagination Pagination) ([]Court, int64, error) {
	var total int64
	var courts []Court

	e := DB.Transaction(func(tx *gorm.DB) error {
		// 查询学生拥有的场地总数
		if err := tx.Model(&Court{}).Where("owner_id = ? AND state = ?", studentID, "owned").Count(&total).Error; err != nil {
			return err
		}
		// 查询学生拥有的场地列表
		if err := tx.Where("owner_id = ? AND state = ?", studentID, Owned).
			Order("date ASC, time ASC").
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
