import * as t from 'drizzle-orm/pg-core'
import { pgTable } from 'drizzle-orm/pg-core'

export const products = pgTable('products', {
	id: t.text('id').primaryKey(), // 'supporter'
	stripePriceId: t.text('stripe_price_id').notNull().unique(), // 'price_...'
	type: t.text('type').notNull(), // 'one_time' | 'subscription'
	active: t.boolean('active').notNull().default(true),
})
