import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import './WordsDrawer.css'

const EMPTY_WORD = {
  german: '', russian: '', part_of_speech: '', ipa: '', forms: '', examples: ''
}

export default function WordsModal({ groupId, groupName, onClose }) {
  const [words, setWords] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(EMPTY_WORD)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { loadWords() }, [groupId])

  // Закрытие по Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  async function loadWords() {
    setLoading(true)
    try {
      const data = await api.getWords(groupId)
      setWords(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function startEdit(word) {
    setAdding(false)
    setEditing(word)
    let exStr = ''
    if (word.examples) {
      try { exStr = JSON.parse(word.examples).join(' | ') } catch { exStr = word.examples }
    }
    setForm({
      german: word.german || '',
      russian: word.russian || '',
      part_of_speech: word.part_of_speech || '',
      ipa: word.ipa || '',
      forms: word.forms || '',
      examples: exStr,
    })
    setError('')
  }

  function startAdd() {
    setEditing(null)
    setAdding(true)
    setForm(EMPTY_WORD)
    setError('')
  }

  function cancelForm() {
    setEditing(null)
    setAdding(false)
    setError('')
  }

  async function handleSave() {
    if (!form.german.trim() || !form.russian.trim()) {
      setError('Немецкое слово и перевод обязательны')
      return
    }
    setSaving(true)
    setError('')
    try {
      let examples = null
      if (form.examples.trim()) {
        const list = form.examples.split('|').map(e => e.trim()).filter(Boolean)
        examples = JSON.stringify(list)
      }
      const payload = {
        german: form.german.trim(),
        russian: form.russian.trim(),
        part_of_speech: form.part_of_speech.trim(),
        ipa: form.ipa.trim() || null,
        forms: form.forms.trim() || null,
        examples,
        group_id: groupId,
      }
      if (editing) {
        await api.updateWord(editing.id, payload)
      } else {
        await api.createWord(payload)
      }
      await loadWords()
      cancelForm()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(word) {
    if (!confirm(`Удалить слово "${word.german}"?`)) return
    try {
      await api.deleteWord(word.id)
      if (editing?.id === word.id) cancelForm()
      await loadWords()
    } catch (e) {
      setError(e.message)
    }
  }

  const filtered = words.filter(w =>
    w.german.toLowerCase().includes(search.toLowerCase()) ||
    w.russian.toLowerCase().includes(search.toLowerCase())
  )

  const showForm = editing || adding

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>

        {/* Шапка */}
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{groupName}</h2>
            <p className="modal-subtitle">{words.length} слов</p>
          </div>
          <div className="modal-header-actions">
            <button className="btn-add-word" onClick={startAdd}>+ Добавить слово</button>
            <button className="modal-close" onClick={onClose} title="Закрыть (Esc)">✕</button>
          </div>
        </div>

        <div className="modal-body">
          {/* Левая колонка — список */}
          <div className="modal-list">
            <div className="modal-search">
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="🔍 Поиск..."
                className="search-input"
                autoFocus
              />
            </div>

            <div className="words-list">
              {loading ? (
                <div className="list-center"><div className="spinner" /></div>
              ) : filtered.length === 0 ? (
                <div className="list-center list-empty">
                  {search ? 'Ничего не найдено' : 'Нет слов. Нажмите «+ Добавить слово»'}
                </div>
              ) : filtered.map(word => (
                <div
                  key={word.id}
                  className={`word-row ${editing?.id === word.id ? 'word-row--active' : ''}`}
                  onClick={() => startEdit(word)}
                >
                  <div className="word-row-content">
                    <span className="word-de">{word.german}</span>
                    <span className="word-ru">{word.russian}</span>
                    {word.part_of_speech && (
                      <span className="word-pos">{word.part_of_speech}</span>
                    )}
                  </div>
                  <button
                    className="btn-word-delete"
                    onClick={e => { e.stopPropagation(); handleDelete(word) }}
                    title="Удалить"
                  >✕</button>
                </div>
              ))}
            </div>
          </div>

          {/* Правая колонка — форма */}
          <div className={`modal-form-panel ${showForm ? 'modal-form-panel--visible' : ''}`}>
            {showForm ? (
              <div className="word-form">
                <h3 className="form-title">
                  {editing ? `Редактировать: ${editing.german}` : 'Новое слово'}
                </h3>

                <div className="form-row">
                  <div className="form-field">
                    <label>Немецкое *</label>
                    <input
                      value={form.german}
                      onChange={e => setForm(f => ({...f, german: e.target.value}))}
                      placeholder="gehen"
                      autoFocus
                    />
                  </div>
                  <div className="form-field">
                    <label>Перевод *</label>
                    <input
                      value={form.russian}
                      onChange={e => setForm(f => ({...f, russian: e.target.value}))}
                      placeholder="идти"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-field">
                    <label>Часть речи</label>
                    <input
                      value={form.part_of_speech}
                      onChange={e => setForm(f => ({...f, part_of_speech: e.target.value}))}
                      placeholder="verb"
                    />
                  </div>
                  <div className="form-field">
                    <label>IPA</label>
                    <input
                      value={form.ipa}
                      onChange={e => setForm(f => ({...f, ipa: e.target.value}))}
                      placeholder="ˈɡeːən"
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label>Формы слова</label>
                  <input
                    value={form.forms}
                    onChange={e => setForm(f => ({...f, forms: e.target.value}))}
                    placeholder="geht, ging, gegangen"
                  />
                </div>

                <div className="form-field">
                  <label>Примеры (разделяйте через |)</label>
                  <textarea
                    value={form.examples}
                    onChange={e => setForm(f => ({...f, examples: e.target.value}))}
                    placeholder="Er geht nach Hause. | Sie geht ins Kino."
                    rows={3}
                  />
                </div>

                {error && <div className="form-error">{error}</div>}

                <div className="form-actions">
                  <button className="btn-save" onClick={handleSave} disabled={saving}>
                    {saving ? 'Сохранение...' : '✓ Сохранить'}
                  </button>
                  <button className="btn-cancel-form" onClick={cancelForm}>
                    Отмена
                  </button>
                  {editing && (
                    <button
                      className="btn-delete-word"
                      onClick={() => handleDelete(editing)}
                    >
                      🗑 Удалить
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="form-placeholder">
                <div className="placeholder-icon">✏️</div>
                <p>Выберите слово для редактирования или нажмите «+ Добавить слово»</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
