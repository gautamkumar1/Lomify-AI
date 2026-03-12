'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useGetMeQuery } from '@/lib/ApiSlice'
import Cookies from 'js-cookie'
import { getAuthCookieOptions } from '@/lib/cookieOptions'

function clearAuthAndRedirect(router) {
  Cookies.remove('access_token', { path: '/' })
  Cookies.remove('refresh_token', { path: '/' })
  Cookies.remove('is_admin', { path: '/' })
  router.replace('/login')
}

export default function ProtectedRoute({ children }) {
  const router = useRouter()
  const redirectedRef = useRef(false)
  const accessToken = Cookies.get('access_token')
  const { data: user, isLoading, isError, error } = useGetMeQuery(undefined, {
    skip: !accessToken,
  })

  useEffect(() => {
    if (redirectedRef.current) return

    if (!accessToken) {
      redirectedRef.current = true
      clearAuthAndRedirect(router)
      return
    }

    // Sync admin status from user data if available
    if (user) {
      const isAdmin = user.is_superuser === true || user.admin === true
      const currentAdminCookie = Cookies.get('is_admin')
      if (isAdmin && currentAdminCookie !== 'true') {
        Cookies.set('is_admin', 'true', getAuthCookieOptions())
      } else if (!isAdmin && currentAdminCookie === 'true') {
        Cookies.set('is_admin', 'false', getAuthCookieOptions())
      }
    }

    if (!isLoading && !user && (isError || error)) {
      const timer = setTimeout(() => {
        if (redirectedRef.current) return
        const stillNoUser = !user
        const authFailed = stillNoUser && (isError || error)
        if (authFailed) {
          redirectedRef.current = true
          clearAuthAndRedirect(router)
        }
      }, 800)
      return () => clearTimeout(timer)
    }
  }, [accessToken, isLoading, isError, error, user, router])
  // Show loading while redirecting or fetching
  if (!accessToken || isLoading || (!user && !isError)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-sm text-gray-500">Loading...</p>
        </div>
      </div>
    )
  }
  
  if (user) {
    return <>{children}</>
  }
  
  return null
}

