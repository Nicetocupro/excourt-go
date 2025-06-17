package main

import (
	"excourt/config"
	"excourt/config/logger"
	"excourt/handler/middleware"
	v1 "excourt/handler/v1"
	"fmt"
	"net/http"
	"os"

	_ "excourt/database"

	"github.com/labstack/echo/v4"
	emiddleware "github.com/labstack/echo/v4/middleware"
	log "github.com/sirupsen/logrus"
)

func main() {
	logger.InitLogger()

	conf := config.GetConf()
	handler := v1.NewExCourtServer(conf.Service.JWTSecret)
	server := echo.New()
	server.HTTPErrorHandler = v1.HTTPErrorHandler
	server.Use(emiddleware.Recover())
	server.Use(emiddleware.RateLimiter(emiddleware.NewRateLimiterMemoryStore(20)))
	server.Use(middleware.Logger)
	server.Use(middleware.JWT([]byte(conf.Service.JWTSecret)))
	v1.RegisterHandlersWithBaseURL(server, handler, "/api/v1")

	port := os.Getenv("APP_PORT")
	addr := fmt.Sprintf("0.0.0.0:%s", port)
	log.WithField("Addr", addr).Info("service starting")
	if err := http.ListenAndServe(addr, server); err != nil {
		log.Fatal(err)
	}
}
