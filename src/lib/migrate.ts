import { migrate } from 'drizzle-orm/postgres-js/migrator'

import { client, db } from '@/database/client' // แก้ path ให้ตรงกับไฟล์ db

try {
	await migrate(db, { migrationsFolder: './drizzle' })
	console.log('migrate ผ่านแล้ว')
} catch (error) {
	console.error(error)
	process.exitCode = 1
} finally {
	await client.end()
}
