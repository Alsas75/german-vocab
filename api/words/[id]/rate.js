import { getPool } from '../../_db.js'
import { requireAuth } from '../../_auth.js'

const SR_INTERVALS = [1, 2, 4, 7, 15, 30, 90, 180, 365]

function nextInterval(repetitions, easeFactor) {
  if (repetitions === 0) return 1
  if (repetitions === 1) return 2
  return Math.round(SR_INTERVALS[Math.min(repetitions, SR_INTERVALS.length - 1)] * easeFactor)
}

export default async function handler(req, res) {
  const userId = await requireAuth(req, res)
  if (!userId) return
  const pool = getPool()
  const { id } = req.query

  if (req.method !== 'POST')
    return res.status(405).json({ error: 'Method not allowed' })

  const { rating } = req.body
  if (!['again','hard','good','easy'].includes(rating))
    return res.status(400).json({ error: 'rating: again | hard | good | easy' })

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const { rows } = await client.query(
      'SELECT * FROM words WHERE id=$1 AND user_id=$2 FOR UPDATE', [id, userId]
    )
    if (!rows[0]) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'Слово не найдено' })
    }

    let { repetitions, ease_factor, interval, is_difficult } = rows[0]
    ease_factor = parseFloat(ease_factor) || 2.5
    let nextReview

    if (rating === 'again') {
      repetitions = 0; interval = 1
      ease_factor = Math.max(1.3, ease_factor * 0.8)
      nextReview = new Date(Date.now() + 60 * 1000)
      is_difficult = true
      await client.query(
        'INSERT INTO difficult_words (word_id) VALUES ($1) ON CONFLICT DO NOTHING', [id]
      )
    } else if (rating === 'hard') {
      repetitions += 1
      ease_factor = Math.max(1.3, ease_factor * 0.9)
      interval = nextInterval(repetitions, ease_factor)
      nextReview = new Date(Date.now() + interval * 86400 * 1000)
    } else if (rating === 'good') {
      repetitions += 1
      interval = nextInterval(repetitions, ease_factor)
      nextReview = new Date(Date.now() + interval * 86400 * 1000)
      if (is_difficult) {
        is_difficult = false
        await client.query('DELETE FROM difficult_words WHERE word_id=$1', [id])
      }
    } else { // easy
      repetitions += 1
      ease_factor = Math.min(4.0, ease_factor * 1.3)
      interval = nextInterval(repetitions, ease_factor)
      nextReview = new Date(Date.now() + interval * 86400 * 1000)
      is_difficult = false
      await client.query('DELETE FROM difficult_words WHERE word_id=$1', [id])
    }

    const { rows: updated } = await client.query(
      `UPDATE words SET repetitions=$1, ease_factor=$2, interval=$3,
       next_review=$4, is_difficult=$5 WHERE id=$6 RETURNING *`,
      [repetitions, ease_factor, interval, nextReview, is_difficult, id]
    )
    await client.query('COMMIT')
    return res.status(200).json(updated[0])
  } catch (e) {
    await client.query('ROLLBACK')
    return res.status(500).json({ error: e.message })
  } finally {
    client.release()
  }
}
