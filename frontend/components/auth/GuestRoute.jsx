'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Cookies from 'js-cookie'

export default function GuestRoute({ children }) {
  const router = useRouter()
  const [isChecking, setIsChecking] = useState(true)
  const accessToken = Cookies.get('access_token')

  useEffect(() => {
    // If user is authenticated, redirect to chat
    if (accessToken) {
      router.push('/chat')
    } else {
      setIsChecking(false)
    }
  }, [accessToken, router])

  // Show loading state while checking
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

  // If not authenticated, render children
  if (!accessToken) {
    return <>{children}</>
  }

  // If authenticated, show nothing (redirect is happening)
  return null
}

