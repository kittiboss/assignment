package httphandler

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/kittiphon/7solutions-backend/internal/application"
	"github.com/kittiphon/7solutions-backend/internal/domain"
)

const msgInternalError = "internal server error"

type handler struct {
	svc *application.UserService
}

func newHandler(svc *application.UserService) *handler {
	return &handler{svc: svc}
}

// POST /api/v1/auth/register
func (h *handler) register(c *gin.Context) {
	var req registerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respond(c, http.StatusBadRequest, err.Error())
		return
	}

	user, err := h.svc.Register(c.Request.Context(), req.Name, req.Email, req.Password)
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrEmailAlreadyExists):
			respond(c, http.StatusConflict, err.Error())
		default:
			respond(c, http.StatusInternalServerError, msgInternalError)
		}
		return
	}

	respond(c, http.StatusCreated, user)
}

// POST /api/v1/auth/login
func (h *handler) login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respond(c, http.StatusBadRequest, err.Error())
		return
	}

	token, err := h.svc.Login(c.Request.Context(), req.Email, req.Password)
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrInvalidCredentials):
			respond(c, http.StatusUnauthorized, err.Error())
		default:
			respond(c, http.StatusInternalServerError, msgInternalError)
		}
		return
	}

	respond(c, http.StatusOK, loginResponse{Token: token})
}

// GET /api/v1/users
func (h *handler) listUsers(c *gin.Context) {
	users, err := h.svc.ListAll(c.Request.Context())
	if err != nil {
		respond(c, http.StatusInternalServerError, msgInternalError)
		return
	}

	respond(c, http.StatusOK, users)
}

// GET /api/v1/users/:id
func (h *handler) getUser(c *gin.Context) {
	user, err := h.svc.GetByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrUserNotFound):
			respond(c, http.StatusNotFound, err.Error())
		default:
			respond(c, http.StatusInternalServerError, msgInternalError)
		}
		return
	}

	respond(c, http.StatusOK, user)
}

// PUT /api/v1/users/:id
func (h *handler) updateUser(c *gin.Context) {
	var req updateUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respond(c, http.StatusBadRequest, err.Error())
		return
	}

	user, err := h.svc.Update(c.Request.Context(), c.Param("id"), req.Name, req.Email)
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrUserNotFound):
			respond(c, http.StatusNotFound, err.Error())
		default:
			respond(c, http.StatusInternalServerError, msgInternalError)
		}
		return
	}

	respond(c, http.StatusOK, user)
}

// DELETE /api/v1/users/:id
func (h *handler) deleteUser(c *gin.Context) {
	if err := h.svc.Delete(c.Request.Context(), c.Param("id")); err != nil {
		switch {
		case errors.Is(err, domain.ErrUserNotFound):
			respond(c, http.StatusNotFound, err.Error())
		default:
			respond(c, http.StatusInternalServerError, msgInternalError)
		}
		return
	}

	respond(c, http.StatusOK, "user deleted")
}
