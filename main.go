package main

import (
	"excourt/config/logger"
	"excourt/handler/middleware"
	"fmt"
	"net/http"
	"os"

	_ "excourt/database"

	"github.com/labstack/echo/v4"
	log "github.com/sirupsen/logrus"
)

func main() {
	logger.InitLogger()
	// example server
	server := echo.New()
	server.Use(middleware.Logger)
	server.GET("/ping", func(ctx echo.Context) error {
		return ctx.JSON(http.StatusOK, "pong")
	})

	port := os.Getenv("APP_PORT")
	addr := fmt.Sprintf("0.0.0.0:%s", port)
	log.WithField("Addr", addr).Info("service starting")
	if err := http.ListenAndServe(addr, server); err != nil {
		log.Fatal(err)
	}
}
