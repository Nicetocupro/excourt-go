package v1

import (
	"errors"
	"excourt/database"

	"github.com/labstack/echo/v4"
	"github.com/samber/lo"
	"gorm.io/gorm"
)

func (s *ExCourtServer) CreateLostAndFound(ctx echo.Context) error {
	w := ApiWrap(ctx)
	var req CreateLostAndFoundReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}
	item := &database.LostAndFound{
		Title:       req.Title,
		Description: req.Description,
		Image:       req.Image,
		OwnerId:     ctx.Get("student_id").(string), // 从JWT中获取学生ID
		Contact:     req.ContactInfo,
	}
	if err := database.CreateLostAndFound(item); err != nil {
		return InnerError.WrapErr(err)
	}
	return w.JSONOK(CreateLostAndFoundResp{
		Status: true,
	})
}

func (s *ExCourtServer) DeleteLostAndFound(ctx echo.Context) error {
	w := ApiWrap(ctx)
	var req DeleteLostAndFoundReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}
	ownerId := ctx.Get("student_id").(string) // 从JWT中获取学生ID
	if err := database.DeleteLostAndFound(req.LostAndFoundId, ownerId); err != nil {
		return InnerError.WrapErr(err)
	}
	return w.JSONOK(DeleteLostAndFoundResp{
		Status: true,
	})
}

func (s *ExCourtServer) UpdateLostAndFound(ctx echo.Context) error {
	w := ApiWrap(ctx)
	var req UpdateLostAndFoundReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}
	ownerId := ctx.Get("student_id").(string) // 从JWT中获取学生ID
	item, err := database.GetLostAndFoundById(req.LostAndFoundId, ownerId)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return BadRequest.WrapErr(ErrStudentNotFound)
		}
		return InnerError.WrapErr(err)
	}

	// 更新信息，校验非空
	if req.Title != nil && *req.Title != "" {
		item.Title = *req.Title
	}
	if req.Description != nil && *req.Description != "" {
		item.Description = *req.Description
	}
	if req.Image != nil && *req.Image != "" {
		item.Image = *req.Image
	}
	if req.ContactInfo != nil && *req.ContactInfo != "" {
		item.Contact = *req.ContactInfo
	}

	if err := database.DB.Save(item).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return BadRequest.WrapErr(ErrStudentNotFound)
		}
		return InnerError.WrapErr(err)
	}
	return w.JSONOK(UpdateLostAndFoundResp{
		Status: true,
	})
}

func (s *ExCourtServer) GetLostAndFound(ctx echo.Context) error {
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

	// 创建分页对象
	pagination := database.Pagination{
		Number: req.PageNumber,
		Size:   req.PageSize,
	}

	// 获取所有失物招领信息
	items, total, err := database.GetAllLostAndFound(pagination)

	if err != nil {
		return InnerError.WrapErr(err)
	}

	// 构造响应
	response := GetLostAndFoundResp{
		Total: int(total),
	}

	response.Items = lo.Map(items, func(item database.LostAndFound, _ int) LostAndFoundItem {
		return LostAndFoundItem{
			Id:          item.Id,
			Title:       item.Title,
			Description: item.Description,
			Image:       item.Image,
			ContactInfo: item.Contact,
			CreatedAt:   item.Model.UpdatedAt,
		}
	})

	return w.JSONOK(response)
}

func (s *ExCourtServer) GetLostAndFoundByOwnerId(ctx echo.Context) error {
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

	// 创建分页对象
	pagination := database.Pagination{
		Number: req.PageNumber,
		Size:   req.PageSize,
	}

	// 从JWT中获取学生ID
	ownerId := ctx.Get("student_id").(string) // 从JWT中获取学生ID
	// 获取指定学生的失物招领信息
	items, total, err := database.GetLostAndFoundByOwnerId(ownerId, pagination)
	if err != nil {
		return InnerError.WrapErr(err)
	}

	// 构造响应
	response := GetLostAndFoundResp{
		Total: int(total),
	}

	response.Items = lo.Map(items, func(item database.LostAndFound, _ int) LostAndFoundItem {
		return LostAndFoundItem{
			Id:          item.Id,
			Title:       item.Title,
			Description: item.Description,
			Image:       item.Image,
			ContactInfo: item.Contact,
			CreatedAt:   item.Model.UpdatedAt,
		}
	})

	return w.JSONOK(response)
}
