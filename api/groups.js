import { getPool } from './_db.js'
import { requireAuth } from './_auth.js'

export default async function handler(req, res) {
  const userId = await requireAuth(req, res)
  if (!userId) return

  const pool = getPool()

  // GET /api/groups — список групп
  if (req.method === 'GET') {
    try {
      const { rows } = await pool.query(
        `SELECT * FROM word_groups
         WHERE user_id = $1
         ORDER BY is_system DESC, date_created ASC`,
        [userId]
      )
      return res.status(200).json(rows)
    } catch (e) {
      return res.status(500).json({ error: e.message })
    }
  }

  // POST /api/groups — создать группу
  if (req.method === 'POST') {
    const { name, description } = req.body
    if (!name) return res.status(400).json({ error: 'Название обязательно' })
    try {
      const { rows } = await pool.query(
        `INSERT INTO word_groups (name, description, user_id)
         VALUES ($1, $2, $3) RETURNING *`,
        [name, description || null, userId]
      )
      return res.status(201).json(rows[0])
    } catch (e) {
      return res.status(500).json({ error: e.message })
    }
  }

  res.status(405).json({ error: 'Method not allowed' })
}
