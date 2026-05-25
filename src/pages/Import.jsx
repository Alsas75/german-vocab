import { useState } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { api } from '../lib/api'
import './Import.css'

export default function Import() {
  const { groupId } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const groupName = state?.groupName || 'Группа'

  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  async function handleImport(e) {
    e.preventDefault()
    if (!text.trim()) return
    setLoading(true)
    setError('')
    setResult(null)

    try {
      const lines = text.trim().split('\n')
      const words = []

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed) continue
        const parts = trimmed.split(';')
        if (parts.length < 2) continue

        let examples = null
        if (parts[5]?.trim()) {
          const exList = parts[5].split('|').map(e => e.trim()).filter(Boolean)
          examples = JSON.stringify(exList)
        }

        words.push({
          german:        parts[0]?.trim() || '',
          russian:       parts[1]?.trim() || '',
          part_of_speech: parts[2]?.trim() || '',
          ipa:           parts[3]?.trim() || null,
          forms:         parts[4]?.trim() || null,
          examples,
        })
      }

      if (words.length === 0) {
        setError('Не удалось распознать слова. Проверьте формат.')
        return
      }

      const res = await api.importWords(groupId, words)
      setResult(res.imported || words.length)
      setText('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const examples = [
    'gehen;идти;verb',
    'Haus;дом;noun',
    'schön;красивый;adjective',
    'in Abhängigkeit geraten;попасть в зависимость;verb;;;Beispiel 1.|Beispiel 2.',
  ]

  return (
    <div className="import-root">
      <header className="import-header">
        <button className="btn-back-small" onClick={() => navigate('/')}>← {groupName}</button>
        <h1 className="import-title">Импорт слов</h1>
      </header>

      <div className="import-main">
        <div className="import-format">
          <h3>Формат:</h3>
          <code>немецкое;перевод;часть_речи;ipa;формы;пример1|пример2</code>
          <div className="import-examples">
            {examples.map((ex, i) => <div key={i} className="import-example">{ex}</div>)}
          </div>
        </div>

        <form onSubmit={handleImport} className="import-form">
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="gehen;идти;verb&#10;Haus;дом;noun&#10;schön;красивый;adjective"
            className="import-textarea"
            rows={12}
          />

          {error && <div className="import-error">{error}</div>}
          {result !== null && (
            <div className="import-success">
              ✓ Импортировано {result} слов в группу «{groupName}»
            </div>
          )}

          <div className="import-actions">
            <button type="submit" disabled={loading || !text.trim()} className="btn-import">
              {loading ? 'Импорт...' : 'Импортировать'}
            </button>
            <button type="button" className="btn-cancel" onClick={() => navigate('/')}>
              Отмена
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}