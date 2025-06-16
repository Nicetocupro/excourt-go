package v1

import (
	"excourt/database"

	"github.com/labstack/echo/v4"
)

func (s *ExCourtServer) CreateChat(ctx echo.Context) error {
	w := ApiWrap(ctx)
	var req CreateChatReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)

	}

	chat := &database.Chat{
		CreaterID:  req.CreaterId,
		ReceiverID: req.ReceiverId,
	}

	if err := database.Create_Chat(chat); err != nil {
		return InnerError.WrapErr(err)
	}
	return w.JSONOK(CreateChatResp{
		Status: true,
	})

}

func (s *ExCourtServer) DeleteChat(ctx echo.Context) error {
	w := ApiWrap(ctx)

	var req DeleteChatReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}
	// 从请求中获取 chat_id
	chat_id := req.ChatId

	if err := database.DeleteChat(chat_id); err != nil {
		return InnerError.WrapErr(err)
	}

	return w.JSONOK(DeleteChatResp{
		Status: true,
	})
}
