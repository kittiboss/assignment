package main

import (
	"context"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"

	"github.com/kittiphon/7solutions-backend/config"
	"github.com/kittiphon/7solutions-backend/internal/application"
	"github.com/kittiphon/7solutions-backend/internal/infrastructure/httphandler"
	"github.com/kittiphon/7solutions-backend/internal/infrastructure/mongodb"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		slog.Error("config error", "err", err)
		os.Exit(1)
	}

	// --- MongoDB connection ---
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	client, err := mongo.Connect(ctx, options.Client().ApplyURI(cfg.MongoURI))
	if err != nil {
		slog.Error("mongodb connect failed", "err", err)
		os.Exit(1)
	}
	if err := client.Ping(ctx, nil); err != nil {
		slog.Error("mongodb ping failed", "err", err)
		os.Exit(1)
	}
	slog.Info("connected to mongodb", "db", cfg.MongoDBName)

	db := client.Database(cfg.MongoDBName)
	if err := mongodb.EnsureIndexes(ctx, db); err != nil {
		slog.Error("failed to create indexes", "err", err)
		os.Exit(1)
	}

	// --- Wire up layers ---
	repo := mongodb.NewUserRepository(db)
	svc := application.NewUserService(repo, cfg.JWTSecret, cfg.JWTExpiry)

	// --- Background goroutine: log total user count every 10 seconds ---
	bgCtx, bgCancel := context.WithCancel(context.Background())
	defer bgCancel()
	go runUserCountLogger(bgCtx, svc)

	// --- HTTP server ---
	srv := httphandler.NewServer(":"+cfg.HTTPPort, svc)

	go func() {
		slog.Info("server started", "port", cfg.HTTPPort)
		if err := srv.Start(); err != nil && err != http.ErrServerClosed {
			slog.Error("server error", "err", err)
			os.Exit(1)
		}
	}()

	// --- Graceful shutdown on SIGINT / SIGTERM ---
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	slog.Info("shutdown signal received")

	bgCancel() // stop background goroutine

	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer shutdownCancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		slog.Error("server shutdown error", "err", err)
	}

	disconnectCtx, disconnectCancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer disconnectCancel()
	if err := client.Disconnect(disconnectCtx); err != nil {
		slog.Error("mongodb disconnect error", "err", err)
	}

	slog.Info("server stopped cleanly")
}

// runUserCountLogger logs the total user count every 10 seconds until ctx is cancelled.
func runUserCountLogger(ctx context.Context, svc *application.UserService) {
	ticker := time.NewTicker(10 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			countCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
			count, err := svc.Count(countCtx)
			cancel()
			if err != nil {
				slog.Error("user count failed", "err", err)
				continue
			}
			slog.Info("user count", "total", count)
		case <-ctx.Done():
			slog.Info("user count logger stopped")
			return
		}
	}
}
