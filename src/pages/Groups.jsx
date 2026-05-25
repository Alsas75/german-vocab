import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import WordsDrawer from '../components/WordsDrawer'
import './Groups.css'

export default function Groups({ theme, toggleTheme }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [newGroupName, setNewGroupName] = useState('')
  const [creating, setCreating] = useState(false)
  const [openMenu, setOpenMenu] = useState(null)
  const [drawer, setDrawer] = useState(null) // { groupId, groupName }
  const menuRef = useRef(null)

  useEffect(() => { loadGroups() }, [])

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpenMenu(null)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  async function loadGroups() {
    setLoading(true)
    try {
      const data = await api.getGroups()
      setGroups(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(e) {
    e.preventDefault()
    if (!newGroupName.trim()) return
    setCreating(true)
    try {
      await api.createGroup(newGroupName.trim())
      setNewGroupName('')
      await loadGroups()
    } catch (e) {
      setError(e.message)
    } finally {
      setCreating(false)
    }
  }

  async function handleDelete(id, name) {
    if (!confirm(`Удалить группу "${name}" и все её слова?`)) return
    try {
      await api.deleteGroup(id)
      await loadGroups()
    } catch (e) {
      setError(e.message)
    }
  }

  async function handleRenameGroup(group) {
    const newName = prompt('Новое название группы:', group.name)
    if (!newName || newName === group.name) return
    try {
      await api.updateGroup(group.id, newName)
      await loadGroups()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="groups-root">
      <header className="groups-header">
        <div className="groups-logo">
          <span className="logo-de">DE</span>
          <span className="logo-ru">RU</span>
          <span className="logo-text">Немецкий словарь</span>
        </div>
        <div className="groups-user">
          <span className="user-email">{user?.email}</span>
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <button onClick={signOut} className="btn-signout">Выйти</button>
        </div>
      </header>

      <main className="groups-main">
        <div className="groups-top">
          <h2 className="groups-title">Мои группы слов</h2>
          <form onSubmit={handleCreate} className="create-form">
            <input
              value={newGroupName}
              onChange={e => setNewGroupName(e.target.value)}
              placeholder="Название новой группы..."
              className="create-input"
            />
            <button type="submit" disabled={creating} className="btn-create">
              {creating ? '...' : '+ Создать'}
            </button>
          </form>
        </div>

        {error && <div className="groups-error">{error}</div>}

        {loading ? (
          <div className="groups-loading"><div className="spinner" /></div>
        ) : groups.length === 0 ? (
          <div className="groups-empty">
            <div className="empty-icon">📚</div>
            <p>Нет групп. Создайте первую группу!</p>
          </div>
        ) : (
          <div className="groups-grid">
            {groups.map(group => (
              <div
                key={group.id}
                className={`group-card ${group.is_system ? 'group-card--system' : ''}`}
                onClick={() => navigate(`/study/${group.id}`, {
                  state: { groupName: group.name, isDifficult: group.is_system }
                })}
              >
                <div className="group-card-icon">
                  {group.is_system ? '⚠️' : '📁'}
                </div>
                <div className="group-card-body">
                  <h3 className="group-card-name">{group.name}</h3>
                  <p className="group-card-count">{group.word_count} слов</p>
                </div>

                {/* ⋮ меню */}
                <div
                  className="group-menu-wrap"
                  ref={openMenu === group.id ? menuRef : null}
                  onClick={e => e.stopPropagation()}
                >
                  <button
                    className="btn-dots"
                    onClick={() => setOpenMenu(openMenu === group.id ? null : group.id)}
                  >
                    ⋮
                  </button>
                  {openMenu === group.id && (
                    <div className="group-menu">
                      <button onClick={() => {
                        setOpenMenu(null)
                        setDrawer({ groupId: group.id, groupName: group.name })
                      }}>
                        📝 Слова
                      </button>
                      <button onClick={() => {
                        setOpenMenu(null)
                        navigate(`/import/${group.id}`, { state: { groupName: group.name } })
                      }}>
                        ⬆️ Импорт
                      </button>
                      {!group.is_system && (
                        <>
                          <button onClick={() => { setOpenMenu(null); handleRenameGroup(group) }}>
                            ✏️ Переименовать
                          </button>
                          <button
                            className="menu-delete"
                            onClick={() => { setOpenMenu(null); handleDelete(group.id, group.name) }}
                          >
                            🗑 Удалить
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Боковая панель со словами */}
      {drawer && (
        <WordsDrawer
          groupId={drawer.groupId}
          groupName={drawer.groupName}
          onClose={() => { setDrawer(null); loadGroups() }}
        />
      )}
    </div>
  )
}
