package application_test

import (
	"context"
	"fmt"
	"testing"
	"time"

	"github.com/kittiphon/7solutions-backend/internal/application"
	"github.com/kittiphon/7solutions-backend/internal/domain"
)

// --- mock repository (in-memory, no MongoDB) ---

type mockRepo struct {
	users   map[string]*domain.User
	counter int
}

func newMockRepo() *mockRepo {
	return &mockRepo{users: make(map[string]*domain.User)}
}

func (m *mockRepo) Create(_ context.Context, user *domain.User) (*domain.User, error) {
	m.counter++
	u := *user
	u.ID = fmt.Sprintf("user-%d", m.counter)
	u.CreatedAt = time.Now().UTC()
	m.users[u.ID] = &u
	return &u, nil
}

func (m *mockRepo) FindByID(_ context.Context, id string) (*domain.User, error) {
	u, ok := m.users[id]
	if !ok {
		return nil, domain.ErrUserNotFound
	}
	return u, nil
}

func (m *mockRepo) FindByEmail(_ context.Context, email string) (*domain.User, error) {
	for _, u := range m.users {
		if u.Email == email {
			return u, nil
		}
	}
	return nil, domain.ErrUserNotFound
}

func (m *mockRepo) FindAll(_ context.Context) ([]*domain.User, error) {
	users := make([]*domain.User, 0, len(m.users))
	for _, u := range m.users {
		users = append(users, u)
	}
	return users, nil
}

func (m *mockRepo) Update(_ context.Context, id, name, email string) (*domain.User, error) {
	u, ok := m.users[id]
	if !ok {
		return nil, domain.ErrUserNotFound
	}
	u.Name = name
	u.Email = email
	return u, nil
}

func (m *mockRepo) Delete(_ context.Context, id string) error {
	if _, ok := m.users[id]; !ok {
		return domain.ErrUserNotFound
	}
	delete(m.users, id)
	return nil
}

func (m *mockRepo) Count(_ context.Context) (int64, error) {
	return int64(len(m.users)), nil
}

// --- helpers ---

func newSvc(t *testing.T) (*application.UserService, *mockRepo) {
	t.Helper()
	repo := newMockRepo()
	svc := application.NewUserService(repo, "test-secret-key", 24*time.Hour)
	return svc, repo
}

// --- tests ---

func TestRegister_Success(t *testing.T) {
	svc, _ := newSvc(t)
	ctx := context.Background()

	user, err := svc.Register(ctx, "Alice", "alice@example.com", "password123")
	if err != nil {
		t.Fatalf("Register() unexpected error: %v", err)
	}
	if user.ID == "" {
		t.Error("expected non-empty ID")
	}
	if user.Name != "Alice" {
		t.Errorf("Name: want Alice, got %s", user.Name)
	}
	if user.Password == "password123" {
		t.Error("password must be hashed, not stored as plaintext")
	}
}

func TestRegister_DuplicateEmail(t *testing.T) {
	svc, _ := newSvc(t)
	ctx := context.Background()

	svc.Register(ctx, "Alice", "alice@example.com", "pass1") //nolint
	_, err := svc.Register(ctx, "Bob", "alice@example.com", "pass2")

	if err != domain.ErrEmailAlreadyExists {
		t.Errorf("want ErrEmailAlreadyExists, got %v", err)
	}
}

func TestLogin_Success(t *testing.T) {
	svc, _ := newSvc(t)
	ctx := context.Background()

	svc.Register(ctx, "Alice", "alice@example.com", "password123") //nolint
	token, err := svc.Login(ctx, "alice@example.com", "password123")
	if err != nil {
		t.Fatalf("Login() unexpected error: %v", err)
	}
	if token == "" {
		t.Error("expected a non-empty JWT token")
	}
}

func TestLogin_WrongPassword(t *testing.T) {
	svc, _ := newSvc(t)
	ctx := context.Background()

	svc.Register(ctx, "Alice", "alice@example.com", "password123") //nolint
	_, err := svc.Login(ctx, "alice@example.com", "wrong")

	if err != domain.ErrInvalidCredentials {
		t.Errorf("want ErrInvalidCredentials, got %v", err)
	}
}

