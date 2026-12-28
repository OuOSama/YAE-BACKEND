import { dash } from '@better-auth/infra'
import { stripe } from '@better-auth/stripe'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { and, eq } from 'drizzle-orm'

import { db } from '@/database/client' // your drizzle instance
import { table } from '@/database/schema'
import { products } from '@/database/schema/payments/products'
import { stripeClient } from '@/lib/stripe'
import { handleStripeEvent } from '@/modules/payments/service'

export const auth = betterAuth({
	appName: 'YAE',
	baseURL: process.env.FRONTEND_URL,
	database: drizzleAdapter(db, {
		provider: 'pg', // or "mysql", "sqlite"
		schema: table,
		usePlural: true,
	}),
	trustedOrigins: [process.env.FRONTEND_URL],
	socialProviders: {
		discord: {
			clientId: process.env.DISCORD_CLIENT_ID,
			clientSecret: process.env.DISCORD_CLIENT_SECRET,
		},
	},
	plugins: [
		dash(),
		stripe({
			stripeClient,
			stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
			createCustomerOnSignUp: true,
			subscription: {
				enabled: true,
				plans: async () => {
					const rows = await db
						.select()
						.from(products)
						.where(and(eq(products.type, 'subscription'), eq(products.active, true)))

					return rows.map((r) => ({ name: r.id, priceId: r.stripePriceId }))
				},
			},
			onEvent: handleStripeEvent,
		}),
	],
	advanced: {
		ipAddress: {
			ipAddressHeaders: ['cf-connecting-ip', 'x-forwarded-for'],
		},
	},
})
