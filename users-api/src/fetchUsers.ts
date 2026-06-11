import type { ApiResponse, ApiUser } from './types.js'

const BASE_URL = 'https://dummyjson.com/users'
const PAGE_SIZE = 100
// Only pull the fields the transform actually needs — reduces payload size.
const SELECT_FIELDS = 'firstName,lastName,age,gender,hair,address,company'

async function fetchPage(limit: number, skip: number): Promise<ApiResponse> {
  const url = `${BASE_URL}?limit=${limit}&skip=${skip}&select=${SELECT_FIELDS}`
  const res = await fetch(url)
  if (!res.ok)
    throw new Error(`dummyjson responded ${res.status}: ${res.statusText}`)
  return res.json() as Promise<ApiResponse>
}

// Fetch page 1 to learn the total, then request the remaining pages in parallel.
export async function fetchAllUsers(): Promise<ApiUser[]> {
  const firstPage = await fetchPage(PAGE_SIZE, 0)
  const { users, total } = firstPage

  if (total <= PAGE_SIZE) return users

  const remainingCount = Math.ceil((total - PAGE_SIZE) / PAGE_SIZE)
  const pages = await Promise.all(
    Array.from({ length: remainingCount }, (_, i) =>
      fetchPage(PAGE_SIZE, (i + 1) * PAGE_SIZE).then((r) => r.users),
    ),
  )

  return [...users, ...pages.flat()]
}
