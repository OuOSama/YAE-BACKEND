import { Elysia } from 'elysia'

// modules
import { userManage } from '@/modules/users'
// plugin
import { yaeAuthPlugin } from '@/plugins/betterAuth'
import { yaeCorsPlugin } from '@/plugins/cors'
import { yaeLoggerPlugin } from '@/plugins/logger'
import { memCheckPlugin } from '@/plugins/mem-check'
import { yaeOpenApiPlugin } from '@/plugins/openapi'
import { yaeRateLimitPlugin } from '@/plugins/rate-limit/rate-limit'

import { payments } from './modules/payments'

const app = new Elysia({ name: 'YAE-BACKEND' })
	.use(yaeLoggerPlugin)
	.use(yaeOpenApiPlugin)
	.use(yaeCorsPlugin)
	.use(yaeAuthPlugin)
	.use(yaeRateLimitPlugin)
	.use(memCheckPlugin)
	.use(userManage)
	.use(payments)
	.get('/', () => 'Hello Elysia')
	.get('/user', ({ user }) => user, {
		auth: true,
	})

app.listen(process.env.PORT ?? 3001)
