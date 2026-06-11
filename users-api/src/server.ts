import { fileURLToPath } from 'url'
import Fastify from 'fastify'
import { usersRoutes } from './routes.js'
import { fetchAllUsers } from './fetchUsers.js'
import { startGrpcServer } from './grpc.js'
import type { ApiUser } from './types.js'

export async function buildServer(
  fetchFn: () => Promise<ApiUser[]> = fetchAllUsers,
) {
  const app = Fastify({ logger: true })
  await app.register(usersRoutes, { fetchFn })
  return app
}

// Run only when this file is the process entry point.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const HTTP_PORT = Number(process.env.PORT ?? 3001)
  const GRPC_PORT = process.env.GRPC_PORT ? Number(process.env.GRPC_PORT) : null

  const app = await buildServer()
  await app.listen({ port: HTTP_PORT, host: '0.0.0.0' })

  if (GRPC_PORT) {
    startGrpcServer(GRPC_PORT, fetchAllUsers)
  }
}
