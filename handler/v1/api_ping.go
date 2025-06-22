package v1

import (
	"net/http"
	"time"

	"github.com/labstack/echo/v4"
)

func (s *ExCourtServer) Ping(ctx echo.Context) error {
	time.Sleep(60 * time.Millisecond)

	return ctx.String(http.StatusOK, "Pong")
}
