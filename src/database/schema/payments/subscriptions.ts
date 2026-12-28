import * as t from 'drizzle-orm/pg-core'
import { pgTable } from 'drizzle-orm/pg-core'

const time = (name: string) => t.timestamp(name, { withTimezone: true })

export const subscriptions = pgTable('subscriptions', {
	id: t.text('id').primaryKey(),
	plan: t.text('plan').notNull(),
	referenceId: t.text('reference_id').notNull(),
	stripeCustomerId: t.text('stripe_customer_id'),
	stripeSubscriptionId: t.text('stripe_subscription_id'),
	status: t.text('status').notNull().default('incomplete'),
	periodStart: time('period_start'),
	periodEnd: time('period_end'),
	trialStart: time('trial_start'),
	trialEnd: time('trial_end'),
	cancelAtPeriodEnd: t.boolean('cancel_at_period_end').default(false),
	cancelAt: time('cancel_at'),
	canceledAt: time('canceled_at'),
	endedAt: time('ended_at'),
	seats: t.integer('seats'),
	billingInterval: t.text('billing_interval'),
	stripeScheduleId: t.text('stripe_schedule_id'),
})
