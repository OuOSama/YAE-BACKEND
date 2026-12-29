import { describe, expect, test } from 'bun:test'

import { Elysia } from 'elysia'

import {
	createInMemoryRateLimiter,
	createRateLimitPlugin,
	createRedisRateLimiter,
	type RateLimiter,
	type RedisEvalClient,
	resolveClientIp,
	resolveRateLimitIdentifier,
} from '@/plugins/rate-limit/rate-limit'

describe('rate-limit identifier resolution', () => {
	test('prefers authenticated user ID over proxy IP headers', async () => {
		const request = new Request('http://localhost/test', {
			headers: {
				'cf-connecting-ip': '203.0.113.10',
				'x-forwarded-for': '198.51.100.1, 70.41.3.18',
			},
		})

		const identifier = await resolveRateLimitIdentifier(request, null, async () => 'user-123')
		expect(identifier).toBe('user:user-123')
	})

	test('falls back to cf-connecting-ip, x-forwarded-for, then x-real-ip', () => {
		const cfReq = new Request('http://localhost/test', {
			headers: {
				'cf-connecting-ip': '203.0.113.10',
				'x-forwarded-for': '198.51.100.1',
			},
		})
		expect(resolveClientIp(cfReq)).toBe('203.0.113.10')

		const xffReq = new Request('http://localhost/test', {
			headers: {
				'x-forwarded-for': '198.51.100.1, 70.41.3.18',
				'x-real-ip': '192.0.2.5',
			},
		})
		expect(resolveClientIp(xffReq)).toBe('198.51.100.1')

		const realIpReq = new Request('http://localhost/test', {
			headers: { 'x-real-ip': '192.0.2.5' },
		})
		expect(resolveClientIp(realIpReq)).toBe('192.0.2.5')

		const bareReq = new Request('http://localhost/test')
		expect(resolveClientIp(bareReq)).toBe('unknown')
	})
})

describe('in-memory rate limiter', () => {
	test('enforces limit and resets after window expires', async () => {
		const limiter = createInMemoryRateLimiter(2, 50)

		const r1 = await limiter.limit('ip:198.51.100.10')
		expect(r1.success).toBe(true)
		expect(r1.remaining).toBe(1)

		const r2 = await limiter.limit('ip:198.51.100.10')
		expect(r2.success).toBe(true)
		expect(r2.remaining).toBe(0)

		const r3 = await limiter.limit('ip:198.51.100.10')
		expect(r3.success).toBe(false)
		expect(r3.remaining).toBe(0)

		await Bun.sleep(65)

		const r4 = await limiter.limit('ip:198.51.100.10')
		expect(r4.success).toBe(true)
		expect(r4.remaining).toBe(1)
	})
})

describe('redis rate limiter', () => {
	test('executes atomic EVAL script and maps count/ttl to RateLimitResult', async () => {
		let count = 0
		const calls: Array<{ command: string; args: readonly (string | number)[] }> = []

		const mockRedis: RedisEvalClient = {
			async send(command, args) {
				calls.push({ command, args })
				count += 1
				return [count, 30_000]
			},
		}

		const limiter = createRedisRateLimiter(mockRedis, 2, 60_000, 'test:rl')

		const first = await limiter.limit('user:u1')
		expect(first.success).toBe(true)
		expect(first.limit).toBe(2)
		expect(first.remaining).toBe(1)
		expect(calls[0]?.command).toBe('EVAL')
		expect(calls[0]?.args[1]).toBe(1)
		expect(calls[0]?.args[2]).toBe('test:rl:user:u1')
		expect(calls[0]?.args[3]).toBe(60_000)

		const second = await limiter.limit('user:u1')
		expect(second.success).toBe(true)
		expect(second.remaining).toBe(0)

		const third = await limiter.limit('user:u1')
		expect(third.success).toBe(false)
		expect(third.remaining).toBe(0)
	})
})

describe('yaeRateLimitPlugin', () => {
	test('allows requests under limit and returns 429 with rate-limit headers when exceeded', async () => {
		const app = new Elysia()
			.use(
				createRateLimitPlugin({
					max: 2,
					windowMs: 60_000,
					resolveUserId: async () => null,
				}),
			)
			.get('/ping', () => ({ ok: true }))

		const makeReq = () =>
			app.handle(
				new Request('http://localhost/ping', {
					headers: { 'x-forwarded-for': '198.51.100.42' },
				}),
			)

		const res1 = await makeReq()
		expect(res1.status).toBe(200)
		expect(res1.headers.get('X-RateLimit-Limit')).toBe('2')
		expect(res1.headers.get('X-RateLimit-Remaining')).toBe('1')
		expect(Number(res1.headers.get('X-RateLimit-Reset'))).toBeGreaterThan(0)
		expect(res1.headers.get('Retry-After')).toBeNull()

		const res2 = await makeReq()
		expect(res2.status).toBe(200)
		expect(res2.headers.get('X-RateLimit-Limit')).toBe('2')
		expect(res2.headers.get('X-RateLimit-Remaining')).toBe('0')

		const res3 = await makeReq()
		expect(res3.status).toBe(429)
		expect(res3.headers.get('X-RateLimit-Limit')).toBe('2')
		expect(res3.headers.get('X-RateLimit-Remaining')).toBe('0')
		expect(Number(res3.headers.get('X-RateLimit-Reset'))).toBeGreaterThan(0)
		expect(Number(res3.headers.get('Retry-After'))).toBeGreaterThanOrEqual(1)
	})

	test('isolates rate-limit buckets per authenticated user ID', async () => {
		const app = new Elysia()
			.use(
				createRateLimitPlugin({
					max: 1,
					windowMs: 60_000,
					resolveUserId: async (req) => req.headers.get('x-test-user'),
				}),
			)
			.get('/ping', () => ({ ok: true }))

		const user1First = await app.handle(
			new Request('http://localhost/ping', {
				headers: { 'x-test-user': 'u1', 'x-forwarded-for': '198.51.100.1' },
			}),
		)
		expect(user1First.status).toBe(200)

		const user2First = await app.handle(
			new Request('http://localhost/ping', {
				headers: { 'x-test-user': 'u2', 'x-forwarded-for': '198.51.100.1' },
			}),
		)
		expect(user2First.status).toBe(200)

		const user1Second = await app.handle(
			new Request('http://localhost/ping', {
				headers: { 'x-test-user': 'u1', 'x-forwarded-for': '198.51.100.1' },
			}),
		)
		expect(user1Second.status).toBe(429)
	})

	test('fails open when the rate-limit store throws an error', async () => {
		const brokenLimiter: RateLimiter = {
			async limit() {
				throw new Error('Redis connection refused')
			},
		}

		const app = new Elysia()
			.use(createRateLimitPlugin({ limiter: brokenLimiter, resolveUserId: async () => null }))
			.get('/ping', () => ({ ok: true }))

		const res = await app.handle(
			new Request('http://localhost/ping', {
				headers: { 'x-forwarded-for': '198.51.100.99' },
			}),
		)
		expect(res.status).toBe(200)
		expect(await res.json()).toEqual({ ok: true })
	})
})
