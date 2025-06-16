package database

import (
	"errors"
	"excourt/utils"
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

type CourtReqStatus string

const (
	Pending  CourtReqStatus = "pending"
	Accepted CourtReqStatus = "accepted"
	Rejected CourtReqStatus = "rejected"
)

// 拥有的场地记录
type CourtRecord struct {
	Model
	ID        string    `gorm:"primaryKey;size:50"`
	Campus    string    `gorm:"type:enum('JiaDing','SiPing','Huxi','HuBei');not null"` // 场地所属校区
	Date      time.Time `gorm:"type:date;not null"`                                    // 场地日期
	Time      int       `gorm:"not null"`
	No        string    `gorm:"size:50;not null"` // 场地号
	OwnerID   string    `gorm:"size:10;not null"`
	ForSend   bool      `gorm:"not null;default:false"`
	QRCodeURL string    `gorm:"size:255"` // 场地码的URL
}

// 拼场请求
type CourtOffer struct {
	Model
	InitiatorID   string `gorm:"size:10;not null"`
	TargetCourtID string `gorm:"size:50;not null"`
	Status        string `gorm:"type:enum('pending','accepted','rejected');default:'pending'"`
}

// 换场请求
type CourtExchangeRequest struct {
	Model
	ID          string `gorm:"primaryKey;size:50"`
	FromStuID   string `gorm:"size:10;not null"` // 来自StuID
	FromCourtID string `gorm:"size:50;not null"` // 来自CourtID
	ExCourtID   string `gorm:"size:50;not null"` // TargetCourt
	Status      string `gorm:"type:enum('pending','accepted','rejected');default:'pending'"`
}

func FetchOwnedCourts(studentID string, pagination Pagination) ([]CourtRecord, int64, error) {
	var total int64
	var courts []CourtRecord

	fn := func(tx *gorm.DB) error {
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
	}

	e := DB.Transaction(fn)
	if e != nil {
		return nil, 0, e
	}
	return courts, total, nil
}

func CreateExCourt(req CourtExchangeRequest) error {
	fn := func(tx *gorm.DB) error {
		// 验证场地存在性和所有权
		var court CourtRecord
		if err := tx.Where("id = ? AND owner_id = ?", req.FromCourtID, req.FromStuID).
			First(&court).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return NewBizError("court not found or not owned by you")
			}
			return err
		}

		// 验证目标场地存在性
		var exCourt CourtRecord
		if err := tx.Where("id = ?", req.ExCourtID).
			First(&exCourt).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return NewBizError("exchange court not found")
			}
			return err
		}
		// 创建换场请求记录
		exchange := &CourtExchangeRequest{
			ID:          utils.UUID(),
			FromStuID:   req.FromStuID,
			ExCourtID:   req.ExCourtID,
			FromCourtID: req.FromCourtID,
			Status:      string(Pending),
		}
		// 保存到数据库
		if err := tx.Create(exchange).Error; err != nil {
			return err
		}
		return nil
	}

	return DB.Transaction(fn)
}

// GrabForSendCourt 获取赠送场地，并将场地所有权转移给新的学生
func GrabForSendCourt(courtID, newOwner string) error {
	fn := func(tx *gorm.DB) error {
		// 验证场地存在性和是否为赠送场地
		var court CourtRecord
		if err := tx.Where("id = ? AND for_send = ?", courtID, true).
			First(&court).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return NewBizError("court not found or not for send")
			}
			return err
		}

		// 更新场地所有权, 注意map的操作
		if err := tx.Model(&court).Updates(map[string]any{
			"owner_id": newOwner,
			"for_send": false,
		}).Error; err != nil {
			return err
		}

		return nil
	}

	return DB.Transaction(fn)
}
