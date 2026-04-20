'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function UsagePage() {
  const router = useRouter()
  useEffect(() => { router.replace('/chat') }, [router])
  return null
}
