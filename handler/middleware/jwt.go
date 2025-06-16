package middleware

import (
	"strings"

	"github.com/golang-jwt/jwt/v5"
	"github.com/labstack/echo/v4"

	v1 "excourt/handler/v1"
)

var skipPaths = []string{
	"/Ping",
	"/RegisterStudent",
	"/LoginStudent",
}

func JWT(secret []byte) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			// 跳过不需要验证的路径
			path := c.Path()
			for _, skipPath := range skipPaths {
				if strings.HasSuffix(path, skipPath) {
					return next(c)
				}
			}

			// 获取 token
			tokenString := c.Request().Header.Get("Authorization")
			if tokenString == "" {
				return v1.BadRequest.WrapErr(v1.ErrMissingToken)
			}

			// 移除 Bearer 前缀
			tokenString = strings.TrimPrefix(tokenString, "Bearer ")

			// 解析和验证 token
			token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
				// 验证签名算法
				if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
					return nil, v1.ErrInvalidToken
				}
				return secret, nil
			})

			if err != nil {
				return v1.BadRequest.WrapErr(v1.ErrInvalidToken.WrapErr(err))
			}

			// 验证 token 是否有效
			if !token.Valid {
				return v1.BadRequest.WrapErr(v1.ErrInvalidToken)
			}

			// 将 claims 存储到上下文中
			claims, ok := token.Claims.(jwt.MapClaims)
			if !ok {
				return v1.BadRequest.WrapErr(v1.ErrInvalidToken)
			}

			c.Set(v1.CtxKeyID, claims["student_id"])
			c.Set(v1.CtxKeyName, claims["name"])
			return next(c)
		}
	}
}
