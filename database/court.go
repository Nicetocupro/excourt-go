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

type CourtRecordStatus string

const (
	Participated CourtRecordStatus = "participated"
	Owned        CourtRecordStatus = "owned"
)

// 拥有的场地记录
type CourtRecord struct {
	Model
	ID        string    `gorm:"primaryKey;size:50"`
	Campus    string    `gorm:"type:enum('JiaDing','SiPing','Huxi','HuBei');not null"` // 场地所属校区
	Date      time.Time `gorm:"type:date;not null"`                                    // 场地日期
	Time      int       `gorm:"not null"`
	No        string    `gorm:"size:64;not null"` // 场地号
	OwnerID   string    `gorm:"size:10;not null;index"`
	ForSend   bool      `gorm:"not null;default:false"`
	QRCodeURL string    `gorm:"size:255"` // 场地码的URL
	Status    string    `gorm:"not null;type:enum('participated','owned');default:'owned'"`
}

// 拼场请求
type CourtOfferRequest struct {
	Model
	ID            string `gorm:"primaryKey;size:50"`
	InitiatorID   string `gorm:"size:10;not null"`
	TargetCourtID string `gorm:"size:50;not null"`
	Status        string `gorm:"type:enum('pending','accepted','rejected');default:'pending'"`
}

// 换场请求
type CourtExchangeRequest struct {
	Model
	ID          string      `gorm:"primaryKey;size:50"`
	FromStuID   string      `gorm:"size:10;not null;index"` // 来自StuID
	FromCourtID string      `gorm:"size:50;not null"`       // 来自CourtID
	ExCourtID   string      `gorm:"size:50;not null;index"` // TargetCourtID
	Status      string      `gorm:"not null;type:enum('pending','accepted','rejected');default:'pending'"`
	FromCourt   CourtRecord `gorm:"-"`
	ExCourt     CourtRecord `gorm:"-"`
}

func CreateCourtOfferReq(req CourtOfferRequest) error {
	req.ID = utils.UUID()
	return DB.Create(&req).Error
}

func CreateCourtRecord(court *CourtRecord) error {
	court.ID = utils.UUID()
	court.Status = string(Owned)
	err := DB.Create(court).Error
	return err
}

type ListCourtRecordsReq struct {
	Pagination Pagination
	StuID      *string
}

func ListCourtRecords(req ListCourtRecordsReq) ([]CourtRecord, int64, error) {
	var total int64
	var courts []CourtRecord

	fn := func(tx *gorm.DB) error {
		query := tx
		if req.StuID != nil {
			query = tx.Where("owner_id = ?", req.StuID)
		}
		query = query.Session(&gorm.Session{})
		// 查询学生拥有的场地总数
		if err := query.Model(&CourtRecord{}).
			Count(&total).Error; err != nil {
			return err
		}
		// 查询学生拥有的场地列表
		if err := query.
			Order("date DESC").
			Offset(req.Pagination.Offset()).
			Limit(req.Pagination.Limit()).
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

type ListExCourtRequestReq struct {
	Pagination Pagination
	StuID      string
	FromSelf   bool      // 是否是自己发起的
	Status     *[]string // IN状态
}

func ListExCourtRequest(dbReq ListExCourtRequestReq) ([]CourtExchangeRequest, int64, error) {
	var total int64
	var reqs []CourtExchangeRequest
	fn := func(tx *gorm.DB) error {
		query := tx
		if dbReq.Status != nil {
			query = query.Where("status IN ?", *dbReq.Status)
		}
		if dbReq.FromSelf { // 来自自己的请求
			query = query.Where("from_stu_id = ?", dbReq.StuID)
		} else { // 到达自己的请求
			query = query.Model(&CourtExchangeRequest{}).
				Joins("JOIN court_record ON court_record.id = court_exchange_request.ex_court_id").
				Where("court_record.owner_id = ?", dbReq.StuID)
		}
		query = query.Session(&gorm.Session{})
		// 查询学生发起的换场请求总数
		if err := query.Model(&CourtExchangeRequest{}).
			Count(&total).Error; err != nil {
			return err
		}
		// 查询学生发起的换场请求列表
		if err := query.
			Order("updated_time DESC").
			Offset(dbReq.Pagination.Offset()).
			Limit(dbReq.Pagination.Limit()).
			Find(&reqs).Error; err != nil {
			return err
		}

		// 提取所有场地ID
		courtIDs := make([]string, 0, len(reqs)*2)
		for _, req := range reqs {
			courtIDs = append(courtIDs, req.FromCourtID, req.ExCourtID)
		}

		// 一次性查询所有相关场地
		var courts []CourtRecord
		if err := tx.Model(&CourtRecord{}).Where("id IN ?", courtIDs).Find(&courts).Error; err != nil {
			return err
		}

		// 构建场地ID到场地信息的映射
		courtMap := make(map[string]*CourtRecord)
		for _, court := range courts {
			courtMap[court.ID] = &court
		}

		// 填充场地信息
		for i, r := range reqs {
			if court, ok := courtMap[r.FromCourtID]; ok {
				reqs[i].FromCourt = *court
			}
			if court, ok := courtMap[r.ExCourtID]; ok {
				reqs[i].ExCourt = *court
			}
		}

		return nil
	}
	e := DB.Transaction(fn)
	return reqs, total, e
}

func CreateExCourt(req CourtExchangeRequest) error {
	req.ID = utils.UUID()
	fn := func(tx *gorm.DB) error {
		// 验证场地存在性和所有权
		var court CourtRecord
		if err := tx.Where("id = ? AND owner_id = ? AND status = ?",
			req.FromCourtID, req.FromStuID, Owned).
			First(&court).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return NewBizError("court not found or not owned by you")
			}
			return err
		}

		// 验证目标场地存在性
		var exCourt CourtRecord
		if err := tx.Where("id = ? AND owner_id <> ? AND status = ?",
			req.ExCourtID, req.FromStuID, Owned).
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

func RejectExcourt(reqID string) error {
	fn := func(tx *gorm.DB) error {
		// 验证换场请求存在性
		var exchange CourtExchangeRequest
		if err := tx.Where("id = ?", reqID).
			First(&exchange).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return NewBizError("exchange request not found")
			}
			return err
		}

		// 更新换场请求状态为拒绝
		if err := tx.Model(&CourtExchangeRequest{}).
			Update("status", Rejected).Error; err != nil {
			return err
		}

		return nil
	}

	return DB.Transaction(fn)
}

