package database

type Pagination struct {
	Number, Size int
}

func (p Pagination) Offset() int {
	return (p.Number - 1) * p.Size
}

func (p Pagination) Limit() int {
	return p.Size
}
