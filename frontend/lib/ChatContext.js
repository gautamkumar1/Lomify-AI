'use client'
// lib/ChatContext.js

import { createContext, useContext, useState, useCallback } from 'react'

const mockChats = [
  { id: '1', title: 'Infrastructure migration plan' },
  { id: '2', title: 'API documentation review' },
  { id: '3', title: 'Security audit questions' },
  { id: '4', title: 'Data pipeline architecture' },
  { id: '5', title: 'Compliance requirements' },
]

const mockChatMessages = [
  { id: 'u1', role: 'user', content: 'Can you help me understand the security architecture for our multi-tenant setup?' },
  {
    id: 'a1',
    role: 'assistant',
    content: `Your multi-tenant architecture implements several layers of security isolation:\n\n**Row-Level Security (RLS)**\nEach tenant's data is isolated at the database level using PostgreSQL RLS policies. Every query automatically filters by the tenant's namespace, ensuring complete data separation.\n\n**Vector Namespace Isolation**\nDocument embeddings are stored in tenant-specific namespaces within the vector database. This prevents any cross-tenant information leakage during RAG operations.\n\n**Network Isolation**\nAll services run within Azure Sweden Central, with traffic encrypted in transit using TLS 1.3. Inter-service communication uses mTLS with certificate rotation every 24 hours.\n\n**Key Management**\nEncryption keys are managed per-tenant through Azure Key Vault, with automatic rotation schedules and audit logging for all key access operations.\n\nWould you like me to dive deeper into any of these areas?`,
    sources: ['security-architecture.pdf', 'rls-policies.sql', 'network-diagram.md', 'azure-config.yaml', 'compliance-report.pdf', 'key-management.md'],
    memoryContextUsed: true,
  },
]

const buildInitialSessions = () => {
  const sessions = {}
  mockChats.forEach((chat, idx) => {
    sessions[chat.id] = {
      id: chat.id,
      title: chat.title,
      createdAt: new Date(Date.now() - (idx + 1) * 86400000 * 2).toISOString(),
      messages: idx === 0 ? mockChatMessages : [
        { id: 'u1', role: 'user', content: chat.title },
        {
          id: 'a1', role: 'assistant',
          content: `Here's what I found about "${chat.title}" from your documents.`,
          sources: ['security-architecture.pdf'],
          memoryContextUsed: true,
        },
      ],
    }
  })
  return sessions
}

const ChatContext = createContext(null)

export function ChatProvider({ children }) {
  const [sessions, setSessions] = useState(buildInitialSessions)
  const [activeChatId, setActiveChatId] = useState(null)

  const startNewChat = useCallback(() => setActiveChatId(null), [])
  const openChat = useCallback((id) => setActiveChatId(id), [])

  const sendMessage = useCallback((text) => {
    const userMsg = { id: `u-${Date.now()}`, role: 'user', content: text }

    if (!activeChatId) {
      const newId = `chat-${Date.now()}`
      setSessions((prev) => ({
        [newId]: {
          id: newId,
          title: text.length > 45 ? text.slice(0, 45) + '…' : text,
          createdAt: new Date().toISOString(),
          messages: [userMsg],
        },
        ...prev,
      }))
      setActiveChatId(newId)
      setTimeout(() => {
        setSessions((prev) => {
          const session = prev[newId]
          if (!session) return prev
          return {
            ...prev,
            [newId]: {
              ...session,
              messages: [
                ...session.messages,
                {
                  id: `a-${Date.now()}`,
                  role: 'assistant',
                  content: `I've searched through your uploaded documents and found relevant information about "${text}".\n\nBased on the knowledge base, there are several key points to address. Would you like me to go deeper into any specific aspect?`,
                  sources: ['security-architecture.pdf', 'compliance-report-2026.docx'],
                  memoryContextUsed: true,
                },
              ],
            },
          }
        })
      }, 900)
    } else {
      setSessions((prev) => ({
        ...prev,
        [activeChatId]: {
          ...prev[activeChatId],
          messages: [...(prev[activeChatId]?.messages || []), userMsg],
        },
      }))
      setTimeout(() => {
        setSessions((prev) => {
          const session = prev[activeChatId]
          if (!session) return prev
          return {
            ...prev,
            [activeChatId]: {
              ...session,
              messages: [
                ...session.messages,
                {
                  id: `a-${Date.now()}`,
                  role: 'assistant',
                  content: `Based on your documents, here is what I found regarding your query about "${text}". Let me know if you need more detail on any part of this.`,
                  sources: ['api-documentation.md'],
                  memoryContextUsed: false,
                },
              ],
            },
          }
        })
      }, 900)
    }
  }, [activeChatId])

  const deleteChat = useCallback((id) => {
    setSessions((prev) => { const n = { ...prev }; delete n[id]; return n })
    setActiveChatId((prev) => prev === id ? null : prev)
  }, [])

  const allSessions = Object.values(sessions).sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  )

  return (
    <ChatContext.Provider value={{
      sessions, allSessions,
      activeChatId, activeSession: activeChatId ? sessions[activeChatId] : null,
      startNewChat, openChat, sendMessage, deleteChat,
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
