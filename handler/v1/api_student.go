package v1

import (
	"errors"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/labstack/echo/v4"
	openapi_types "github.com/oapi-codegen/runtime/types"
	"github.com/samber/lo"
	"golang.org/x/crypto/bcrypt"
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

const (
	// bcrypt cost factor
	bcryptCost = 13
)

// hashPassword 使用 bcrypt 加密密码
func hashPassword(password string) (string, error) {
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcryptCost)
	if err != nil {
		return "", err
	}
	return string(hash), nil
}

// verifyPassword 验证密码是否正确
func verifyPassword(hashedPassword, password string) bool {
	err := bcrypt.CompareHashAndPassword([]byte(hashedPassword), []byte(password))
	return err == nil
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

	// 加密密码
	hashedPassword, err := hashPassword(req.Password)
	if err != nil {
		return InnerError.WrapErr(err)
	}

	// 创建学生记录
	student := &database.Student{
		ID:       req.Id,
		Name:     req.Name,
		Nickname: req.Nickname,
		Phone:    req.Phone,
		Password: hashedPassword,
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

func (s *ExCourtServer) UpdateStudentProfile(ctx echo.Context) error {
	if s == nil {
		return InnerError.WrapErr(errors.New("server is nil"))
	}
	w := ApiWrap(ctx)
	var req UpdateStudentProfileReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}

	// 从JWT中获取学生ID
	studentID := ctx.Get("student_id").(string)

	// 获取学生信息
	student, err := database.GetStudentByID(studentID)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return BadRequest.WrapErr(ErrStudentNotFound)
		}
		return InnerError.WrapErr(err)
	}

	// 更新学生信息, 校验非空
	if req.Nickname != nil && *req.Nickname != "" {
		student.Nickname = *req.Nickname
	}
	if req.Phone != nil && *req.Phone != "" {
		student.Phone = req.Phone
	}
	if req.Password != nil && *req.Password != "" {
		// 加密新密码
		hashedPassword, err := hashPassword(*req.Password)
		if err != nil {
			return InnerError.WrapErr(err)
		}
		student.Password = hashedPassword
	}

	// 保存更新
	if err := database.DB.Save(student).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return BadRequest.WrapErr(ErrStudentNotFound)
		}
		return InnerError.WrapErr(err)
	}

	return w.JSONOK(UpdateStudentProfileResp{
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
	if !verifyPassword(student.Password, req.Password) {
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

func (s *ExCourtServer) GetStudentCourts(ctx echo.Context) error {
	if s == nil {
		return InnerError.WrapErr(errors.New("server is nil"))
	}
	w := ApiWrap(ctx)

	// 获取并校验请求参数
	var req GetStudentCourtsReq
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

	// 从JWT中获取学生ID, use Ctx key
	studentID := ctx.Get(CtxKeyID).(string)

	// 创建分页对象
	pagination := database.Pagination{
		Number: req.PageNumber,
		Size:   req.PageSize,
	}

	// 查询学生拥有的场地列表
	courts, total, err := database.FetchOwnedCourts(studentID, pagination)
	if err != nil {
		return InnerError.WrapErr(err)
	}

	// 构造响应
	response := GetStudentCourtsResp{
		Total:  int(total),
		Courts: make([]CourtsRespItem, len(courts)),
	}

	// 填充场地信息
	response.Courts = lo.Map(courts, func(court database.Court, _ int) CourtsRespItem {
		return CourtsRespItem{
			Id:        court.ID,
			Campus:    CourtsRespItemCampus(court.Campus),
			Date:      openapi_types.Date{Time: court.Date},
			Time:      court.Time,
			CourtNo:   court.No,
			QrCodeUrl: court.QRCodeURL,
		}
	})

	return w.JSONOK(response)
}
