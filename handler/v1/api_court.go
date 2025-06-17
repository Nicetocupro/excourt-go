package v1

import (
	"excourt/database"
	"fmt"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/samber/lo"
)

func (s *ExCourtServer) UploadCourt(ctx echo.Context) error {
	w := ApiWrap(ctx)

	// 解析请求数据
	var req UploadCourtReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}

	// 校验 Campus 是否为有效值
	isValidCampus := false
	validCampuses := []database.CampusType{database.JiaDing, database.SiPing, database.Huxi, database.HuBei}
	for _, campus := range validCampuses {
		if database.CampusType(req.Campus) == campus {
			isValidCampus = true
			break
		}
	}
	if !isValidCampus {
		return BadRequest.WrapErr(fmt.Errorf("invalid campus: %s", req.Campus))
	}

	// 从JWT中获取学生ID
	studentID := ctx.Get(CtxKeyID).(string)

	// 生成场地号（可以根据需求自定义生成规则）
	courtNo := fmt.Sprintf("%s-%d", req.Campus, time.Now().UnixNano())
	// 创建场地记录
	court := &database.CourtRecord{
		Campus:  string(req.Campus),
		Date:    req.Date.Time,
		Time:    req.Time,
		No:      courtNo,
		OwnerID: studentID,
		ForSend: req.ForSend, // Note: 如果是false实际上也就会当作false, 符合预期
	}

	// 保存到数据库
	if err := database.CreateCourtRecord(court); err != nil {
		return InnerError.WrapErr(err)
	}

	return w.JSONOK(UploadCourtResp{
		CourtId: court.ID,
	})
}

func (s *ExCourtServer) ExchangeCourt(ctx echo.Context) error {
	w := ApiWrap(ctx)

	// 解析请求数据
	var req ExchangeCourtReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}

	// TODO: 更多参数校验
	if req.ExCourtId == "" || req.CourtId == "" {
		return ErrMissingFields
	}

	// 从JWT中获取学生ID
	studentID := ctx.Get(CtxKeyID).(string)

	err := database.CreateExCourt(database.CourtExchangeRequest{
		FromStuID:   studentID,
		ExCourtID:   req.ExCourtId,
		FromCourtID: req.CourtId,
	})
	if err != nil {
		if err, ok := err.(database.BizError); ok {
			return BadRequest.WrapErr(err)
		}
		return InnerError.WrapErr(err)
	}

	return w.JSONOK(ExchangeCourtResp{
		Status: true,
	})
}

func (s *ExCourtServer) GrabForSendCourt(ctx echo.Context) error {
	w := ApiWrap(ctx)

	// 解析请求数据
	var req GrabForSendCourtReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}

	// 参数校验
	if req.CourtId == "" {
		return ErrMissingFields
	}

	// 从JWT中获取学生ID
	studentID := ctx.Get(CtxKeyID).(string)

	// 获取赠送场地
	err := database.GrabForSendCourt(req.CourtId, studentID)
	if err != nil {
		if err, ok := err.(database.BizError); ok {
			return BadRequest.WrapErr(err)
		}
		return InnerError.WrapErr(err)
	}

	return w.JSONOK(GrabForSendCourtResp{
		Status: true,
	})
}

