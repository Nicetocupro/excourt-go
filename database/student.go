package database

type Student struct {
	Model
	ID         string  `gorm:"primaryKey;size:10"` // 学生学号
	Name       string  `gorm:"size:50;not null"`   // 学生姓名
	Phone      *string `gorm:"size:50"`            // 学生电话
	Password   string  `gorm:"size:64;not null"`   // 学生密码
	ProfileURL string  `gorm:"size:255"`           // 学生头像图片url
	Nickname   string  `gorm:"size:255;not null"`  // 学生昵称
	Credit     int     `gorm:"default:100"`        // 学生信用分
	Level      int     // 学生等级
	Status     int     // 学生状态
}

func RegisterStudent(student *Student) error {
	result := DB.Create(student)
	return result.Error
}

func GetStudentByID(id string) (*Student, error) {
	var student Student
	result := DB.Where("id = ?", id).First(&student)
	if result.Error != nil {
		return nil, result.Error
	}
	return &student, nil
}
