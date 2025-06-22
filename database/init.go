package database

import (
	"fmt"
	"os"

	log "github.com/sirupsen/logrus"
	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/schema"
)

var (
	DB  *gorm.DB
	err error
)

const dsn = "%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local"

func init() {
	dsn := fmt.Sprintf(
		dsn,
		os.Getenv("DB_USER"),
		os.Getenv("DB_PASSWORD"),
		os.Getenv("DB_HOST"),
		os.Getenv("DB_PORT"),
		os.Getenv("DB_NAME"),
	)
	// log.Info("User Service: Mysql DSN: ", dsn)

	DB, err = gorm.Open(mysql.Open(dsn),
		&gorm.Config{
			PrepareStmt:            true,
			SkipDefaultTransaction: true,
			TranslateError:         true,
			NamingStrategy: schema.NamingStrategy{
				SingularTable: true,
			},
		},
	)
	if err != nil {
		log.Fatal(err)
	}

	err = DB.AutoMigrate(
		&Student{},
		&CourtRecord{},
		&CourtExchangeRequest{},
		&CourtOfferRequest{},
		&Chat{},
		&Message{},
		&LostAndFound{},
	)
	if err != nil {
		log.Fatal(err)
	}

	log.WithField("DB", os.Getenv("DB_NAME")).
		Info("database service init done")
}
