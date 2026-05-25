const API_URL = '/api'

function getToken() {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
  const projectId = supabaseUrl.replace('https://', '').split('.')[0]
  const key = `sb-${projectId}-auth-token`
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw)?.access_token || null
  } catch { return null }
}

async function request(path, options = {}) {
  const token = getToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
  const res = await fetch(`${API_URL}${path}`, { ...options, headers })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'API error')
  return data
}

export const api = {
  getGroups:         ()            => request('/groups'),
  createGroup:       (name)        => request('/groups', { method: 'POST', body: JSON.stringify({ name }) }),
  updateGroup:       (id, name)    => request(`/groups/${id}`, { method: 'PUT', body: JSON.stringify({ name }) }),
  deleteGroup:       (id)          => request(`/groups/${id}`, { method: 'DELETE' }),
  getWords:          (groupId)     => request(`/groups/${groupId}/words`),
  getWordsForReview: (groupId)     => request(`/groups/${groupId}/review`),
  createWord:        (word)        => request('/words', { method: 'POST', body: JSON.stringify(word) }),
  updateWord:        (id, word)    => request(`/words/${id}`, { method: 'PUT', body: JSON.stringify(word) }),
  deleteWord:        (id)          => request(`/words/${id}`, { method: 'DELETE' }),
  rateWord:          (id, rating)  => request(`/words/${id}/rate`, { method: 'POST', body: JSON.stringify({ rating }) }),
  importWords:       (groupId, words) => request('/words/import', { method: 'POST', body: JSON.stringify({ groupId, words }) }),
  getDifficultWords: ()            => request('/words/difficult/review'),
}
