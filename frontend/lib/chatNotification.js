import { useEffect, useRef, useCallback } from 'react'
import { LomexAILogo } from '@/Icons/Icons'

export function useChatNotifications() {
  const permissionRef = useRef(Notification.permission)

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(p => {
        permissionRef.current = p
      })
    }
  }, [])

  const notify = useCallback((content = '') => {
    if (document.visibilityState === 'visible') return
    if (!('Notification' in window)) return
    if (permissionRef.current !== 'granted') return

    const preview = content.length > 80 ? content.slice(0, 80) + '…' : content

    const n = new Notification('New message', {
      body: preview || 'Assistant has responded.',
      icon: LomexAILogo,    
      tag: 'chat-response',
      renotify: false,
    })
    n.onclick = () => {
      window.focus()
      n.close()
    }
  }, [])

  return { notify }
}