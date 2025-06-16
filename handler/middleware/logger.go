package middleware

import (
	"time"

	"github.com/labstack/echo/v4"
	"github.com/sirupsen/logrus"
)

func Logger(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c echo.Context) error {
		req := c.Request()
		res := c.Response()

		start := time.Now()
		// 记录请求开始
		logger := logrus.WithFields(logrus.Fields{
			"ip":         c.RealIP(),
			"user-agent": req.Header.Get("User-Agent"),
		})

		err := next(c)
		if err != nil {
			logger = logger.WithField("error", err)
		}

		// 记录请求完成
		logger.WithFields(logrus.Fields{
			"status":   res.Status,
			"duration": time.Since(start).String(),
		}).Infof("%4s %s", req.Method, req.RequestURI)

		return err
	}
}
