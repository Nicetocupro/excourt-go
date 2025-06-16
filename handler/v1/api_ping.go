package v1

import (
	"net/http"

	"github.com/labstack/echo/v4"
)

func (s *ExCourtServer) Ping(ctx echo.Context) error {
	return ctx.String(http.StatusOK, "Pong")
}
