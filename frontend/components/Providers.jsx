'use client'
import { ChatProvider } from '@/lib/ChatContext'
import '@/lib/i18n' // Initialize i18n

export default function Providers({ children }) {
  return (
      <ChatProvider>
        {children}
      </ChatProvider>
  )
}