func (s *ExCourtServer) ListCourtRequest(ctx echo.Context) error {
	w := ApiWrap(ctx)

	// 解析请求数据
	var req ListCourtRequestReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}

	// 从JWT中获取学生ID
	studentID := ctx.Get(CtxKeyID).(string)

	dbReq := database.ListExCourtRequestReq{
		Pagination: database.Pagination{
			Number: req.PageNumber,
			Size:   req.PageSize,
		},
		StuID:    studentID,
		FromSelf: req.FromSelf,
	}
	if req.Status != nil {
		s := lo.Map(*req.Status, func(item ListCourtRequestReqStatus, _ int) string {
			return string(item)
		})
		// TODO: validate req.Status
		dbReq.Status = &s
	}

	// 查询换场请求列表
	requests, total, err := database.ListExCourtRequest(dbReq)
	if err != nil {
		if err, ok := err.(database.BizError); ok {
			return BadRequest.WrapErr(err)
		}
		return InnerError.WrapErr(err)
	}

	return w.JSONOK(ListCourtRequestResp{
		Total: int(total),
		Requests: lo.Map(requests, func(item database.CourtExchangeRequest, _ int) CourtExchangeRequestItem {
			return CourtExchangeRequestItem{
				Id:          item.ID,
				FromStuId:   item.FromStuID,
				ExCourtId:   item.ExCourtID,
				FromCourtId: item.FromCourtID,
				UpdatedAt:   item.UpdatedAt,
			}
		}),
	})
}

func (s *ExCourtServer) RespondExCourtRequest(ctx echo.Context) error {
	w := ApiWrap(ctx)

	// 解析请求数据
	var req RespondExCourtRequestReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}

	// 参数校验
	if req.ExcourtRequestId == "" {
		return ErrMissingFields
	}

	// 根据 accept 参数决定接受或拒绝请求
	var err error
	if req.Accept {
		err = database.AcceptExCourt(req.ExcourtRequestId)
	} else {
		err = database.RejectExcourt(req.ExcourtRequestId)
	}

	if err != nil {
		if err, ok := err.(database.BizError); ok {
			return BadRequest.WrapErr(err)
		}
		return InnerError.WrapErr(err)
	}

	return w.JSONOK(RespondExCourtRequestResp{
		Status: true,
	})
}

func (s *ExCourtServer) ListCourtOfferRequest(ctx echo.Context) error {
	w := ApiWrap(ctx)

	// 解析请求数据
	var req ListCourtOfferRequestReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}

	// 从JWT中获取学生ID
	studentID := ctx.Get(CtxKeyID).(string)

	dbReq := database.ListCourtOfferRequestReq{
		Pagination: database.Pagination{
			Number: req.PageNumber,
			Size:   req.PageSize,
		},
		StuID:    studentID,
		FromSelf: req.FromSelf,
	}
	if req.Status != nil {
		s := lo.Map(*req.Status, func(item ListCourtOfferRequestReqStatus, _ int) string {
			return string(item)
		})
		dbReq.Status = &s
	}

	// 查询赠送请求列表
	requests, total, err := database.ListCourtOfferRequest(dbReq)
	if err != nil {
		if err, ok := err.(database.BizError); ok {
			return BadRequest.WrapErr(err)
		}
		return InnerError.WrapErr(err)
	}

	return w.JSONOK(ListCourtOfferRequestResp{
		Total: int(total),
		Requests: lo.Map(requests, func(item database.CourtOfferRequest, _ int) CourtOfferRequestItem {
			return CourtOfferRequestItem{
				Id:            item.ID,
				InitiatorId:   item.InitiatorID,
				TargetCourtId: item.TargetCourtID,
				Status:        CourtOfferRequestItemStatus(item.Status),
				UpdatedAt:     item.UpdatedAt,
			}
		}),
	})
}

func (s *ExCourtServer) RespondCourtOffer(ctx echo.Context) error {
	w := ApiWrap(ctx)

	// 解析请求数据
	var req RespondCourtOfferReq
	if err := ctx.Bind(&req); err != nil {
		return BadRequest.WrapErr(err)
	}

	// 参数校验
	if req.OfferRequestId == "" {
		return ErrMissingFields
	}

	// 根据 accept 参数决定接受或拒绝请求
	var err error
	if req.Accept {
		err = database.AcceptCourtOffer(req.OfferRequestId)
	} else {
		err = database.RejectCourtOffer(req.OfferRequestId)
	}

	if err != nil {
		if err, ok := err.(database.BizError); ok {
			return BadRequest.WrapErr(err)
		}
		return InnerError.WrapErr(err)
	}

	return w.JSONOK(RespondCourtOfferResp{
		Status: true,
	})
}
