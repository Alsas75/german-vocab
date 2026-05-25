import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { api } from '../lib/api'
import './Study.css'

const RATINGS = [
  { key: 'again', label: 'Снова', color: '#ef4444' },
  { key: 'hard',  label: 'Сложно', color: '#f97316' },
  { key: 'good',  label: 'Хорошо', color: '#22c55e' },
  { key: 'easy',  label: 'Легко',  color: '#3b82f6' },
]

export default function Study() {
  const { groupId } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const groupName = state?.groupName || 'Группа'

  const [words, setWords] = useState([])
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [loading, setLoading] = useState(true)
  const [rating, setRating] = useState(false)
  const [done, setDone] = useState(false)
  const [stats, setStats] = useState({ again: 0, hard: 0, good: 0, easy: 0 })

  useEffect(() => { loadWords() }, [groupId])

  // Навигация клавишами ← →
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'ArrowLeft')  goBack()
    if (e.key === 'ArrowRight') goForward()
    if (e.key === ' ') setFlipped(f => !f)
  }, [index, words.length])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  async function loadWords() {
    setLoading(true)
    try {
      const data = await api.getWordsForReview(groupId)
      setWords(data)
      if (data.length === 0) setDone(true)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  function goBack() {
    if (index <= 0) return
    setIndex(i => i - 1)
    setFlipped(false)
  }

  function goForward() {
    if (index >= words.length - 1) return
    setIndex(i => i + 1)
    setFlipped(false)
  }

  async function handleRate(ratingKey) {
    if (rating) return
    setRating(true)
    const word = words[index]
    try {
      await api.rateWord(word.id, ratingKey)
      setStats(s => ({ ...s, [ratingKey]: s[ratingKey] + 1 }))
    } catch (e) { console.error(e) }
    setTimeout(() => {
      if (index + 1 >= words.length) {
        setDone(true)
      } else {
        setIndex(i => i + 1)
        setFlipped(false)
        setRating(false)
      }
    }, 300)
  }

  if (loading) return (
    <div className="study-root study-center">
      <div className="spinner" />
    </div>
  )

  if (done) return (
    <div className="study-root study-center">
      <div className="study-done">
        <div className="done-icon">✓</div>
        <h2>Сессия завершена!</h2>
        <p>Изучено карточек: {Object.values(stats).reduce((a,b)=>a+b,0)}</p>
        <div className="done-stats">
          {RATINGS.map(r => (
            <div key={r.key} className="done-stat">
              <span className="done-stat-label" style={{ color: r.color }}>{r.label}</span>
              <span className="done-stat-val">{stats[r.key]}</span>
            </div>
          ))}
        </div>
        <button className="btn-back" onClick={() => navigate('/')}>← К группам</button>
      </div>
    </div>
  )

  const word = words[index]
  const progress = (index / words.length) * 100

  let examples = []
  if (word.examples) {
    try { examples = JSON.parse(word.examples) } catch { examples = [word.examples] }
  }

  return (
    <div className="study-root">
      <header className="study-header">
        <button className="btn-back-small" onClick={() => navigate('/')}>← {groupName}</button>
        <span className="study-progress-text">{index + 1} / {words.length}</span>
      </header>

      <div className="study-progress-bar">
        <div className="study-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="study-main">
        {/* Стрелка назад */}
        <button
          className="nav-arrow nav-arrow--left"
          onClick={goBack}
          disabled={index === 0}
          title="Предыдущая (←)"
        >
          ‹
        </button>

        {/* Card */}
        <div className={`flashcard ${flipped ? 'flashcard--flipped' : ''}`} onClick={() => setFlipped(f => !f)}>
          <div className="flashcard-inner">
            <div className="flashcard-front">
              <div className="card-tag">Немецкий</div>
              <h2 className="card-word">{word.german}</h2>
              {word.ipa && <p className="card-ipa">/{word.ipa}/</p>}
              {word.part_of_speech && <span className="card-pos">{word.part_of_speech}</span>}
              <p className="card-hint">Нажмите чтобы перевернуть</p>
            </div>
            <div className="flashcard-back">
              <div className="card-tag card-tag--back">Перевод</div>
              <h2 className="card-word card-word--back">{word.russian}</h2>
              {word.forms && <p className="card-forms">{word.forms}</p>}
              {examples.length > 0 && (
                <div className="card-examples">
                  {examples.map((ex, i) => <p key={i} className="card-example">• {ex}</p>)}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Стрелка вперёд */}
        <button
          className="nav-arrow nav-arrow--right"
          onClick={goForward}
          disabled={index >= words.length - 1}
          title="Следующая (→)"
        >
          ›
        </button>

        {/* Rating buttons */}
        <div className={`rating-buttons ${flipped ? 'rating-buttons--visible' : ''}`}>
          {RATINGS.map(r => (
            <button
              key={r.key}
              className="rating-btn"
              style={{ '--btn-color': r.color }}
              onClick={() => handleRate(r.key)}
              disabled={rating}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
