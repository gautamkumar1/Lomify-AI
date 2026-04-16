'use client'
// lib/ChatContext.js

import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { apiSlice } from './ApiSlice'
import { redirectToAuthUnlessOnSignIn } from './authRedirect'
import Cookies from 'js-cookie'
import i18n from './i18n'
import { showError, errorFromAPI } from './toast'

const _apiRoot = (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, '')
if (!_apiRoot) {
  throw new Error('NEXT_PUBLIC_API_URL is required (e.g. https://<backend-host>)')
}
const API_BASE = (_apiRoot.endsWith('/api/v1') ? _apiRoot : `${_apiRoot}/api/v1`)

const MAX_RECENT = 5
const SS_ACTIVE  = 'active_conversation_id'
const SS_RECENT  = 'recent_conversation_ids'

// ─── sessionStorage helpers ───────────────────────────────────────────────────

function isUUID(value) {
  if (!value || typeof value !== 'string') return false
  // Simple RFC 4122 UUID v4-style check; backend will do full validation
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(value)
}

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

function redirectIfUnauthorized(res) {
  if (res.status === 401) {
    redirectToAuthUnlessOnSignIn({ notice: 'session_ended' })
    return true
  }
  return false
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
    statusMessage: null,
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
  const [webSearchEnabled, setWebSearchEnabled] = useState(false)
  const [isRecording,    setIsRecording]    = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const mediaRecorderRef = useRef(null)
  const audioChunksRef   = useRef([])

  useEffect(() => {
    activeChatId ? ssSet(SS_ACTIVE, activeChatId) : ssRemove(SS_ACTIVE)
  }, [activeChatId])

  useEffect(() => {
    const recentIds = ssGet(SS_RECENT) || []
    const activeId  = ssGet(SS_ACTIVE)

    if (recentIds.length > 0) {
      setSessions((prev) => {
        const next = { ...prev }
        recentIds.forEach((id) => {
          // Only hydrate real conversations in memory; temp IDs are UI-only
          if (isUUID(id) && !next[id]) next[id] = makeSession(id)
        })
        return next
      })
    }

    // Do not call protected APIs on /auth (or when logged out): would 401 and loop redirect.
    if (!Cookies.get('access_token')) return

    // Hydrate the active conversation so messages are ready on load
    if (activeId && isUUID(activeId)) hydrate(activeId)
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
    // Skip hydrate for temporary client IDs; backend expects UUID path param
    if (!isUUID(conversationId)) return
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

      let currentConvId = tempId
      let currentAssistantMessageId = placeholderId
      try {
        const res = await fetch(`${API_BASE}/chat/stream`, {
          method:  'POST',
          headers: getAuthHeaders(),
          body:    JSON.stringify({ conversation_id: null, message: trimmed, language: i18n.language, web_search: webSearchEnabled }),
          signal:  controller.signal,
        })
        if (redirectIfUnauthorized(res)) return
        if (!res.ok) throw new Error(`Stream failed (${res.status})`)

        const batcher = createDeltaBatcher(() => currentConvId, appendToLastAssistantMessage)
        for await (const evt of readSSEStream(res)) {
          if (evt.event === 'error') throw new Error(parseStreamError(evt.data))
          if (evt.event === 'meta') {
            try {
              const data = JSON.parse(evt.data || '{}')
              const assistantMessageId = data.assistant_message_id
              const realId = data.conversation_id
              if (assistantMessageId) {
                currentAssistantMessageId = assistantMessageId
              }
              if (realId) {
                batcher.flush()
                setSessions((prev) => {
                  const temp = prev[tempId]
                  if (!temp) return prev
                  const next = { ...prev }
                  delete next[tempId]
                  // Carry the message id update and session rename in one atomic call
                  next[realId] = {
                    ...temp,
                    id: realId,
                    messages: assistantMessageId
                      ? temp.messages.map((m) =>
                          m.id === placeholderId ? { ...m, id: assistantMessageId } : m
                        )
                      : temp.messages,
                  }
                  return next
                })
                setActiveChatId(realId)
                pushRecentId(realId)
                dispatch(apiSlice.util.invalidateTags(["ChatHistory"]))
                streamControllers.current[realId] = streamControllers.current[tempId]
                delete streamControllers.current[tempId]
                currentConvId = realId
              }
            } catch (_) { /* ignore meta parse errors */ }
            continue
          }
          if (evt.event === 'sources') {
            try {
              const { sources } = JSON.parse(evt.data || '{}')
              setSessions((prev) => {
                const sess = prev[currentConvId]
                if (!sess) return prev
                const msgs = [...sess.messages]
                const idx = msgs.map((m) => m.role).lastIndexOf('assistant')
                if (idx === -1) return prev
                msgs[idx] = { ...msgs[idx], sources }
                return { ...prev, [currentConvId]: { ...sess, messages: msgs } }
              })
            } catch (_) {}
            continue
          }
          if (evt.event === 'status') {
            try {
              const d = JSON.parse(evt.data || '{}')
              if (d.status === 'searching_web') {
                patchSession(currentConvId, { statusMessage: 'Searching the web...' })
              }
            } catch (_) {}
            continue
          }
          if (evt.event && evt.event !== 'message') continue
          const delta = parseStreamDelta(evt.data)
          if (delta !== '') batcher.push(delta)
        }
        batcher.flush()
        patchSession(currentConvId, { isStreaming: false, statusMessage: null })
        if (isUUID(currentConvId)) {
          dispatch(apiSlice.util.invalidateTags(["ChatHistory"]))
        }
      } catch (err) {
        if (err.name === 'AbortError') {
          patchSession(currentConvId || tempId, { isStreaming: false, statusMessage: null })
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
    let currentAssistantMessageId = placeholderId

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
        // If conversationId is a temporary client id (e.g. "temp-..."), send null so
        // the backend creates a new conversation instead of failing UUID validation.
        body:    JSON.stringify({
          conversation_id: isUUID(conversationId) ? conversationId : null,
          message: trimmed,
          language: i18n.language,
          web_search: webSearchEnabled,
        }),
        signal:  controller.signal,
      })
      if (redirectIfUnauthorized(res)) return
      if (!res.ok) throw new Error(`Stream failed (${res.status})`)

      const batcher = createDeltaBatcher(conversationId, appendToLastAssistantMessage)
      for await (const evt of readSSEStream(res)) {
        if (evt.event === 'error') throw new Error(parseStreamError(evt.data))
        if (evt.event === 'meta') {
          try {
            const data = JSON.parse(evt.data || '{}')
            const assistantMessageId = data.assistant_message_id
            if (assistantMessageId) {
              setSessions((prev) => {
                const sess = prev[conversationId]
                if (!sess) return prev
                return {
                  ...prev,
                  [conversationId]: {
                    ...sess,
                    messages: sess.messages.map((m) =>
                      m.id === currentAssistantMessageId ? { ...m, id: assistantMessageId } : m
                    ),
                  },
                }
              })
              currentAssistantMessageId = assistantMessageId
            }
          } catch (_) {}
          continue
        }
        if (evt.event === 'sources') {
          try {
            const { sources } = JSON.parse(evt.data || '{}')
            setSessions((prev) => {
              const sess = prev[conversationId]
              if (!sess) return prev
              const msgs = [...sess.messages]
              const idx = msgs.map((m) => m.role).lastIndexOf('assistant')
              if (idx === -1) return prev
              msgs[idx] = { ...msgs[idx], sources }
              return { ...prev, [conversationId]: { ...sess, messages: msgs } }
            })
          } catch (_) {}
          continue
        }
        if (evt.event === 'status') {
          try {
            const d = JSON.parse(evt.data || '{}')
            if (d.status === 'searching_web') {
              patchSession(conversationId, { statusMessage: 'Searching the web...' })
            }
          } catch (_) {}
          continue
        }
        if (evt.event && evt.event !== 'message') continue
        const delta = parseStreamDelta(evt.data)
        if (delta !== '') batcher.push(delta)
      }
      batcher.flush()
      patchSession(conversationId, { isStreaming: false, statusMessage: null })
      if (isUUID(conversationId)) {
        dispatch(apiSlice.util.invalidateTags(["ChatHistory"]))
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        patchSession(conversationId, { isStreaming: false, statusMessage: null })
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
  }, [activeChatId, dispatch, patchSession, appendToLastAssistantMessage, webSearchEnabled])

  const stopGeneration = useCallback(() => {
    if (!activeChatId) return
    const controller = streamControllers.current[activeChatId]
    if (controller) controller.abort()
  }, [activeChatId])

  function getAuthHeadersFormData() {
    const token = Cookies.get('access_token')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const preferredMime = MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : ''
      const mediaRecorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data)
      }

      mediaRecorder.start()
      setIsRecording(true)
    } catch (err) {
      showError('MIC_ERROR', 'Microphone access denied or unavailable.')
    }
  }, [])

  const stopRecording = useCallback((setInputValue) => {
    const mediaRecorder = mediaRecorderRef.current
    if (!mediaRecorder || mediaRecorder.state === 'inactive') return

    mediaRecorder.onstop = async () => {
      // Stop all mic tracks
      mediaRecorder.stream.getTracks().forEach((t) => t.stop())

      const mimeType = mediaRecorderRef.current?.mimeType || 'audio/webm'
      const ext = mimeType.includes('mp4') || mimeType.includes('m4a') ? '.m4a' : '.webm'
      const audioBlob = new Blob(audioChunksRef.current, { type: mimeType })
      const filename  = `recording-${Date.now()}${ext}`
      const formData  = new FormData()
      formData.append('file', audioBlob, filename)
      formData.append('scope', 'private')

      setIsRecording(false)
      setIsTranscribing(true)

      try {
        // 1. Upload audio
        const uploadRes = await fetch(`${API_BASE}/audio/upload`, {
          method:  'POST',
          headers: getAuthHeadersFormData(),
          body:    formData,
        })
        if (redirectIfUnauthorized(uploadRes)) return
        if (!uploadRes.ok) throw new Error(`Upload failed (${uploadRes.status})`)
        const { document_id } = await uploadRes.json()

        // 2. Poll until READY (max 3 minutes, every 3 seconds)
        const MAX_POLLS = 60
        const POLL_MS = 3000
        let transcript = null

        for (let i = 0; i < MAX_POLLS; i++) {
          await new Promise((r) => setTimeout(r, POLL_MS))
          const pollRes = await fetch(`${API_BASE}/audio/${document_id}/transcript`, {
            headers: { ...getAuthHeadersFormData(), 'Content-Type': 'application/json' },
          })
          if (pollRes.status === 200) {
            const data = await pollRes.json()
            transcript = data.transcript
            break
          }
          if (pollRes.status !== 409) {
            if (redirectIfUnauthorized(pollRes)) return
            // Unexpected error — stop polling
            throw new Error(`Unexpected status ${pollRes.status} while polling transcript`)
          }
          // 409 = still processing, continue polling
        }

        if (!transcript) throw new Error('Transcription timed out. Please try again.')

        // 3. Place transcript into the chat input box
        setInputValue(transcript)
      } catch (err) {
        showError('TRANSCRIPTION_FAILED', err.message || 'Recording failed. Please try again.')
      } finally {
        setIsTranscribing(false)
        audioChunksRef.current = []
        mediaRecorderRef.current = null
      }
    }

    mediaRecorder.stop()
  }, [])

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
      deleteChat,
      isRecording,
      isTranscribing,
      startRecording,
      stopRecording,
      webSearchEnabled,
      setWebSearchEnabled,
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

