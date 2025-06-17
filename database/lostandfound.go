package database

import (
	"excourt/utils"

	"gorm.io/gorm"
)

type LostAndFound struct {
	Model
	Id          string `gorm:"primaryKey;not null"` // 物品ID
	Title       string `gorm:"size:255;not null"`   // 标题
	Description string `gorm:"size:1000"`           // 描述
	Image       string `gorm:"size:255;not null"`   // 图片名
	OwnerId     string `gorm:"not null"`            // 发布者学号
	Contact     string `gorm:"size:50;not null"`    // 联系方式
}

func CreateLostAndFound(item *LostAndFound) error {
	if item.Id == "" {
		item.Id = utils.UUID()
	}
	result := DB.Create(item)
	return result.Error
}

func DeleteLostAndFound(id string, owner_id string) error {
	result := DB.Where("id = ? AND owner_id = ?", id, owner_id).Delete(&LostAndFound{})
	return result.Error
}

func GetLostAndFoundById(id string, owner_id string) (*LostAndFound, error) {
	var item LostAndFound
	result := DB.Where("id = ? AND owner_id = ?", id, owner_id).First(&item)
	if result.Error != nil {
		return nil, result.Error
	}
	return &item, nil
}

type FetchAllLostAndFoundReq struct {
	Pagination Pagination
}

func FetchAllLostAndFound(req FetchAllLostAndFoundReq) ([]LostAndFound, int64, error) {
	var total int64
	var items []LostAndFound

	err := DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&LostAndFound{}).Count(&total).Error; err != nil {
			return err
		}
		if err := tx.Order("updated_time DESC").
			Offset(req.Pagination.Offset()).
			Limit(req.Pagination.Limit()).
			Find(&items).Error; err != nil {
			return err
		}
		return nil
	})

	if err != nil {
		return nil, 0, err
	}

	return items, total, nil
}

type FetchLostAndFoundByIdReq struct {
	OwnerId    string
	Pagination Pagination
}

func FetchLostAndFoundByOwnerId(req FetchLostAndFoundByIdReq) ([]LostAndFound, int64, error) {
	var total int64
	var items []LostAndFound

	err := DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&LostAndFound{}).Where("owner_id = ?", req.OwnerId).Count(&total).Error; err != nil {
			return err
		}
		if err := tx.Where("owner_id = ?", req.OwnerId).
			Order("updated_time DESC").
			Offset(req.Pagination.Offset()).Limit(req.Pagination.Limit()).
			Find(&items).Error; err != nil {
			return err
		}
		return nil
	})

	if err != nil {
		return nil, 0, err
	}

	return items, total, nil
}
