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

	if err := database.Create_Chat(chat); err != nil {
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

	message := &database.Message{
		ChatID:      req.ChatId,
		FromStudent: ctx.Get("student_id").(string), // 从JWT中获取学生ID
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

func (s *ExCourtServer) GetChatMessages(ctx echo.Context) error {
	if s == nil {
		return BadRequest.WrapErr(errors.New("server is nil"))
	}
	w := ApiWrap(ctx)

	var req GetChatMessagesReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}

	// 校验分页参数
	if req.PageNumber < 1 || req.PageNumber > 100 {
		return BadRequest.WrapErr(errors.New("invalid page_number"))
	}
	if req.PageSize < 1 || req.PageSize > 50 {
		return BadRequest.WrapErr(errors.New("invalid page_size"))
	}

	// 从JWT中获取聊天者ID
	chatterID := ctx.Get("student_id").(string)

	// 创建分页对象
	pagination := database.Pagination{
		Number: req.PageNumber,
		Size:   req.PageSize,
	}

	// 查询聊天记录
	messages, total, err := database.GetChatMessages(chatterID, pagination)
	if err != nil {
		return InnerError.WrapErr(err)
	}

	response := GetChatMessagesResp{
		Total: int(total),
	}

	response.Messages = lo.Map(messages, func(message database.Message, _ int) ChatMessageItem {
		return ChatMessageItem{
			ChatId:      message.ChatID,
			SenderId:    message.FromStudent,
			Content:     message.Msg,
			ContentType: message.MsgType,
			Timestamp:   message.Model.UpdatedAt,
		}
	})

	return w.JSONOK(response)
}
