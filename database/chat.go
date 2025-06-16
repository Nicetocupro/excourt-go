package database

import (
	"github.com/google/uuid"
)

type Chat struct {
	Model
	ChatID     string `gorm:"primaryKey;not null"` // 聊天ID
	Chatter1ID string `gorm:"not null"`            // 聊天发起方学生ID
	Chatter2ID string `gorm:"not null"`            // 聊天接收方学生ID
}

type Message struct {
	Model
	ChatID      string `gorm:"not null"` // 聊天ID
	FromStudent string `gorm:"not null"` // 发送方学生ID
	Msg         string `gorm:"not null"` // 消息内容
	MsgType     int    `gorm:"not null"` // 消息类型 0:文本 1:图片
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

func SendMessage(message *Message) error {
	result := DB.Create(message)
	return result.Error
}

func GetChatMessages(chatterID string, pagination Pagination) ([]Message, int64, error) {
	var total int64
	if err := DB.Model(&Message{}).
		Where("chat_id IN (SELECT chat_id FROM chats WHERE chatter1_id = ? OR chatter2_id = ?)", chatterID, chatterID).
		Count(&total).Error; err != nil {
		return nil, 0, err
	}

	var messages []Message
	if err := DB.Where("chat_id IN (SELECT chat_id FROM chats WHERE chatter1_id = ? OR chatter2_id = ?)", chatterID, chatterID).
		Order("created_at DESC").
		Offset(pagination.Offset()).
		Limit(pagination.Limit()).
		Find(&messages).Error; err != nil {
		return nil, 0, err
	}

	return messages, total, nil
}
