package v1

import (
	"github.com/labstack/echo/v4"

	"excourt/database"
)

type ExCourtServer struct{}

func NewExCourtServer() *ExCourtServer {
	return &ExCourtServer{}
}

func (s *ExCourtServer) RegisterStudent(ctx echo.Context) error {
	w := ApiWrap(ctx)
	var req StudentRegisterReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}
	if req.Id == "" || req.Name == "" || req.Password == "" || req.Nickname == "" {
		return BadRequest.WrapErr(ErrMissingFields)
	}

	// 创建学生记录
	student := &database.Student{
		ID:       req.Id,
		Name:     req.Name,
		Nickname: req.Nickname,
		Phone:    req.Phone,
		Password: req.Password,
		Credit:   100,
		Level:    1,
		Status:   1,
	}

	// 注册学生
	if err := database.RegisterStudent(student); err != nil {
		return InnerError.WrapErr(err)
	}
	return w.JSONOK(StudentRegisterResp{
		Status: true,
	})
}
