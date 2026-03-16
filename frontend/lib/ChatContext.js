'use client'
// lib/ChatContext.js

import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { apiSlice } from './ApiSlice'
import Cookies from 'js-cookie'
import i18n from './i18n'
import { showError, errorFromAPI } from './toast'

const API_BASE =
  `${process.env.NEXT_PUBLIC_API_URL}/api/v1` ||
  'http://116.202.210.102:5030/api/v1'

const MAX_RECENT = 5
const SS_ACTIVE  = 'active_conversation_id'
const SS_RECENT  = 'recent_conversation_ids'

// ─── sessionStorage helpers ───────────────────────────────────────────────────

function ssGet(key)        { try { return JSON.parse(sessionStorage.getItem(key)) } catch { return null } }
function ssSet(key, value) { try { sessionStorage.setItem(key, JSON.stringify(value)) } catch {} }
function ssRemove(key)     { try { sessionStorage.removeItem(key) } catch {} }

function pushRecentId(id) {
  const ids = (ssGet(SS_RECENT) || []).filter((x) => x !== id)
  ssSet(SS_RECENT, [id, ...ids].slice(0, MAX_RECENT))
}
function removeRecentId(id) {
  ssSet(SS_RECENT, (ssGet(SS_RECENT) || []).filter((x) => x !== id))
}

// ─── Auth headers ─────────────────────────────────────────────────────────────

