package v1

import (
	"net/http"

	"github.com/labstack/echo/v4"
)

var _ ServerInterface = (*ExCourtServer)(nil)

type ApiWrapper struct {
	c echo.Context
}

func ApiWrap(ctx echo.Context) *ApiWrapper {
	w := &ApiWrapper{
		c: ctx,
	}
	return w
}

type Resp struct {
	CommonResponse
	Data any
}

func (w *ApiWrapper) JSONOK(data any) error {
	return w.c.JSON(http.StatusOK, Resp{
		CommonResponse{
			Ecode: 0,
			Msg:   "ok",
		},
		data,
	})
}
