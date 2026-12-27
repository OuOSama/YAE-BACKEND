import * as t from 'drizzle-orm/pg-core'

export const products = t.pgTable('products', {
	id: t.uuid('id').primaryKey().defaultRandom(),
	name: t.text('name').notNull(), // 'Supporter'
	stripePriceId: t.text('stripe_price_id').notNull().unique(), // 'price_...'
	type: t.text('type', { enum: ['one_time', 'subscription'] }).notNull(),
	active: t.boolean('active').notNull().default(true),
})
