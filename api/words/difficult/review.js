import { getPool } from '../../_db.js'
import { requireAuth } from '../../_auth.js'

export default async function handler(req, res) {
  const userId = await requireAuth(req, res)
  if (!userId) return
  const pool = getPool()
  const { id } = req.query
  if (req.method === 'GET') {
    try {
      const { rows } = await pool.query(
        `SELECT * FROM words WHERE group_id=$1 AND user_id=$2 AND next_review <= NOW() ORDER BY next_review ASC`,
        [id, userId]
      )
      return res.status(200).json(rows)
    } catch (e) { return res.status(500).json({ error: e.message }) }
  }
  res.status(405).json({ error: 'Method not allowed' })
}
