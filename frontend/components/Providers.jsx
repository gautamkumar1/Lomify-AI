'use client'
// components/Providers.jsx

import { ChatProvider } from '@/lib/ChatContext'
import { I18nProvider } from '@/lib/i18n'

export default function Providers({ children }) {
  return (
    <I18nProvider>
      <ChatProvider>
        {children}
      </ChatProvider>
    </I18nProvider>
  )
}
