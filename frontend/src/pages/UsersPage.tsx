import { useEffect } from 'react'
import { useAuthStore } from '../stores/authStore'
import { useUsersStore } from '../stores/usersStore'
import { AuthPanel } from '../components/AuthPanel'
import { UserTable } from '../components/UserTable'

export function UsersPage() {
  const token = useAuthStore((s) => s.token)
  const authError = useAuthStore((s) => s.error)
  const authLoading = useAuthStore((s) => s.loading)
  const login = useAuthStore((s) => s.login)
  const register = useAuthStore((s) => s.register)
  const logout = useAuthStore((s) => s.logout)

  const users = useUsersStore((s) => s.users)
  const usersLoading = useUsersStore((s) => s.loading)
  const usersError = useUsersStore((s) => s.error)
  const fetchUsers = useUsersStore((s) => s.fetchUsers)
  const updateUser = useUsersStore((s) => s.updateUser)
  const deleteUser = useUsersStore((s) => s.deleteUser)
  const createUser = useUsersStore((s) => s.createUser)
  const getUser = useUsersStore((s) => s.getUser)

  useEffect(() => {
    fetchUsers()
  }, [token, fetchUsers])

  if (!token) {
    return (
      <AuthPanel
        onLogin={login}
        onRegister={register}
        loading={authLoading}
        error={authError}
      />
    )
  }

  return (
    <UserTable
      users={users}
      loading={usersLoading}
      error={usersError}
      onUpdate={updateUser}
      onDelete={deleteUser}
      onCreate={createUser}
      onView={getUser}
      onLogout={logout}
    />
  )
}
