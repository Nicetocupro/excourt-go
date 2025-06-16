package database

import (
	"time"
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
	// 查询学生拥有的场地总数
	var total int64
	if err := DB.Model(&Court{}).Where("owner_id = ? AND state = ?", studentID, "owned").Count(&total).Error; err != nil {
		return nil, 0, err
	}
	// 查询学生拥有的场地列表
	var courts []Court
	if err := DB.Where("owner_id = ? AND state = ?", studentID, "owned").
		Offset(pagination.Offset()).
		Limit(pagination.Limit()).Find(&courts).Error; err != nil {
		return nil, 0, err
	}
	return courts, total, nil
}
