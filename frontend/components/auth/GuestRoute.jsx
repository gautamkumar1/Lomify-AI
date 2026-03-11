'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Cookies from 'js-cookie'

export default function GuestRoute({ children }) {
  const router = useRouter()
  const redirectedRef = useRef(false)
  const [isChecking, setIsChecking] = useState(true)
  const accessToken = Cookies.get('access_token')

  useEffect(() => {
    if (redirectedRef.current) {
      return
    }
    if (accessToken) {
      redirectedRef.current = true
      router.push('/chat')
    } else {
      setIsChecking(false)
    }
  }, [accessToken, router])

  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-sm text-gray-500">Loading...</p>
        </div>
      </div>
    )
  }
  if (!accessToken) {
    return <>{children}</>
  }
  return null
}

