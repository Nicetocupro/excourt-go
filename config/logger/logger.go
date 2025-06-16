package logger

import (
	"excourt/config"
	"io"
	"os"
	"time"

	"github.com/natefinch/lumberjack"
	log "github.com/sirupsen/logrus"
	"go.uber.org/zap/zapcore"
)

type Config struct {
	Env string
}

func InitLogger() {
	// log
	log.SetLevel(config.LogLevel())
	log.SetFormatter(&log.TextFormatter{TimestampFormat: time.RFC3339})
	c := config.GetConf().Service
	asyncWriter := &zapcore.BufferedWriteSyncer{
		WS: zapcore.AddSync(&lumberjack.Logger{
			Filename:   c.LogFileName,
			MaxSize:    c.LogMaxSize,
			MaxBackups: c.LogMaxBackups,
			MaxAge:     c.LogMaxAge,
		}),
		FlushInterval: time.Millisecond * 200,
	}
	w := io.MultiWriter(os.Stdout, asyncWriter)
	log.SetOutput(w)
	log.WithField("File", c.LogFileName).
		WithField("Level", c.LogLevel).
		Info("logger init done")
}
