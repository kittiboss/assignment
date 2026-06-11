import { describe, it, expect, vi, beforeEach } from 'vitest'
import { buildServer } from '../src/server.js'
import type { ApiUser } from '../src/types.js'

function makeUser(overrides: Partial<ApiUser> = {}): ApiUser {
  return {
    id: 1,
    firstName: 'Alice',
    lastName: 'Smith',
    age: 30,
    gender: 'female',
    hair: { color: 'Brown', type: 'Straight' },
    address: { postalCode: '10001' },
    company: { department: 'Engineering' },
    ...overrides,
  }
}

const mockFetch = vi.fn<() => Promise<ApiUser[]>>()

describe('GET /users/department-summary', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it('returns 200 with transformed data grouped by department', async () => {
    mockFetch.mockResolvedValue([
      makeUser({
        id: 1,
        gender: 'female',
        company: { department: 'Engineering' },
      }),
      makeUser({
        id: 2,
        gender: 'male',
        company: { department: 'Engineering' },
      }),
      makeUser({
        id: 3,
        gender: 'female',
        company: { department: 'Marketing' },
      }),
    ])

    const app = await buildServer(mockFetch)
    const res = await app.inject({
      method: 'GET',
      url: '/users/department-summary',
    })

    expect(res.statusCode).toBe(200)
    const body = res.json<Record<string, { male: number; female: number }>>()
    expect(body['Engineering'].male).toBe(1)
    expect(body['Engineering'].female).toBe(1)
    expect(body['Marketing'].female).toBe(1)
  })

  it('calls fetchFn only once per server instance (cache hit on second request)', async () => {
    mockFetch.mockResolvedValue([makeUser()])

    const app = await buildServer(mockFetch)
    await app.inject({ method: 'GET', url: '/users/department-summary' })
    await app.inject({ method: 'GET', url: '/users/department-summary' })

    expect(mockFetch).toHaveBeenCalledTimes(1)
  })

  it('returns correct ageRange for a department', async () => {
    mockFetch.mockResolvedValue([
      makeUser({ id: 1, age: 20 }),
      makeUser({ id: 2, age: 45 }),
    ])

    const app = await buildServer(mockFetch)
    const res = await app.inject({
      method: 'GET',
      url: '/users/department-summary',
    })
    const body = res.json<Record<string, { ageRange: string }>>()

    expect(body['Engineering'].ageRange).toBe('20-45')
  })

  it('returns 500 when fetchFn throws', async () => {
    mockFetch.mockRejectedValue(new Error('network error'))

    const app = await buildServer(mockFetch)
    const res = await app.inject({
      method: 'GET',
      url: '/users/department-summary',
    })

    expect(res.statusCode).toBe(500)
  })
})
