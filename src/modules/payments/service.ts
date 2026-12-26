import type Stripe from 'stripe'

import { db } from '@/database/client'
import { orders } from '@/database/schema/payments/orders'

export async function handleStripeEvent(event: Stripe.Event) {
	if (
		event.type !== 'checkout.session.completed' &&
		event.type !== 'checkout.session.async_payment_succeeded'
	)
		return

	const session = event.data.object
	if (session.mode !== 'payment' || session.payment_status !== 'paid') return

	const { userId, product } = session.metadata ?? {}
	if (!userId || !product) return

	await db
		.insert(orders)
		.values({
			stripeSessionId: session.id,
			userId,
			product,
			amount: session.amount_total ?? 0,
			currency: session.currency ?? 'thb',
		})
		.onConflictDoNothing()
}
