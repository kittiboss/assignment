import type { FastifyInstance } from 'fastify'
import { transformUsers } from './transform.js'
import { MemoryCache } from './cache.js'
import type { ApiUser, TransformedResult } from './types.js'

const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes

export interface RoutesOptions {
  fetchFn: () => Promise<ApiUser[]>
}

export async function usersRoutes(
  app: FastifyInstance,
  { fetchFn }: RoutesOptions,
): Promise<void> {
  // Cache is scoped to this plugin instance — each buildServer() gets its own cache.
  const cache = new MemoryCache<TransformedResult>(CACHE_TTL_MS)

  app.get('/users/department-summary', async (_req, reply) => {
    const cached = cache.get('data')
    if (cached) return reply.send(cached)

    const users = await fetchFn()
    const result = transformUsers(users)
    cache.set('data', result)

    return reply.send(result)
  })
}
