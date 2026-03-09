'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useGetMeQuery } from '@/lib/ApiSlice'
import Cookies from 'js-cookie'

export default function ProtectedRoute({ children }) {
  const router = useRouter()
  const accessToken = Cookies.get('access_token')

  // Check if user is authenticated
  // baseQueryWithReauth will automatically handle token refresh on 401
  const { data: user, isLoading, isError, error } = useGetMeQuery(undefined, {
    skip: !accessToken, // Skip query if no token
  })

  useEffect(() => {
    // If no access token, redirect to login
    if (!accessToken) {
      router.push('/login')
      return
    }

    // Sync admin status from user data if available
    if (user) {
      const isAdmin = user.is_superuser === true || user.admin === true
      const currentAdminCookie = Cookies.get('is_admin')
      if (isAdmin && currentAdminCookie !== 'true') {
        Cookies.set('is_admin', 'true', {
          expires: 1,
          secure: true,
          sameSite: 'strict',
        })
      } else if (!isAdmin && currentAdminCookie === 'true') {
        Cookies.set('is_admin', 'false', {
          expires: 1,
          secure: true,
          sameSite: 'strict',
        })
      }
    }

    // If query completed with error and no user data, redirect to login
    // Note: baseQueryWithReauth will try to refresh token first on 401
    // So we only redirect if refresh also failed or if it's a non-401 error
    if (!isLoading && !user && (isError || error)) {
      // Give a small delay to allow token refresh to complete
      const timer = setTimeout(() => {
        const stillNoToken = !Cookies.get('access_token')
        const stillNoUser = !user
        if (stillNoToken || (stillNoUser && error?.status !== 401)) {
          router.push('/login')
        }
      }, 1000)

      return () => clearTimeout(timer)
    }
  }, [accessToken, isLoading, isError, error, user, router])

  // Show loading state while checking authentication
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

  // If authenticated, render children
  if (user) {
    return <>{children}</>
  }

  // If not authenticated, show nothing (redirect is happening)
  return null
}

