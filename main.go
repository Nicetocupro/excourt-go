package main

import (
	"fmt"
	"log"
	"net/http"
	"os"

	"github.com/labstack/echo/v4"
	"github.com/labstack/echo/v4/middleware"
)

func main() {
	// example server
	server := echo.New()
	server.Use(middleware.Logger())
	server.GET("/ping", func(ctx echo.Context) error {
		return ctx.JSON(http.StatusOK, "pong")
	})

	port := os.Getenv("APP_PORT")

	if err := http.ListenAndServe(
		fmt.Sprintf("0.0.0.0:%s", port),
		server); err != nil {
		log.Fatal(err)
	}
}