func AcceptExCourt(reqID string) error {
	fn := func(tx *gorm.DB) error {
		// 验证换场请求存在性
		var exchangeReq CourtExchangeRequest
		if err := tx.Where("id = ?", reqID).
			First(&exchangeReq).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return NewBizError("exchange request not found")
			}
			return err
		}

		// 交换两个场地的owner
		var fromCourt, exCourt CourtRecord
		if err := tx.Where("id = ?", exchangeReq.FromCourtID).
			First(&fromCourt).Error; err != nil {
			return err
		}
		if err := tx.Where("id = ?", exchangeReq.ExCourtID).
			First(&exCourt).Error; err != nil {
			return err
		}
		// 更新owner
		if err := tx.Model(&CourtRecord{}).
			Where("id = ?", exchangeReq.FromCourtID).
			Update("owner_id", exCourt.OwnerID).Error; err != nil {
			return err
		}
		if err := tx.Model(&CourtRecord{}).
			Where("id = ?", exchangeReq.ExCourtID).
			Update("owner_id", fromCourt.OwnerID).
			Error; err != nil {
			return err
		}

		// 更新换场请求状态
		if err := tx.Model(&exchangeReq).Update("status", Accepted).Error; err != nil {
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

type ListCourtOfferRequestReq struct {
	Pagination Pagination
	StuID      string
	FromSelf   bool      // 是否是自己发起的
	Status     *[]string // IN状态
}

func ListCourtOfferRequest(dbReq ListCourtOfferRequestReq) ([]CourtOfferRequest, int64, error) {
	var total int64
	var reqs []CourtOfferRequest
	fn := func(tx *gorm.DB) error {
		query := tx
		if dbReq.Status != nil {
			query = query.Where("status IN (?)", dbReq.Status)
		}
		if dbReq.FromSelf { // 来自自己的请求
			query = query.Where("initiator_id = ?", dbReq.StuID)
		} else { // 到达自己的请求
			query = query.Model(&CourtOfferRequest{}).
				Joins("JOIN court_record ON court_record.id = court_offer_request.target_court_id").
				Where("court_record.owner_id = ?", dbReq.StuID)
		}
		query = query.Session(&gorm.Session{})
		// 查询总数
		if err := query.Model(&CourtOfferRequest{}).
			Count(&total).Error; err != nil {
			return err
		}
		// 查询列表
		if err := query.
			Order("updated_time DESC").
			Offset(dbReq.Pagination.Offset()).
			Limit(dbReq.Pagination.Limit()).
			Find(&reqs).Error; err != nil {
			return err
		}
		return nil
	}
	e := DB.Transaction(fn)
	return reqs, total, e
}

func RejectCourtOffer(reqID string) error {
	fn := func(tx *gorm.DB) error {
		// 验证赠送请求存在性
		var offer CourtOfferRequest
		if err := tx.Where("id = ?", reqID).
			First(&offer).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return NewBizError("offer request not found")
			}
			return err
		}

		// 更新赠送请求状态为拒绝
		if err := tx.Model(&offer).Update("status", Rejected).Error; err != nil {
			return err
		}

		return nil
	}

	return DB.Transaction(fn)
}

func AcceptCourtOffer(reqID string) error {
	fn := func(tx *gorm.DB) error {
		// 验证赠送请求存在性
		var offer CourtOfferRequest
		if err := tx.Where("id = ?", reqID).
			First(&offer).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return NewBizError("offer request not found")
			}
			return err
		}

		// 获取目标场地信息
		var targetCourt CourtRecord
		if err := tx.Where("id = ?", offer.TargetCourtID).
			First(&targetCourt).Error; err != nil {
			return err
		}

		// 创建新的参与记录
		newRecord := CourtRecord{
			ID:        utils.UUID(),
			Campus:    targetCourt.Campus,
			Date:      targetCourt.Date,
			Time:      targetCourt.Time,
			No:        targetCourt.No,
			OwnerID:   offer.InitiatorID,
			ForSend:   false,
			QRCodeURL: targetCourt.QRCodeURL,
			Status:    string(Participated),
		}
		if err := tx.Create(&newRecord).Error; err != nil {
			return err
		}

		// 更新请求状态为已接受
		if err := tx.Model(&offer).Update("status", Accepted).Error; err != nil {
			return err
		}

		return nil
	}

	return DB.Transaction(fn)
}
