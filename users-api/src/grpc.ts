import {
  Server,
  ServerCredentials,
  loadPackageDefinition,
  status,
} from '@grpc/grpc-js'
import type {
  ServiceClientConstructor,
  ServiceDefinition,
  ServerUnaryCall,
  ServerErrorResponse,
  sendUnaryData,
} from '@grpc/grpc-js'
import { loadSync } from '@grpc/proto-loader'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import type { ApiUser, TransformedResult } from './types.js'
import { transformUsers } from './transform.js'
import { MemoryCache } from './cache.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PROTO_PATH = join(__dirname, '../proto/users.proto')
const CACHE_TTL_MS = 5 * 60 * 1000

type SummaryResponse = { departments: TransformedResult }

export function startGrpcServer(
  port: number,
  fetchFn: () => Promise<ApiUser[]>,
): void {
  const packageDef = loadSync(PROTO_PATH, {
    keepCase: false,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  })

  const grpcObject = loadPackageDefinition(packageDef)
  const usersPackage = grpcObject.users as Record<
    string,
    ServiceClientConstructor
  >
  const serviceDefinition: ServiceDefinition = usersPackage.UsersService.service

  const cache = new MemoryCache<TransformedResult>(CACHE_TTL_MS)

  async function getDepartmentSummary(
    _call: ServerUnaryCall<unknown, SummaryResponse>,
    callback: sendUnaryData<SummaryResponse>,
  ): Promise<void> {
    try {
      let data = cache.get('data')
      if (!data) {
        const users = await fetchFn()
        data = transformUsers(users)
        cache.set('data', data)
      }
      callback(null, { departments: data })
    } catch (err) {
      const grpcErr = new Error(
        err instanceof Error
          ? err.message
          : 'failed to build department summary',
      ) as ServerErrorResponse
      grpcErr.code = status.INTERNAL
      callback(grpcErr)
    }
  }

  const server = new Server()
  server.addService(serviceDefinition, { getDepartmentSummary })

  server.bindAsync(
    `0.0.0.0:${port}`,
    ServerCredentials.createInsecure(),
    (err, boundPort) => {
      if (err) {
        console.error('gRPC server failed to start:', err)
        return
      }
      console.log(`gRPC server listening on port ${boundPort}`)
    },
  )
}
