package v1

import (
	"net/http"

	"github.com/labstack/echo/v4"
)

type ApiError struct {
	Code int
	Err  string
}

type GenericErr struct {
	StatusCode int
	Err        string
}

var (
	ErrNotRegister    = NewApiError(10000, "student not registered")
	ErrStudentExists  = NewApiError(10001, "student already exists")
	ErrMissingFields  = NewApiError(10002, "missing required fields")
	ErrRegisterFailed = NewApiError(10003, "failed to register student")
	BadRequest        = NewGenericError(http.StatusBadRequest, "bad request")
	InnerError        = NewGenericError(http.StatusInternalServerError, "inner error")
)

func HTTPErrorHandler(err error, ctx echo.Context) {
	if err, ok := err.(ApiError); ok {
		ctx.JSON(http.StatusOK, CommonResponse{
			Ecode: err.Code,
			Msg:   err.String(),
		})
		return
	}
	if err, ok := err.(GenericErr); ok {
		ctx.JSON(err.StatusCode, CommonResponse{
			Ecode: -1,
			Msg:   err.String(),
		})
		return
	}
	ctx.JSON(http.StatusInternalServerError, CommonResponse{
		Ecode: -1,
		Msg:   err.Error(),
	})
	return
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
	return ApiError{Err: msg, Code: code}
}

func (e ApiError) String() string {
	return e.Err
}

func (e ApiError) WrapErr(err error) ApiError {
	e.Err = err.Error()
	return e
}

func (e ApiError) Error() string {
	return e.String()
}
