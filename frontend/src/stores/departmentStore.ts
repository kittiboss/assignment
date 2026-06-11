import { create } from 'zustand'
import type { DepartmentData } from '../types'

interface DepartmentState {
  status: 'idle' | 'loading' | 'error' | 'success'
  data: DepartmentData | null
  message: string | null
  fetchDepartments: () => Promise<void>
}

export const useDepartmentStore = create<DepartmentState>()((set, get) => ({
  status: 'idle',
  data: null,
  message: null,

  fetchDepartments: async () => {
    const { status } = get()
    if (status === 'loading' || status === 'success') return
    set({ status: 'loading', message: null })
    try {
      const res = await fetch('/api/users/department-summary')
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
      const data = (await res.json()) as DepartmentData
      set({ status: 'success', data })
    } catch (err) {
      set({ status: 'error', message: (err as Error).message })
    }
  },
}))
