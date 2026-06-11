package httphandler

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

// status describes the outcome of a request in a machine- and human-readable form.
type status struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
}

// apiResponse is the standard envelope wrapping every API response.
//
//	{
//	  "status": { "code": 200, "message": "OK" },
//	  "data": { ... }
//	}
type apiResponse struct {
	Status status `json:"status"`
	Data   any    `json:"data"`
}

// respond writes a standard envelope with the given status code and payload.
// The status message is derived from the HTTP status text.
func respond(c *gin.Context, code int, data any) {
	c.JSON(code, apiResponse{
		Status: status{Code: code, Message: http.StatusText(code)},
		Data:   data,
	})
}

// abort writes a standard envelope and stops the middleware chain. Use for
// errors raised before the handler runs (e.g. authentication failures).
func abort(c *gin.Context, code int, data any) {
	c.AbortWithStatusJSON(code, apiResponse{
		Status: status{Code: code, Message: http.StatusText(code)},
		Data:   data,
	})
}
