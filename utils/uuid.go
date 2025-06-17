package utils

import (
	"encoding/hex"

	"github.com/google/uuid"
)

// UUID 生成一个8位的短UUID
func UUID() string {
	// 生成 v4 版本的随机 UUID
	u := uuid.New()
	return hex.EncodeToString(u[:])
}
