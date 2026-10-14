package database

import (
	"gsec-soc-platform/api-engine/internal/models"
)

// DayStats almacena métricas analíticas agregadas para un día específico.
type DayStats struct {
	TotalEvents  int64
	TotalBytesMB float64
	FailedLogins int
	TopEvents    []models.LogEvent
}
