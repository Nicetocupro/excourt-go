package config

import (
	"io"
	"os"
	"path/filepath"
	"sync"

	log "github.com/sirupsen/logrus"
	"gopkg.in/validator.v2"
	"gopkg.in/yaml.v2"
)

// GetConf gets configuration instance
func GetConf() *Config {
	once.Do(initConf)
	return conf
}

var (
	conf *Config
	once sync.Once
)

type Config struct {
	Env     string
	Service Service `yaml:"service"`
}

type Service struct {
	Name          string `yaml:"service"`
	LogLevel      string `yaml:"log_level"`
	LogFileName   string `yaml:"log_file_name"`
	LogMaxSize    int    `yaml:"log_max_size"`                  // in MB
	LogMaxAge     int    `yaml:"log_max_age"`                   // in days
	LogMaxBackups int    `yaml:"log_max_backups"`               // number of backups to keep
	JWTSecret     string `yaml:"jwt_secret" validate:"nonzero"` // JWT signing secret
}

func initConf() {
	const prefix = "config"
	const file = "conf.yaml"
	confFileRelPath := filepath.Join(prefix, filepath.Join(GetEnv(), file))
	f, err := os.Open(confFileRelPath)
	if err != nil {
		panic(err)
	}
	content, err := io.ReadAll(f)
	if err != nil {
		panic(err)
	}
	conf = new(Config)
	err = yaml.Unmarshal(content, conf)
	if err != nil {
		log.Errorf("parse yaml error - %v", err)
		panic(err)
	}
	if err := validator.Validate(conf); err != nil {
		log.Errorf("validate config error - %v", err)
		panic(err)
	}
	conf.Env = GetEnv()
}

func GetEnv() string {
	e := os.Getenv("GO_ENV")
	if len(e) == 0 {
		return "test"
	}
	return e
}

func LogLevel() log.Level {
	level := GetConf().Service.LogLevel
	switch level {
	case "trace":
		return log.TraceLevel
	case "debug":
		return log.DebugLevel
	case "info":
		return log.InfoLevel
	case "warn":
		return log.WarnLevel
	case "error":
		return log.ErrorLevel
	case "fatal":
		return log.FatalLevel
	default:
		return log.InfoLevel
	}
}
