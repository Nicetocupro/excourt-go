package v1

import (
	"fmt"
	"net/http"

	"github.com/labstack/echo/v4"
	log "github.com/sirupsen/logrus"
)

type ApiError struct {
	Code int
	Err  string
	Msg  string
}

type GenericErr struct {
	StatusCode int
	Err        string
}

var (
	ErrNotRegister     = NewApiError(10000, "student not registered")
	ErrStudentExists   = NewApiError(10001, "student already exists")
	ErrMissingFields   = NewApiError(10002, "missing required fields")
	ErrRegisterFailed  = NewApiError(10003, "failed to register student")
	ErrStudentNotFound = NewApiError(10004, "student not found")
	ErrInvalidPassword = NewApiError(10005, "invalid password")
	ErrMissingToken    = NewApiError(10006, "missing token")
	ErrInvalidToken    = NewApiError(10007, "invalid token")
	BadRequest         = NewGenericError(http.StatusBadRequest, "bad request")
	InnerError         = NewGenericError(http.StatusInternalServerError, "inner error")
)

func HTTPErrorHandler(err error, ctx echo.Context) {
	if err == nil {
		return
	}
	log.Error(err)

	switch err := err.(type) {
	case ApiError:
		ctx.JSON(http.StatusOK, CommonResponse{
			Ecode: err.Code,
			Msg:   err.String(),
		})
	case GenericErr:
		ctx.JSON(err.StatusCode, CommonResponse{
			Ecode: -1,
			Msg:   err.String(),
		})
	default:
		ctx.JSON(http.StatusInternalServerError, CommonResponse{
			Ecode: -2,
			Msg:   err.Error(),
		})
	}
}

func NewGenericError(statusCode int, msg string) GenericErr {
	return GenericErr{StatusCode: statusCode, Err: msg}
}

func (e GenericErr) String() string {
	return e.Err
}

func (e GenericErr) Error() string {
	return e.String()
}

func (e GenericErr) WrapErr(err error) GenericErr {
	e.Err = err.Error()
	return e
}

func NewApiError(code int, msg string) ApiError {
	return ApiError{Msg: msg, Code: code}
}

func (e ApiError) String() string {
	return fmt.Sprintf("%s: %s", e.Msg, e.Err)
}

func (e ApiError) WrapErr(err error) ApiError {
	e.Err = err.Error()
	return e
}

func (e ApiError) Error() string {
	return e.String()
}
