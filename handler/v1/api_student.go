package v1

import (
	"errors"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/labstack/echo/v4"
	"gorm.io/gorm"

	"excourt/database"
)

type ExCourtServer struct {
	jwtSecret []byte
}

func NewExCourtServer(jwtSecret string) *ExCourtServer {
	return &ExCourtServer{
		jwtSecret: []byte(jwtSecret),
	}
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

func (s *ExCourtServer) LoginStudent(ctx echo.Context) error {
	w := ApiWrap(ctx)
	var req StudentLoginReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}

	// 验证学生身份
	student, err := database.GetStudentByID(req.Id)
	// 判断gorm.ErrRecordNotFound
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return BadRequest.WrapErr(ErrStudentNotFound)
	}
	if err != nil {
		return InnerError.WrapErr(err)
	}

	// 验证密码
	if student.Password != req.Password {
		return BadRequest.WrapErr(ErrInvalidPassword)
	}

	// 生成JWT token
	claims := jwt.MapClaims{
		"student_id": student.ID,
		"name":       student.Name,
		"exp":        time.Now().Add(24 * time.Hour).Unix(),
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	tokenString, err := token.SignedString(s.jwtSecret)
	if err != nil {
		return InnerError.WrapErr(err)
	}

	return w.JSONOK(StudentLoginResp{
		AccessToken: tokenString,
	})
}
