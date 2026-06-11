import { describe, it, expect } from 'vitest'
import { transformUsers } from '../src/transform.js'
import type { ApiUser } from '../src/types.js'

function makeUser(overrides: Partial<ApiUser> = {}): ApiUser {
  return {
    id: 1,
    firstName: 'Terry',
    lastName: 'Medhurst',
    age: 50,
    gender: 'male',
    hair: { color: 'Black', type: 'Strands' },
    address: { postalCode: '20020' },
    company: { department: 'Engineering' },
    ...overrides,
  }
}

describe('transformUsers', () => {
  it('returns empty object for empty input', () => {
    expect(transformUsers([])).toEqual({})
  })

  it('groups users into separate departments', () => {
    const users = [
      makeUser({ company: { department: 'Engineering' } }),
      makeUser({ id: 2, company: { department: 'Marketing' } }),
    ]
    const result = transformUsers(users)
    expect(Object.keys(result).sort()).toEqual(['Engineering', 'Marketing'])
  })

  it('counts male and female users per department', () => {
    const users = [
      makeUser({ gender: 'male' }),
      makeUser({ id: 2, gender: 'female' }),
      makeUser({ id: 3, gender: 'male' }),
    ]
    const { Engineering } = transformUsers(users)
    expect(Engineering.male).toBe(2)
    expect(Engineering.female).toBe(1)
  })

  it('computes ageRange as "min-max"', () => {
    const users = [
      makeUser({ age: 40 }),
      makeUser({ id: 2, age: 25 }),
      makeUser({ id: 3, age: 33 }),
    ]
    expect(transformUsers(users)['Engineering'].ageRange).toBe('25-40')
  })

  it('ageRange is exact when only one user in department', () => {
    const users = [makeUser({ age: 30 })]
    expect(transformUsers(users)['Engineering'].ageRange).toBe('30-30')
  })

  it('aggregates hair color counts', () => {
    const users = [
      makeUser({ hair: { color: 'Black', type: '' } }),
      makeUser({ id: 2, hair: { color: 'Blond', type: '' } }),
      makeUser({ id: 3, hair: { color: 'Black', type: '' } }),
    ]
    expect(transformUsers(users)['Engineering'].hair).toEqual({
      Black: 2,
      Blond: 1,
    })
  })

  it('builds addressUser map as "firstNamelastName": postalCode', () => {
    const users = [
      makeUser({
        firstName: 'Terry',
        lastName: 'Medhurst',
        address: { postalCode: '20020' },
      }),
      makeUser({
        id: 2,
        firstName: 'John',
        lastName: 'Doe',
        address: { postalCode: '10001' },
      }),
    ]
    expect(transformUsers(users)['Engineering'].addressUser).toEqual({
      TerryMedhurst: '20020',
      JohnDoe: '10001',
    })
  })

  it('does not mix data across departments', () => {
    const users = [
      makeUser({
        id: 1,
        gender: 'male',
        age: 30,
        company: { department: 'Engineering' },
      }),
      makeUser({
        id: 2,
        gender: 'female',
        age: 50,
        company: { department: 'Marketing' },
      }),
    ]
    const result = transformUsers(users)
    expect(result['Engineering'].male).toBe(1)
    expect(result['Engineering'].female).toBe(0)
    expect(result['Marketing'].male).toBe(0)
    expect(result['Marketing'].female).toBe(1)
    expect(result['Engineering'].ageRange).toBe('30-30')
    expect(result['Marketing'].ageRange).toBe('50-50')
  })
})
