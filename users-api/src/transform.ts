import type { ApiUser, DepartmentSummary, TransformedResult } from './types.js'

// Tracks min/max age numerically before they collapse into the "min-max" string.
interface DeptAccumulator extends Omit<DepartmentSummary, 'ageRange'> {
  minAge: number
  maxAge: number
}

export function transformUsers(users: ApiUser[]): TransformedResult {
  const accumulators = new Map<string, DeptAccumulator>()

  for (const user of users) {
    const dept = user.company.department

    if (!accumulators.has(dept)) {
      accumulators.set(dept, {
        male: 0,
        female: 0,
        minAge: Infinity,
        maxAge: -Infinity,
        hair: Object.create(null),
        addressUser: Object.create(null),
      })
    }

    const acc = accumulators.get(dept)!

    if (user.gender === 'male') acc.male++
    else if (user.gender === 'female') acc.female++

    if (user.age < acc.minAge) acc.minAge = user.age
    if (user.age > acc.maxAge) acc.maxAge = user.age

    acc.hair[user.hair.color] = (acc.hair[user.hair.color] ?? 0) + 1
    acc.addressUser[`${user.firstName}${user.lastName}`] =
      user.address.postalCode
  }

  const result: TransformedResult = Object.create(null)
  for (const [dept, acc] of accumulators) {
    result[dept] = {
      male: acc.male,
      female: acc.female,
      ageRange: `${acc.minAge}-${acc.maxAge}`,
      hair: acc.hair,
      addressUser: acc.addressUser,
    }
  }

  return result
}
