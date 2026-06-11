// --- Raw API shape (only the fields we actually use) ---

export interface ApiUser {
  id: number
  firstName: string
  lastName: string
  age: number
  gender: 'male' | 'female'
  hair: {
    color: string
    type: string
  }
  address: {
    postalCode: string
  }
  company: {
    department: string
  }
}

export interface ApiResponse {
  users: ApiUser[]
  total: number
  skip: number
  limit: number
}

// --- Transformed output shape ---

export interface DepartmentSummary {
  male: number
  female: number
  ageRange: string
  hair: Record<string, number>
  addressUser: Record<string, string>
}

export type TransformedResult = Record<string, DepartmentSummary>
