package main

import (
	"excourt/config/logger"
	"excourt/handler/middleware"
	v1 "excourt/handler/v1"
	"fmt"
	"net/http"
	"os"

	_ "excourt/database"

	"github.com/labstack/echo/v4"
	log "github.com/sirupsen/logrus"
)

func main() {
	logger.InitLogger()

	handler := v1.NewExCourtServer()
	server := echo.New()
	server.Use(middleware.Logger)
	server.HTTPErrorHandler = v1.HTTPErrorHandler
	v1.RegisterHandlersWithBaseURL(server, handler, "/api/v1")

	port := os.Getenv("APP_PORT")
	addr := fmt.Sprintf("0.0.0.0:%s", port)
	log.WithField("Addr", addr).Info("service starting")
	if err := http.ListenAndServe(addr, server); err != nil {
		log.Fatal(err)
	}
}
