import { getPool } from '../_db.js'
import { requireAuth } from '../_auth.js'

export default async function handler(req, res) {
  const userId = await requireAuth(req, res)
  if (!userId) return
  const pool = getPool()

  if (req.method === 'POST') {
    const { groupId, words } = req.body
    if (!groupId || !Array.isArray(words))
      return res.status(400).json({ error: 'groupId и words обязательны' })

    const { rows: groupRows } = await pool.query(
      'SELECT id FROM word_groups WHERE id=$1 AND user_id=$2',
      [groupId, userId]
    )
    if (!groupRows[0]) return res.status(403).json({ error: 'Группа не найдена' })

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      let imported = 0
      for (const w of words) {
        if (!w.german || !w.russian) continue
        await client.query(
          `INSERT INTO words (german, russian, part_of_speech, ipa, forms, examples, group_id, user_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING`,
          [w.german, w.russian, w.part_of_speech||'', w.ipa||null, w.forms||null, w.examples||null, groupId, userId]
        )
        imported++
      }
      await client.query('COMMIT')
      return res.status(200).json({ imported })
    } catch (e) {
      await client.query('ROLLBACK')
      return res.status(500).json({ error: e.message })
    } finally {
      client.release()
    }
  }

  res.status(405).json({ error: 'Method not allowed' })
}
