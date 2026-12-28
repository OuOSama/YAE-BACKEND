import * as t from 'drizzle-orm/pg-core'
import { pgTable } from 'drizzle-orm/pg-core'

import { users } from '../auth/users'

export const orders = pgTable('orders', {
	stripeSessionId: t.text('stripe_session_id').primaryKey(), // กัน order ซ้ำ
	userId: t
		.text('user_id')
		.notNull()
		.references(() => users.id),
	product: t.text('product').notNull(),
	amount: t.integer('amount').notNull(), // สตางค์: 9900 = 99 บาท
	currency: t.text('currency').notNull(),
	paidAt: t.timestamp('paid_at', { withTimezone: true }).notNull().defaultNow(),
})
