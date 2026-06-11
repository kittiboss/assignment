package httphandler

import (
	"context"
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/kittiphon/7solutions-backend/internal/application"
)

// Server wraps the standard net/http server for lifecycle management.
type Server struct {
	inner *http.Server
}

// NewServer wires up all routes and middleware, returning a ready-to-start Server.
func NewServer(addr string, svc *application.UserService) *Server {
	gin.SetMode(gin.ReleaseMode)
	r := gin.New()
	r.Use(loggingMiddleware(), gin.Recovery())

	h := newHandler(svc)

	// Public endpoints
	auth := r.Group("/api/v1/auth")
	{
		auth.POST("/register", h.register)
		auth.POST("/login", h.login)
	}

	// Protected endpoints — require a valid JWT
	users := r.Group("/api/v1/users", jwtMiddleware(svc))
	{
		users.GET("", h.listUsers)
		users.GET("/:id", h.getUser)
		users.PUT("/:id", h.updateUser)
		users.DELETE("/:id", h.deleteUser)
	}

	return &Server{inner: &http.Server{Addr: addr, Handler: r}}
}

func (s *Server) Start() error {
	return s.inner.ListenAndServe()
}

// Shutdown drains in-flight requests before closing.
func (s *Server) Shutdown(ctx context.Context) error {
	return s.inner.Shutdown(ctx)
}
