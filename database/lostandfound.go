package database

import (
	"github.com/google/uuid"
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
		item.Id = uuid.NewString()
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

func GetAllLostAndFound(pagination Pagination) ([]LostAndFound, int64, error) {
	var total int64
	if err := DB.Model(&LostAndFound{}).Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var items []LostAndFound
	if err := DB.Offset(pagination.Offset()).Limit(pagination.Limit()).Find(&items).Error; err != nil {
		return nil, 0, err
	}
	return items, total, nil
}

func GetLostAndFoundByOwnerId(ownerId string, pagination Pagination) ([]LostAndFound, int64, error) {
	var total int64
	if err := DB.Model(&LostAndFound{}).Where("owner_id = ?", ownerId).Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var items []LostAndFound
	if err := DB.Where("owner_id = ?", ownerId).Offset(pagination.Offset()).Limit(pagination.Limit()).Find(&items).Error; err != nil {
		return nil, 0, err
	}
	return items, total, nil
}
