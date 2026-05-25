import { getPool } from '../_db.js'
import { requireAuth } from '../_auth.js'

export default async function handler(req, res) {
  const userId = await requireAuth(req, res)
  if (!userId) return
  const pool = getPool()

  // POST /api/words — создать слово
  if (req.method === 'POST') {
    const { german, russian, part_of_speech, ipa, forms, examples, group_id } = req.body
    if (!german || !russian || !group_id)
      return res.status(400).json({ error: 'german, russian, group_id обязательны' })
    try {
      const { rows } = await pool.query(
        `INSERT INTO words (german, russian, part_of_speech, ipa, forms, examples, group_id, user_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [german, russian, part_of_speech||'', ipa||null, forms||null, examples||null, group_id, userId]
      )
      return res.status(201).json(rows[0])
    } catch (e) { return res.status(500).json({ error: e.message }) }
  }

  res.status(405).json({ error: 'Method not allowed' })
}
