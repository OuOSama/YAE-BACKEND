import { and, eq } from 'drizzle-orm'
import { Elysia, t } from 'elysia'

import { db } from '@/database/client'
import { products } from '@/database/schema'
import { stripeClient } from '@/lib/stripe'
import { yaeAuthPlugin } from '@/plugins/betterAuth'

export const payments = new Elysia({ name: 'payments', prefix: '/api/payments' })
	.use(yaeAuthPlugin)
	.post(
		'/checkout',
		async ({ body, user, status }) => {
			const [item] = await db
				.select()
				.from(products)
				.where(
					and(
						eq(products.id, body.product),
						eq(products.type, 'one_time'),
						eq(products.active, true),
					),
				)
				.limit(1)

			if (!item) return status(404)

			// 2. สร้างหน้าจ่ายเงิน
			const session = await stripeClient.checkout.sessions.create({
				mode: 'payment',
				line_items: [{ price: item.stripePriceId, quantity: 1 }],
				customer_email: user.email,
				metadata: { userId: user.id, product: item.id },
				success_url: `${process.env.FRONTEND_URL}/pricing/success`,
				cancel_url: `${process.env.FRONTEND_URL}/pricing`,
			})

			if (!session.url) return status(502)
			return { url: session.url }
		},
		{ auth: true, body: t.Object({ product: t.String() }) },
	)
