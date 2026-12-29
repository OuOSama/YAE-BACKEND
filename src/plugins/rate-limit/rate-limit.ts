import { Elysia } from 'elysia'

import REDIS_FIXED_WINDOW_LUA from '@/plugins//rate-limit/redisFixedWindow.lua' with { type: 'text' }
import { yaeLoggerPlugin } from '@/plugins/logger'

export interface RateLimitResult {
	success: boolean
	limit: number
	remaining: number
	reset: number
}

export interface RateLimiter {
	limit(identifier: string): Promise<RateLimitResult>
}

export interface RedisEvalClient {
	send(command: string, args: readonly (string | number)[]): Promise<unknown>
}

export interface RateLimitPluginOptions {
	limiter?: RateLimiter
	max?: number
	windowMs?: number
	prefix?: string
	resolveUserId?: (request: Request) => Promise<string | null | undefined>
}

export const DEFAULT_RATE_LIMIT_MAX = 30
export const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000
const DEFAULT_PREFIX = 'yae:ratelimit'

export function createInMemoryRateLimiter(
	max: number = DEFAULT_RATE_LIMIT_MAX,
	windowMs: number = DEFAULT_RATE_LIMIT_WINDOW_MS,
): RateLimiter {
	const store = new Map<string, { count: number; reset: number }>()

	const cleanupTimer = setInterval(() => {
		const now = Date.now()
		for (const [key, entry] of store) {
			if (entry.reset <= now) store.delete(key)
		}
	}, windowMs)
	cleanupTimer.unref()

	return {
		async limit(identifier: string): Promise<RateLimitResult> {
			const now = Date.now()
			const current = store.get(identifier)

			if (!current || current.reset <= now) {
				const reset = now + windowMs
				store.set(identifier, { count: 1, reset })
				return { success: true, limit: max, remaining: max - 1, reset }
			}

			if (current.count >= max) {
				return { success: false, limit: max, remaining: 0, reset: current.reset }
			}

			current.count += 1
			return {
				success: true,
				limit: max,
				remaining: max - current.count,
				reset: current.reset,
			}
		},
	}
}

export function createRedisRateLimiter(
	client: RedisEvalClient,
	max: number = DEFAULT_RATE_LIMIT_MAX,
	windowMs: number = DEFAULT_RATE_LIMIT_WINDOW_MS,
	prefix: string = DEFAULT_PREFIX,
): RateLimiter {
	return {
		async limit(identifier: string): Promise<RateLimitResult> {
			const key = `${prefix}:${identifier}`
			const reply: unknown = await client.send('EVAL', [
				REDIS_FIXED_WINDOW_LUA.trim(),
				1,
				key,
				windowMs,
			])

			if (!Array.isArray(reply) || reply.length < 2) {
				throw new Error('Unexpected Redis EVAL response for rate limit')
			}

			const current = Number(reply[0])
			const ttlMs = Number(reply[1])
			if (!Number.isFinite(current) || !Number.isFinite(ttlMs)) {
				throw new Error('Invalid numeric values in Redis EVAL response')
			}

			const reset = Date.now() + Math.max(0, ttlMs)
			return {
				success: current <= max,
				limit: max,
				remaining: Math.max(0, max - current),
				reset,
			}
		},
	}
}

function createDefaultLimiter(max: number, windowMs: number, prefix: string): RateLimiter {
	const redisUrl = process.env.REDIS_URL?.trim()

	if (redisUrl) {
		const client = new Bun.RedisClient(redisUrl)
		return createRedisRateLimiter(client, max, windowMs, prefix)
	}

	console.warn('[RATE LIMIT] REDIS_URL not set; using in-memory rate limiter fallback')
	return createInMemoryRateLimiter(max, windowMs)
}

async function defaultResolveUserId(request: Request): Promise<string | null> {
	if (!request.headers.has('cookie') && !request.headers.has('authorization')) {
		return null
	}

	try {
		const { auth } = await import('@/lib/auth')
		const session = await auth.api.getSession({
			headers: request.headers,
		})
		return session?.user.id ?? null
	} catch {
		return null
	}
}

export function resolveClientIp(
	request: Request,
	server?: { requestIP(request: Request): { address: string } | null } | null,
): string {
	const cfIp = request.headers.get('cf-connecting-ip')?.trim()
	if (cfIp) return cfIp

	const forwardedFor = request.headers.get('x-forwarded-for')
	if (forwardedFor) {
		const firstIp = forwardedFor.split(',')[0]?.trim()
		if (firstIp) return firstIp
	}

	const realIp = request.headers.get('x-real-ip')?.trim()
	if (realIp) return realIp

	const socketIp = server?.requestIP(request)?.address?.trim()
	if (socketIp) return socketIp

	return 'unknown'
}

export async function resolveRateLimitIdentifier(
	request: Request,
	server?: { requestIP(request: Request): { address: string } | null } | null,
	resolveUserId: (request: Request) => Promise<string | null | undefined> = defaultResolveUserId,
): Promise<string> {
	const userId = await resolveUserId(request)
	if (userId) return `user:${userId}`

	return `ip:${resolveClientIp(request, server)}`
}

export function createRateLimitPlugin(options?: RateLimitPluginOptions) {
	const max = options?.max ?? DEFAULT_RATE_LIMIT_MAX
	const windowMs = options?.windowMs ?? DEFAULT_RATE_LIMIT_WINDOW_MS
	const prefix = options?.prefix ?? DEFAULT_PREFIX
	const limiter = options?.limiter ?? createDefaultLimiter(max, windowMs, prefix)
	const resolveUserId = options?.resolveUserId ?? defaultResolveUserId

	return new Elysia({ name: 'yae-rate-limit' })
		.use(yaeLoggerPlugin)
		.onBeforeHandle(async ({ request, server, set, status, store }) => {
			const identifier = await resolveRateLimitIdentifier(request, server, resolveUserId)

			let result: RateLimitResult
			try {
				result = await limiter.limit(identifier)
			} catch (error) {
				store.logger.error(request, 'Rate limiter store error, failing open', {
					identifier,
					error: error instanceof Error ? error.message : String(error),
				})
				return
			}

			set.headers['X-RateLimit-Limit'] = String(result.limit)
			set.headers['X-RateLimit-Remaining'] = String(Math.max(0, result.remaining))
			set.headers['X-RateLimit-Reset'] = String(Math.ceil(result.reset / 1000))

			if (!result.success) {
				const retryAfterSeconds = Math.max(1, Math.ceil((result.reset - Date.now()) / 1000))
				set.headers['Retry-After'] = String(retryAfterSeconds)
				return status(429)
			}
		})
		.as('global')
}

export const yaeRateLimitPlugin = createRateLimitPlugin()