function getAuthHeaders() {
  const token = Cookies.get('access_token')
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

// ─── SSE stream parser ────────────────────────────────────────────────────────

async function* readSSEStream(response) {
  if (!response.body) return
  const reader  = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let eventName = 'message'
  let dataLines = []

  const flushEvent = () => {
    if (dataLines.length === 0 && eventName === 'message') return null
    const evt = { event: eventName, data: dataLines.join('\n') }
    eventName = 'message'
    dataLines = []
    return evt
  }

  const processLine = (rawLine) => {
    const events = []
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine
    if (line === '') {
      const evt = flushEvent()
      if (evt) events.push(evt)
      return events
    }
    if (line.startsWith(':')) return events
    const idx = line.indexOf(':')
    const field = idx === -1 ? line : line.slice(0, idx)
    let value = idx === -1 ? '' : line.slice(idx + 1)
    if (value.startsWith(' ')) value = value.slice(1)
    if (field === 'event') eventName = value || 'message'
    if (field === 'data') dataLines.push(value)
    return events
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''
    for (const line of lines) {
      for (const evt of processLine(line)) {
        if (evt) yield evt
      }
    }
  }

  buffer += decoder.decode()
  const tailLines = buffer.split('\n')
  for (const line of tailLines) {
    for (const evt of processLine(line)) {
      if (evt) yield evt
    }
  }
  const evt = flushEvent()
  if (evt) yield evt
}

function parseStreamDelta(data) {
  if (!data) return ''
  try {
    const parsed = JSON.parse(data)
    if (parsed && typeof parsed.delta === 'string') return parsed.delta
    if (typeof parsed === 'string') return parsed
  } catch {}
  return data
}

function parseStreamError(data) {
  if (!data) return 'Stream failed.'
  try {
    const parsed = JSON.parse(data)
    if (parsed && typeof parsed.message === 'string') return parsed.message
  } catch {}
  return data
}

const STREAM_BATCH_MS = 60

/** Batch stream deltas and flush to state every STREAM_BATCH_MS for smoother GPT-like streaming. */
function createDeltaBatcher(getConvId, appendToLastAssistantMessage) {
  let buffer = ''
  let timeoutId = null
  const flush = () => {
    if (timeoutId != null) {
      clearTimeout(timeoutId)
      timeoutId = null
    }
    if (buffer !== '') {
      const id = typeof getConvId === 'function' ? getConvId() : getConvId
      if (id) appendToLastAssistantMessage(id, buffer)
      buffer = ''
    }
  }
  return {
    push(delta) {
      if (delta === '') return
      buffer += delta
      if (timeoutId == null) {
        timeoutId = setTimeout(flush, STREAM_BATCH_MS)
      }
    },
    flush,
  }
}

// ─── Session factory ──────────────────────────────────────────────────────────

function makeSession(id, overrides = {}) {
  return {
    id,
    title:      'Loading…',
    createdAt:  new Date().toISOString(),
    messages:   [],
    isLoading:  false,
    isStreaming: false,
    hydrated:   false,
    error:      null,
    ...overrides,
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────

const ChatContext = createContext(null)

export function ChatProvider({ children }) {
  const dispatch = useDispatch()

  const [sessions,     setSessions]     = useState({})
  const [activeChatId, setActiveChatId] = useState(() => ssGet(SS_ACTIVE))

  const streamControllers = useRef({})

  useEffect(() => {
    activeChatId ? ssSet(SS_ACTIVE, activeChatId) : ssRemove(SS_ACTIVE)
  }, [activeChatId])

  useEffect(() => {
    const recentIds = ssGet(SS_RECENT) || []
    const activeId  = ssGet(SS_ACTIVE)

    if (recentIds.length > 0) {
      setSessions((prev) => {
        const next = { ...prev }
        recentIds.forEach((id) => { if (!next[id]) next[id] = makeSession(id) })
        return next
      })
    }

    // Hydrate the active conversation so messages are ready on load
    if (activeId) hydrate(activeId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) 

  const patchSession = useCallback((id, patch) => {
    setSessions((prev) => prev[id] ? { ...prev, [id]: { ...prev[id], ...patch } } : prev)
  }, [])

  const appendToLastAssistantMessage = useCallback((id, chunk) => {
    setSessions((prev) => {
      if (!prev[id]) return prev
      const msgs = [...prev[id].messages]
      const last = msgs[msgs.length - 1]
      if (!last || last.role !== 'assistant') return prev
      msgs[msgs.length - 1] = { ...last, content: last.content + chunk }
      return { ...prev, [id]: { ...prev[id], messages: msgs } }
    })
  }, [])

  const hydrate = useCallback(async (conversationId) => {
    setSessions((prev) => {
      if (prev[conversationId]) return prev
      return { ...prev, [conversationId]: makeSession(conversationId) }
    })

    patchSession(conversationId, { isLoading: true, error: null })

    try {
      const result = await dispatch(
        apiSlice.endpoints.getConversation.initiate(conversationId, { forceRefetch: true })
      )
      if (result.error) throw new Error(result.error.data?.detail || 'Failed to load')

      const messages = (result.data.messages || []).map((m) => ({
        id:         m.id,
        role:       m.role,
        content:    m.content,
        created_at: m.created_at,
      }))

      const firstUser = messages.find((m) => m.role === 'user')
      const title = firstUser
        ? firstUser.content.length > 45
          ? firstUser.content.slice(0, 45) + '…'
          : firstUser.content
        : conversationId

      setSessions((prev) => ({
        ...prev,
        [conversationId]: {
          ...prev[conversationId],
          title,
          messages,
          createdAt:  messages[0]?.created_at || new Date().toISOString(),
          isLoading:  false,
          hydrated:   true,
        },
      }))
    } catch (err) {
      patchSession(conversationId, {
        isLoading: false,
        error:     null,
      })
      errorFromAPI(err, 'FAILED_TO_LOAD_CONVERSATION')
    }
  }, [dispatch, patchSession])


  const openChat = useCallback((id) => {
    setActiveChatId(id)
    pushRecentId(id)

    setSessions((prev) => {
      if (prev[id]) return prev
      return { ...prev, [id]: makeSession(id) }
    })

    hydrate(id)
  }, [hydrate])

  const sendMessage = useCallback(async (text) => {
    const trimmed = text.trim()
    if (!trimmed) return

    const userMsg = {
      id:         `u-${Date.now()}`,
      role:       'user',
      content:    trimmed,
      created_at: new Date().toISOString(),
    }

    // ── New conversation: use stream and get conversation_id from first SSE meta event ──
    if (!activeChatId) {
      const tempId    = `temp-${Date.now()}`
      const title     = trimmed.length > 45 ? trimmed.slice(0, 45) + '…' : trimmed
      const createdAt = new Date().toISOString()
      const placeholderId = `a-${Date.now()}`

      setSessions((prev) => ({
        [tempId]: makeSession(tempId, {
          title,
          createdAt,
          messages: [
            userMsg,
            { id: placeholderId, role: 'assistant', content: '', created_at: new Date().toISOString() },
          ],
          isStreaming: true,
          hydrated:    true,
        }),
        ...prev,
      }))
      setActiveChatId(tempId)

      streamControllers.current[tempId]?.abort()
      const controller = new AbortController()
      streamControllers.current[tempId] = controller

      try {
        const res = await fetch(`${API_BASE}/chat/stream`, {
          method:  'POST',
          headers: getAuthHeaders(),
          body:    JSON.stringify({ conversation_id: null, message: trimmed, language: i18n.language }),
          signal:  controller.signal,
        })
        if (!res.ok) throw new Error(`Stream failed (${res.status})`)

        let currentConvId = tempId
        const batcher = createDeltaBatcher(() => currentConvId, appendToLastAssistantMessage)
        for await (const evt of readSSEStream(res)) {
          if (evt.event === 'error') throw new Error(parseStreamError(evt.data))
          if (evt.event === 'meta') {
            try {
              const data = JSON.parse(evt.data || '{}')
              const realId = data.conversation_id
              if (realId) {
                batcher.flush()
                setSessions((prev) => {
                  const temp = prev[tempId]
                  if (!temp) return prev
                  const next = { ...prev }
                  delete next[tempId]
                  next[realId] = { ...temp, id: realId }
                  return next
                })
                setActiveChatId(realId)
                pushRecentId(realId)
                streamControllers.current[realId] = streamControllers.current[tempId]
                delete streamControllers.current[tempId]
                currentConvId = realId
              }
            } catch (_) { /* ignore meta parse errors */ }
            continue
          }
          if (evt.event && evt.event !== 'message') continue
          const delta = parseStreamDelta(evt.data)
          if (delta !== '') batcher.push(delta)
        }
        batcher.flush()
        patchSession(currentConvId, { isStreaming: false })
      } catch (err) {
        if (err.name === 'AbortError') {
          patchSession(currentConvId || tempId, { isStreaming: false })
          return
        }
        setSessions((prev) => {
          const key = currentConvId || tempId
          const sess = prev[key]
          if (!sess) return prev
          const next = { ...prev }
          next[key] = {
            ...sess,
            messages:    sess.messages.filter((m) => m.id !== placeholderId),
            isStreaming: false,
            error:       null,
          }
          return next
        })
        errorFromAPI(err, 'CHAT_REQUEST_FAILED')
      } finally {
        delete streamControllers.current[tempId]
        if (currentConvId !== tempId) delete streamControllers.current[currentConvId]
      }
      return
    }

    // ── Follow-up: stream ─────────────────────────────────────────────────
    const conversationId = activeChatId

    streamControllers.current[conversationId]?.abort()
    const controller = new AbortController()
    streamControllers.current[conversationId] = controller

    const placeholderId = `a-${Date.now()}`

    setSessions((prev) => {
      if (!prev[conversationId]) return prev
      return {
        ...prev,
        [conversationId]: {
          ...prev[conversationId],
          messages: [
            ...prev[conversationId].messages,
            userMsg,
            { id: placeholderId, role: 'assistant', content: '', created_at: new Date().toISOString() },
          ],
          isStreaming: true,
          error:       null,
        },
      }
    })

    try {
      const res = await fetch(`${API_BASE}/chat/stream`, {
        method:  'POST',
        headers: getAuthHeaders(),
        body:    JSON.stringify({ conversation_id: conversationId, message: trimmed, language: i18n.language }),
        signal:  controller.signal,
      })
      if (!res.ok) throw new Error(`Stream failed (${res.status})`)

      const batcher = createDeltaBatcher(conversationId, appendToLastAssistantMessage)
      for await (const evt of readSSEStream(res)) {
        if (evt.event === 'error') throw new Error(parseStreamError(evt.data))
        if (evt.event && evt.event !== 'message') continue
        const delta = parseStreamDelta(evt.data)
        if (delta !== '') batcher.push(delta)
      }
      batcher.flush()
      patchSession(conversationId, { isStreaming: false })
    } catch (err) {
      if (err.name === 'AbortError') {
        patchSession(conversationId, { isStreaming: false })
        return
      }
      setSessions((prev) => {
        if (!prev[conversationId]) return prev
        return {
          ...prev,
          [conversationId]: {
            ...prev[conversationId],
            messages:    prev[conversationId].messages.filter((m) => m.id !== placeholderId),
            isStreaming: false,
            error:       null,
          },
        }
      })
      errorFromAPI(err, 'STREAM_FAILED')
    } finally {
      delete streamControllers.current[conversationId]
    }
  }, [activeChatId, dispatch, patchSession, appendToLastAssistantMessage])

  
  const regenerateMessage = useCallback(async (assistantMessageId) => {
  if (!activeChatId) return
  const conversationId = activeChatId

  const session = sessions[conversationId]
  if (!session) return

  const assistantIdx = session.messages.findIndex((m) => m.id === assistantMessageId)
  if (assistantIdx === -1) return
  const userMsg = session.messages[assistantIdx - 1]
  if (!userMsg || userMsg.role !== 'user') return

  streamControllers.current[conversationId]?.abort()
  const controller = new AbortController()
  streamControllers.current[conversationId] = controller

  setSessions((prev) => {
    if (!prev[conversationId]) return prev
    const messages = [...prev[conversationId].messages]
    messages[assistantIdx] = { ...messages[assistantIdx], content: '' }
    return {
      ...prev,
      [conversationId]: { ...prev[conversationId], messages, isStreaming: true, error: null },
    }
  })

  try {
    const res = await fetch(`${API_BASE}/chat/stream`, {
      method:  'POST',
      headers: getAuthHeaders(),
      body:    JSON.stringify({ conversation_id: conversationId, message: userMsg.content, language: i18n.language }),
      signal:  controller.signal,
    })
    if (!res.ok) throw new Error(`Stream failed (${res.status})`)

    for await (const evt of readSSEStream(res)) {
      if (evt.event === 'error') throw new Error(parseStreamError(evt.data))
      if (evt.event && evt.event !== 'message') continue
      const delta = parseStreamDelta(evt.data)
      if (delta === '') continue
      setSessions((prev) => {
        if (!prev[conversationId]) return prev
        const msgs = [...prev[conversationId].messages]
        if (!msgs[assistantIdx]) return prev
        msgs[assistantIdx] = { ...msgs[assistantIdx], content: msgs[assistantIdx].content + delta }
        return { ...prev, [conversationId]: { ...prev[conversationId], messages: msgs } }
      })
    }

    patchSession(conversationId, { isStreaming: false })
  } catch (err) {
    if (err.name === 'AbortError') return
    patchSession(conversationId, {
      isStreaming: false,
      error: null,
    })
    errorFromAPI(err, 'REGENERATION_FAILED')
  } finally {
    delete streamControllers.current[conversationId]
  }
}, [activeChatId, sessions, patchSession])

  const stopGeneration = useCallback(() => {
    if (!activeChatId) return
    const controller = streamControllers.current[activeChatId]
    if (controller) controller.abort()
  }, [activeChatId])

  const startNewChat = useCallback(() => setActiveChatId(null), [])

  const deleteChat = useCallback((id) => {
    streamControllers.current[id]?.abort()
    delete streamControllers.current[id]
    setSessions((prev) => { const n = { ...prev }; delete n[id]; return n })
    setActiveChatId((prev) => prev === id ? null : prev)
    removeRecentId(id)
  }, [])


  const allSessions = Object.values(sessions)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, MAX_RECENT)

  return (
    <ChatContext.Provider value={{
      sessions,
      allSessions,
      activeChatId,
      activeSession: activeChatId ? sessions[activeChatId] ?? null : null,
      startNewChat,
      openChat,
      sendMessage,
      stopGeneration,
      regenerateMessage,
      deleteChat,
    }}>
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  const ctx = useContext(ChatContext)
  if (!ctx) throw new Error('useChat must be used within ChatProvider')
  return ctx
}
