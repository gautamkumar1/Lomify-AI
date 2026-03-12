'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useGetMeQuery } from '@/lib/ApiSlice'
import Cookies from 'js-cookie'
import ProtectedRoute from './ProtectedRoute'

export default function AdminProtectedRoute({ children }) {
  const router = useRouter()
  const redirectedRef = useRef(false)
  const accessToken = Cookies.get('access_token')
  const isAdminCookie = Cookies.get('is_admin')

  const { data: user, isLoading } = useGetMeQuery(undefined, {
    skip: !accessToken,
  })

  useEffect(() => {
    if (redirectedRef.current) return
    if (isLoading || !accessToken) return

    const isAdmin = isAdminCookie === 'true' || user?.is_superuser === true || user?.admin === true
    if (!isAdmin) {
      redirectedRef.current = true
      router.replace('/chat')
    }
  }, [accessToken, isLoading, user, isAdminCookie, router])

  // Check admin status
  const isAdmin = isAdminCookie === 'true' || user?.is_superuser === true || user?.admin === true

  // Show loading while checking
  if (isLoading || !accessToken) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-sm text-gray-500">Loading...</p>
        </div>
      </div>
    )
  }

  // If not admin, show nothing (redirect is happening)
  if (!isAdmin) {
    return null
  }

  // If admin, render children
  return <ProtectedRoute>{children}</ProtectedRoute>
}

