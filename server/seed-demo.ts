// Inserts ~130 made-up people so the UI has something to show. Only runs on an empty table.
import { migrate, pool } from './db.ts'
import { demoStudents } from './demo.ts'
import { createStudent } from './students.ts'

await migrate()
const { rows } = await pool.query<{ n: string }>('SELECT count(*) AS n FROM students')
if (Number(rows[0]!.n) > 0) {
  console.log(`students table already has ${rows[0]!.n} rows; nothing inserted`)
} else {
  for (const s of demoStudents) await createStudent(s)
  console.log(`inserted ${demoStudents.length} demo students`)
}
await pool.end()
