package config

import (
	"errors"
	"fmt"
	"os"
	"time"
)

type Config struct {
	MongoURI    string
	MongoDBName string
	JWTSecret   string
	JWTExpiry   time.Duration
	HTTPPort    string
}

func Load() (Config, error) {
	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		return Config{}, errors.New("JWT_SECRET is required")
	}

	expiry := 24 * time.Hour
	if v := os.Getenv("JWT_EXPIRY"); v != "" {
		d, err := time.ParseDuration(v)
		if err != nil {
			return Config{}, fmt.Errorf("invalid JWT_EXPIRY %q: %w", v, err)
		}
		expiry = d
	}

	return Config{
		MongoURI:    getEnv("MONGO_URI", "mongodb://localhost:27017"),
		MongoDBName: getEnv("MONGO_DB_NAME", "userdb"),
		JWTSecret:   secret,
		JWTExpiry:   expiry,
		HTTPPort:    getEnv("PORT", "8080"),
	}, nil
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
