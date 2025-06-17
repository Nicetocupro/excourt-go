package database

import (
	"excourt/utils"

	"gorm.io/gorm"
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

func CreateChat(chat *Chat) error {
	if chat.ChatID == "" {
		chat.ChatID = utils.UUID()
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

type FetchChatListReq struct {
	Pagination Pagination
	UserID     *string
}

func FetchChatList(req FetchChatListReq) ([]Chat, int64, error) {
	var total int64
	var chats []Chat

	fn := func(tx *gorm.DB) error {
		query := tx
		if req.UserID != nil {
			query = query.Where("user_id = ?", req.UserID)
		}
		query = query.Session(&gorm.Session{})
		// 查询总数
		if err := query.Model(&Chat{}).
			Count(&total).Error; err != nil {
			return err
		}
		// 查询聊天列表
		if err := query.
			Order("updated_at DESC").
			Offset(req.Pagination.Offset()).
			Limit(req.Pagination.Limit()).
			Find(&chats).Error; err != nil {
			return err
		}
		return nil
	}

	err := DB.Transaction(fn)
	if err != nil {
		return nil, 0, err
	}
	return chats, total, nil
}

type FetchChatMessagesReq struct {
	ChatID     string
	Pagination Pagination
}

func FetchChatMessages(req FetchChatMessagesReq) ([]Message, int64, error) {
	var total int64
	var messages []Message

	fn := func(tx *gorm.DB) error {
		query := tx.Where("chat_id = ?", req.ChatID).Session(&gorm.Session{})
		// 查询总数
		if err := query.Model(&Message{}).
			Count(&total).Error; err != nil {
			return err
		}
		// 查询消息列表
		if err := query.
			Order("created_at ASC").
			Offset(req.Pagination.Offset()).
			Limit(req.Pagination.Limit()).
			Find(&messages).Error; err != nil {
			return err
		}
		return nil
	}

	err := DB.Transaction(fn)
	if err != nil {
		return nil, 0, err
	}
	return messages, total, nil
}
