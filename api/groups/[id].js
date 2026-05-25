import { getPool } from '../_db.js'
import { requireAuth } from '../_auth.js'

export default async function handler(req, res) {
  const userId = await requireAuth(req, res)
  if (!userId) return

  const pool = getPool()
  const { id } = req.query

  // GET /api/groups/:id/words  или  /api/groups/:id/review
  if (req.method === 'GET') {
    // Проверяем суффикс — words или review
    const url = req.url || ''
    if (url.includes('/words')) {
      try {
        const { rows } = await pool.query(
          `SELECT * FROM words WHERE group_id = $1 AND user_id = $2 ORDER BY date_created ASC`,
          [id, userId]
        )
        return res.status(200).json(rows)
      } catch (e) {
        return res.status(500).json({ error: e.message })
      }
    }
    if (url.includes('/review')) {
      try {
        const { rows } = await pool.query(
          `SELECT * FROM words WHERE group_id = $1 AND user_id = $2 AND next_review <= NOW() ORDER BY next_review ASC`,
          [id, userId]
        )
        return res.status(200).json(rows)
      } catch (e) {
        return res.status(500).json({ error: e.message })
      }
    }
    // GET /api/groups/:id
    try {
      const { rows } = await pool.query(
        'SELECT * FROM word_groups WHERE id = $1 AND user_id = $2',
        [id, userId]
      )
      if (!rows[0]) return res.status(404).json({ error: 'Группа не найдена' })
      return res.status(200).json(rows[0])
    } catch (e) {
      return res.status(500).json({ error: e.message })
    }
  }

  // PUT /api/groups/:id
  if (req.method === 'PUT') {
    const { name, description } = req.body
    try {
      const { rows } = await pool.query(
        `UPDATE word_groups SET name=$1, description=$2
         WHERE id=$3 AND user_id=$4 AND is_system=FALSE RETURNING *`,
        [name, description || null, id, userId]
      )
      if (!rows[0]) return res.status(404).json({ error: 'Группа не найдена или системная' })
      return res.status(200).json(rows[0])
    } catch (e) {
      return res.status(500).json({ error: e.message })
    }
  }

  // DELETE /api/groups/:id
  if (req.method === 'DELETE') {
    try {
      const { rows } = await pool.query(
        `DELETE FROM word_groups WHERE id=$1 AND user_id=$2 AND is_system=FALSE RETURNING id`,
        [id, userId]
      )
      if (!rows[0]) return res.status(404).json({ error: 'Группа не найдена или системная' })
      return res.status(200).json({ deleted: rows[0].id })
    } catch (e) {
      return res.status(500).json({ error: e.message })
    }
  }

  res.status(405).json({ error: 'Method not allowed' })
}
