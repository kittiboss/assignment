import { create } from 'zustand'
import { errorMessage, unwrap } from '../api'

const TOKEN_KEY = 'auth_token'
const BASE = '/backend/api/v1'

interface AuthState {
  token: string | null
  error: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
}

export const useAuthStore = create<AuthState>()((set) => ({
  token: localStorage.getItem(TOKEN_KEY),
  error: null,
  loading: false,

  login: async (email, password) => {
    set({ loading: true, error: null })
    try {
      const res = await fetch(`${BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!res.ok) {
        throw new Error(await errorMessage(res, 'Login failed'))
      }
      const { token } = await unwrap<{ token: string }>(res)
      localStorage.setItem(TOKEN_KEY, token)
      set({ token })
    } catch (err) {
      set({ error: (err as Error).message })
    } finally {
      set({ loading: false })
    }
  },

  register: async (name, email, password) => {
    set({ loading: true, error: null })
    try {
      const res = await fetch(`${BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      })
      if (!res.ok) {
        throw new Error(await errorMessage(res, 'Registration failed'))
      }
      const loginRes = await fetch(`${BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!loginRes.ok) throw new Error('Auto-login after registration failed')
      const { token } = await unwrap<{ token: string }>(loginRes)
      localStorage.setItem(TOKEN_KEY, token)
      set({ token })
    } catch (err) {
      set({ error: (err as Error).message })
    } finally {
      set({ loading: false })
    }
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY)
    set({ token: null })
  },
}))