func TestLogin_UnknownEmail(t *testing.T) {
	svc, _ := newSvc(t)
	_, err := svc.Login(context.Background(), "ghost@example.com", "pass")

	if err != domain.ErrInvalidCredentials {
		t.Errorf("want ErrInvalidCredentials, got %v", err)
	}
}

func TestGetByID_Found(t *testing.T) {
	svc, _ := newSvc(t)
	ctx := context.Background()

	created, _ := svc.Register(ctx, "Alice", "alice@example.com", "pass")
	found, err := svc.GetByID(ctx, created.ID)
	if err != nil {
		t.Fatalf("GetByID() unexpected error: %v", err)
	}
	if found.Email != "alice@example.com" {
		t.Errorf("Email: want alice@example.com, got %s", found.Email)
	}
}

func TestGetByID_NotFound(t *testing.T) {
	svc, _ := newSvc(t)
	_, err := svc.GetByID(context.Background(), "nonexistent-id")

	if err != domain.ErrUserNotFound {
		t.Errorf("want ErrUserNotFound, got %v", err)
	}
}

func TestListAll(t *testing.T) {
	svc, _ := newSvc(t)
	ctx := context.Background()

	svc.Register(ctx, "Alice", "alice@example.com", "pass1") //nolint
	svc.Register(ctx, "Bob", "bob@example.com", "pass2")     //nolint

	users, err := svc.ListAll(ctx)
	if err != nil {
		t.Fatalf("ListAll() unexpected error: %v", err)
	}
	if len(users) != 2 {
		t.Errorf("want 2 users, got %d", len(users))
	}
}

func TestUpdate(t *testing.T) {
	svc, _ := newSvc(t)
	ctx := context.Background()

	created, _ := svc.Register(ctx, "Alice", "alice@example.com", "pass")
	updated, err := svc.Update(ctx, created.ID, "Alice Updated", "new@example.com")
	if err != nil {
		t.Fatalf("Update() unexpected error: %v", err)
	}
	if updated.Name != "Alice Updated" {
		t.Errorf("Name: want Alice Updated, got %s", updated.Name)
	}
	if updated.Email != "new@example.com" {
		t.Errorf("Email: want new@example.com, got %s", updated.Email)
	}
}

func TestDelete(t *testing.T) {
	svc, _ := newSvc(t)
	ctx := context.Background()

	created, _ := svc.Register(ctx, "Alice", "alice@example.com", "pass")

	if err := svc.Delete(ctx, created.ID); err != nil {
		t.Fatalf("Delete() unexpected error: %v", err)
	}

	_, err := svc.GetByID(ctx, created.ID)
	if err != domain.ErrUserNotFound {
		t.Errorf("want ErrUserNotFound after delete, got %v", err)
	}
}

func TestCount(t *testing.T) {
	svc, _ := newSvc(t)
	ctx := context.Background()

	svc.Register(ctx, "Alice", "alice@example.com", "pass1") //nolint
	svc.Register(ctx, "Bob", "bob@example.com", "pass2")     //nolint

	count, err := svc.Count(ctx)
	if err != nil {
		t.Fatalf("Count() unexpected error: %v", err)
	}
	if count != 2 {
		t.Errorf("want count 2, got %d", count)
	}
}

func TestValidateToken_Valid(t *testing.T) {
	svc, _ := newSvc(t)
	ctx := context.Background()

	created, _ := svc.Register(ctx, "Alice", "alice@example.com", "pass")
	token, _ := svc.Login(ctx, "alice@example.com", "pass")

	userID, err := svc.ValidateToken(token)
	if err != nil {
		t.Fatalf("ValidateToken() unexpected error: %v", err)
	}
	if userID != created.ID {
		t.Errorf("userID: want %s, got %s", created.ID, userID)
	}
}

func TestValidateToken_Invalid(t *testing.T) {
	svc, _ := newSvc(t)
	_, err := svc.ValidateToken("not-a-valid-token")

	if err == nil {
		t.Error("want error for invalid token, got nil")
	}
}
