export * from './schema/auth/accounts'
export * from './schema/auth/sessions'
export * from './schema/auth/users'
export * from './schema/auth/verifications'
export * from './schema/test_users'
export * from './schema/payments/orders'
export * from './schema/payments/subscriptions'
export * from './schema/payments/products'

import { accounts } from './schema/auth/accounts'
import { sessions } from './schema/auth/sessions'
import { users } from './schema/auth/users'
import { verifications } from './schema/auth/verifications'
import { orders } from './schema/payments/orders'
import { products } from './schema/payments/products'
import { subscriptions } from './schema/payments/subscriptions'
import { test_users } from './schema/test_users'

export const table = {
	test_users,
	sessions,
	users,
	verifications,
	accounts,
	orders,
	subscriptions,
	products,
} as const

export type Table = typeof table
