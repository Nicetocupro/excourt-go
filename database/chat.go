package database

import (
	"github.com/google/uuid"
)

type Chat struct {
	Model
	ChatID     string `gorm:"primaryKey;not null"` // 聊天ID
	CreaterID  string `gorm:"not null"`            // 发起方学生ID
	ReceiverID string `gorm:"not null"`            // 接收方学生ID
}

func Create_Chat(chat *Chat) error {
	if chat.ChatID == "" {
		chat.ChatID = uuid.NewString()
	}
	result := DB.Create(chat)
	return result.Error
}

func DeleteChat(chatID string) error {
	result := DB.Where("chat_id = ?", chatID).Delete(&Chat{})
	return result.Error
}
