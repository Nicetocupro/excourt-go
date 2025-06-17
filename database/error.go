package database

import "fmt"

type BizError struct {
	Err string
}

func NewBizError(f string, args ...any) BizError {
	return BizError{Err: fmt.Sprintf(f, args...)}
}

func (e BizError) String() string {
	return e.Err
}

func (e BizError) Error() string {
	return e.String()
}
