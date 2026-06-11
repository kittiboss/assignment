package httphandler

type registerRequest struct {
	Name     string `json:"name"     binding:"required,min=1"`
	Email    string `json:"email"    binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
}

type loginRequest struct {
	Email    string `json:"email"    binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type updateUserRequest struct {
	Name  string `json:"name"  binding:"required,min=1"`
	Email string `json:"email" binding:"required,email"`
}

type loginResponse struct {
	Token string `json:"token"`
}
