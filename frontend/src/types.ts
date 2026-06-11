export type ItemType = 'Fruit' | 'Vegetable'

export interface Item {
  id: string
  type: ItemType
  name: string
}

export interface DepartmentSummary {
  male: number
  female: number
  ageRange: string
  hair: Record<string, number>
  addressUser: Record<string, string>
}

export type DepartmentData = Record<string, DepartmentSummary>

export interface BackendUser {
  id: string
  name: string
  email: string
  created_at: string
}

export interface ApiResponse<T> {
  status: { code: number; message: string }
  data: T
}
