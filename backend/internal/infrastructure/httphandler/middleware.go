package httphandler

import (
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"github.com/kittiphon/7solutions-backend/internal/application"
)

const ctxUserID = "userID"

// loggingMiddleware logs HTTP method, path, status, and execution time for every request.
func loggingMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()
		c.Next()
		attrs := []any{
			"method", c.Request.Method,
			"path", c.Request.URL.Path,
			"status", c.Writer.Status(),
			"latency", time.Since(start).String(),
			"ip", c.ClientIP(),
		}

		if uid, ok := c.Get(ctxUserID); ok {
			attrs = append(attrs, "user_id", uid)
		}
		slog.Info("request", attrs...)
	}
}

// jwtMiddleware validates the Bearer token and injects the user ID into the context.
func jwtMiddleware(svc *application.UserService) gin.HandlerFunc {
	return func(c *gin.Context) {
		header := c.GetHeader("Authorization")
		if !strings.HasPrefix(header, "Bearer ") {
			abort(c, http.StatusUnauthorized, "missing or malformed Authorization header")
			return
		}

		userID, err := svc.ValidateToken(strings.TrimPrefix(header, "Bearer "))
		if err != nil {
			abort(c, http.StatusUnauthorized, "invalid or expired token")
			return
		}

		c.Set(ctxUserID, userID)
		c.Next()
	}
}
