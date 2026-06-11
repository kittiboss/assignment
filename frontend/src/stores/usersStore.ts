import { create } from 'zustand'
import type { BackendUser } from '../types'
import { errorMessage, unwrap } from '../api'
import { useAuthStore } from './authStore'

const BASE = '/backend/api/v1'

function authHeaders(token: string) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

interface UsersState {
  users: BackendUser[]
  loading: boolean
  error: string | null
  fetchUsers: () => Promise<void>
  updateUser: (id: string, name: string, email: string) => Promise<void>
  deleteUser: (id: string) => Promise<void>
  createUser: (name: string, email: string, password: string) => Promise<void>
  getUser: (id: string) => Promise<BackendUser>
}

export const useUsersStore = create<UsersState>()((set, get) => ({
  users: [],
  loading: false,
  error: null,

  fetchUsers: async () => {
    const { token, logout } = useAuthStore.getState()
    if (!token) {
      set({ users: [] })
      return
    }
    set({ loading: true, error: null })
    try {
      const res = await fetch(`${BASE}/users`, { headers: authHeaders(token) })
      if (res.status === 401) {
        logout()
        return
      }
      if (!res.ok) throw new Error('Failed to fetch users')
      const data = await unwrap<BackendUser[]>(res)
      set({ users: data ?? [] })
    } catch (err) {
      set({ error: (err as Error).message })
    } finally {
      set({ loading: false })
    }
  },

  updateUser: async (id, name, email) => {
    const { token, logout } = useAuthStore.getState()
    if (!token) return
    const res = await fetch(`${BASE}/users/${id}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify({ name, email }),
    })
    if (res.status === 401) {
      logout()
      return
    }
    if (!res.ok) {
      throw new Error(await errorMessage(res, 'Update failed'))
    }
    await get().fetchUsers()
  },

  deleteUser: async (id) => {
    const { token, logout } = useAuthStore.getState()
    if (!token) return
    const res = await fetch(`${BASE}/users/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    })
    if (res.status === 401) {
      logout()
      return
    }
    if (!res.ok) {
      throw new Error(await errorMessage(res, 'Delete failed'))
    }
    set((state) => ({ users: state.users.filter((u) => u.id !== id) }))
  },

  createUser: async (name, email, password) => {
    const res = await fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    })
    if (!res.ok) {
      throw new Error(await errorMessage(res, 'Create failed'))
    }
    await get().fetchUsers()
  },

  getUser: async (id) => {
    const { token, logout } = useAuthStore.getState()
    if (!token) throw new Error('Not authenticated')
    const res = await fetch(`${BASE}/users/${id}`, {
      headers: authHeaders(token),
    })
    if (res.status === 401) {
      logout()
      throw new Error('Unauthorized')
    }
    if (!res.ok) throw new Error('Failed to fetch user')
    return unwrap<BackendUser>(res)
  },
}))
