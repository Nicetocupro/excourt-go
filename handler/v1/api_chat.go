package v1

import (
	"errors"
	"excourt/database"

	"github.com/labstack/echo/v4"
	"github.com/samber/lo"
)

func (s *ExCourtServer) CreateChat(ctx echo.Context) error {
	w := ApiWrap(ctx)
	var req CreateChatReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)

	}

	chat := &database.Chat{
		Chatter1ID: req.Chatter1Id,
		Chatter2ID: req.Chatter2Id,
	}

	if err := database.CreateChat(chat); err != nil {
		return InnerError.WrapErr(err)
	}
	return w.JSONOK(CreateChatResp{
		Status: true,
	})

}

func (s *ExCourtServer) DeleteChat(ctx echo.Context, params DeleteChatParams) error {
	w := ApiWrap(ctx)
	chat_id := params.ChatId.ChatId

	if err := database.DeleteChat(chat_id); err != nil {
		return InnerError.WrapErr(err)
	}

	return w.JSONOK(DeleteChatResp{
		Status: true,
	})
}

func (s *ExCourtServer) SendMessage(ctx echo.Context) error {
	w := ApiWrap(ctx)
	var req SendMessageReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}

	stu_id := ctx.Get(CtxKeyID).(string) // 从JWT中获取学生ID

	message := &database.Message{
		ChatID:      req.ChatId,
		FromStudent: stu_id,
		Msg:         req.Content,
		MsgType:     req.ContentType,
	}

	if err := database.SendMessage(message); err != nil {
		return InnerError.WrapErr(err)
	}

	return w.JSONOK(SendMessageResp{
		Status: true,
	})
}

func (s *ExCourtServer) GetChatList(ctx echo.Context) error {
	if s == nil {
		return BadRequest.WrapErr(errors.New("server is nil"))
	}
	w := ApiWrap(ctx)

	var req GetChatListReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}

	userID := ctx.Get(CtxKeyID).(string)

	// 创建分页对象
	pagination := database.Pagination{
		Number: req.PageNumber,
		Size:   req.PageSize,
	}

	chats, total, err := database.FetchChatList(database.FetchChatListReq{
		Pagination: pagination,
		UserID:     &userID,
	})
	if err != nil {
		return InnerError.WrapErr(err)
	}

	response := GetChatListResp{
		Total: int(total),
	}

	response.Chats = lo.Map(chats, func(chat database.Chat, _ int) ChatItem {
		return ChatItem{
			ChatId:     chat.ChatID,
			Chatter1Id: chat.Chatter1ID,
			Chatter2Id: chat.Chatter2ID,
			Timestamp:  chat.Model.UpdatedAt,
		}
	})

	return w.JSONOK(response)
}

func (s *ExCourtServer) GetChatMessages(ctx echo.Context) error {
	w := ApiWrap(ctx)

	var req GetChatMessagesReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}

	// 创建分页对象
	pagination := database.Pagination{
		Number: req.PageNumber,
		Size:   req.PageSize,
	}

	messages, total, err := database.FetchChatMessages(database.FetchChatMessagesReq{
		ChatID:     req.ChatId,
		Pagination: pagination,
	})
	if err != nil {
		return InnerError.WrapErr(err)
	}

	response := GetChatMessagesResp{
		Total: int(total),
	}
	response.Messages = lo.Map(messages, func(msg database.Message, _ int) ChatMessageItem {
		return ChatMessageItem{
			ChatId:      msg.ChatID,
			SenderId:    msg.FromStudent,
			Content:     msg.Msg,
			Timestamp:   msg.Model.UpdatedAt,
			ContentType: msg.MsgType,
		}
	})

	return w.JSONOK(response)
}
